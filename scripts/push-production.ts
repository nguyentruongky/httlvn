import { mkdtemp, chmod, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import postgres from 'postgres';

const localUrl = process.env.LOCAL_DATABASE_URL || process.env.DIRECT_URL || process.env.DATABASE_URL;
const productionUrl = process.env.PRODUCTION_DATABASE_URL;
if (!localUrl || !productionUrl) throw new Error('Local and production database URLs are required');
if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(localUrl).hostname)) {
  throw new Error('Source must be a local database');
}
if (localUrl === productionUrl) throw new Error('Source and destination must differ');

const directory = await mkdtemp(join(tmpdir(), 'httlvn-production-push-'));
await chmod(directory, 0o700);
const backup = join(directory, 'production-before-push.dump');
const snapshot = join(directory, 'local-data.dump');
const restoreFile = join(directory, 'restore.sql');

async function run(name: string, args: string[], url: string) {
  const connection = new URL(url);
  const child = Bun.spawn([`/Applications/Postgres.app/Contents/Versions/18/bin/${name}`, ...args], {
    env: {
      ...process.env,
      PGHOST: connection.hostname,
      PGPORT: connection.port || '5432',
      PGUSER: decodeURIComponent(connection.username),
      PGPASSWORD: decodeURIComponent(connection.password),
      PGDATABASE: decodeURIComponent(connection.pathname.slice(1)),
      PGSSLMODE: connection.searchParams.get('sslmode') || 'prefer',
      PGCONNECT_TIMEOUT: '15',
    },
    stdout: 'inherit', stderr: 'inherit',
  });
  if (await child.exited !== 0) throw new Error(`${name} failed`);
}

console.log('Backing up production application schema and data...');
await run('pg_dump', ['--format=custom', '--schema=public', '--no-owner', '--no-privileges', '--file', backup], productionUrl);
console.log(`Production backup: ${backup}`);
console.log('Reading local application data...');
await run('pg_dump', ['--format=custom', '--data-only', '--schema=public', '--no-owner', '--no-privileges', '--file', snapshot], localUrl);
await run('pg_restore', ['--data-only', '--no-owner', '--no-privileges', '--file', restoreFile, snapshot], localUrl);

const local = postgres(localUrl, { prepare: false, max: 1, connect_timeout: 15 });
let tables: string[];
try {
  const rows = await local<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename`;
  tables = rows.map((row) => 'public."' + row.tablename.replaceAll('"', '""') + '"');
} finally {
  await local.end();
}
if (tables.length !== 15) throw new Error('Expected 15 application tables; refusing unexpected scope');

const migration = `
SET LOCAL lock_timeout = '15s';
ALTER TABLE public.churches ADD COLUMN IF NOT EXISTS province text;
ALTER TABLE public.churches ALTER COLUMN stt DROP NOT NULL;
ALTER TABLE public.churches ALTER COLUMN code DROP NOT NULL;
ALTER TABLE public.churches ALTER COLUMN short_name DROP NOT NULL;
ALTER TABLE public.churches ALTER COLUMN region_id DROP NOT NULL;
ALTER TABLE public.pastors ADD COLUMN IF NOT EXISTS region_id integer REFERENCES public.regions(id) ON DELETE SET NULL;
CREATE TABLE IF NOT EXISTS public.church_branches (
  id serial PRIMARY KEY,
  parent_church_id integer NOT NULL REFERENCES public.churches(id) ON DELETE CASCADE,
  child_church_id integer NOT NULL REFERENCES public.churches(id) ON DELETE CASCADE,
  branch_name text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS church_branches_parent_idx ON public.church_branches(parent_church_id);
CREATE INDEX IF NOT EXISTS church_branches_child_idx ON public.church_branches(child_church_id);
CREATE INDEX IF NOT EXISTS pastors_region_idx ON public.pastors(region_id);
TRUNCATE TABLE ${tables.join(', ')} RESTART IDENTITY;
`;
await Bun.write(restoreFile, migration + await Bun.file(restoreFile).text());
console.log(`Replacing production data in ${tables.length} application tables in one transaction...`);
await run('psql', ['--no-psqlrc', '--quiet', '--single-transaction', '--set', 'ON_ERROR_STOP=1', '--file', restoreFile], productionUrl);
await rm(snapshot);
await rm(restoreFile);
console.log(`Committed local data to ${tables.length} production application tables.`);
console.log(`Production backup retained: ${backup}`);
