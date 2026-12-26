import { normalizeSearchQuery } from './vietnamese';
import type { ChurchItem } from '@/pages/ChurchesPage';
import type { PastorItem } from '@/pages/PastorPage';

export type HomeSearchResult = { type: 'church' | 'pastor'; id: number; name: string; detail: string | null; searchText: string };
const DB_NAME = 'httlvn-home-directory';
const STORE = 'records';
const CHURCHES = 'churches';
const PASTORS = 'pastors';
const VERSION_KEY = 'httlvn:home-directory-version:v3';
let directoryLoad: Promise<HomeSearchResult[]> | null = null;

export function loadHomeDirectory(): Promise<HomeSearchResult[]> {
  if (!directoryLoad) {
    directoryLoad = getCurrentHomeDirectory().finally(() => { directoryLoad = null; });
  }
  return directoryLoad;
}

export async function waitForHomeDirectory(): Promise<void> {
  if (directoryLoad) await directoryLoad.catch(() => {});
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 2);
    request.onupgradeneeded = () => {
      for (const name of [STORE, CHURCHES, PASTORS]) {
        if (!request.result.objectStoreNames.contains(name)) request.result.createObjectStore(name, { keyPath: name === STORE ? 'key' : 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function readHomeDirectory(): Promise<HomeSearchResult[]> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction(STORE).objectStore(STORE).getAll();
      request.onsuccess = () => resolve((request.result as Array<HomeSearchResult & { key: string }>).map(({ key, ...record }) => record));
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
}

export async function saveHomeDirectory(records: HomeSearchResult[]): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readwrite');
      const store = transaction.objectStore(STORE);
      store.clear();
      for (const record of records) store.put({ ...record, key: `${record.type}:${record.id}` });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally { db.close(); }
}

async function readList<T>(name: string): Promise<T[]> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction(name).objectStore(name).getAll();
      request.onsuccess = () => resolve(request.result as T[]);
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
}

export const readCachedChurches = () => readList<ChurchItem>(CHURCHES);
export const readCachedPastors = () => readList<PastorItem>(PASTORS);

export async function getCurrentHomeDirectory(): Promise<HomeSearchResult[]> {
  const response = await fetch('/api/search/version');
  if (!response.ok) throw new Error('Could not check directory version');
  const { version } = await response.json() as { version: string };
  const [records, churches, pastors] = await Promise.all([
    readHomeDirectory(), readCachedChurches(), readCachedPastors(),
  ]);
  if (localStorage.getItem(VERSION_KEY) === version && records.length && churches.length && pastors.length) return records;
  const refreshed = await refreshHomeDirectory();
  localStorage.setItem(VERSION_KEY, version);
  return refreshed;
}

async function saveLists(churches: ChurchItem[], pastors: PastorItem[]): Promise<void> {
  const db = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction([CHURCHES, PASTORS], 'readwrite');
      for (const [name, rows] of [[CHURCHES, churches], [PASTORS, pastors]] as const) {
        const store = transaction.objectStore(name);
        store.clear();
        for (const row of rows) if (row.id != null) store.put(row);
      }
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally { db.close(); }
}

async function fetchAll(path: string, field: 'churches' | 'pastor'): Promise<any[]> {
  const results: any[] = [];
  for (let page = 1; ; page++) {
    const response = await fetch(`${path}?page=${page}&limit=500`);
    if (!response.ok) throw new Error(`Could not load ${field}`);
    const body = await response.json();
    results.push(...body[field]);
    if (!body.hasMore) return results;
  }
}

export async function refreshHomeDirectory(): Promise<HomeSearchResult[]> {
  const churches = await fetchAll('/api/churches', 'churches');
  const pastors = await fetchAll('/api/giao-pham', 'pastor');
  const records: HomeSearchResult[] = [
    ...churches.map((church) => ({ type: 'church' as const, id: church.id, name: church.name, detail: church.address ?? church.newAddress ?? null, searchText: normalizeSearchQuery([church.name, church.pastorName, church.address, church.newAddress].filter(Boolean).join(' ')) })),
    ...pastors.map((pastor) => ({ type: 'pastor' as const, id: pastor.id, name: pastor.name, detail: pastor.title ?? null, searchText: normalizeSearchQuery([pastor.name, pastor.title, pastor.churchName].filter(Boolean).join(' ')) })),
  ];
  await saveLists(churches, pastors);
  await saveHomeDirectory(records);
  return records;
}
