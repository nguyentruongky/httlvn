import { Hono } from 'hono';
import { sql } from 'drizzle-orm';
import { db } from '../../db';
import { normalizeSearchQuery } from '../../lib/vietnamese';

type SearchRow = { type: 'church' | 'pastor'; id: number; name: string; detail: string | null; searchText: string };

export const searchRoute = new Hono()
  .get('/version', async (c) => {
    if (!db) return c.json({ error: 'Database not available' }, 503);
    const rows = await db.execute<{ version: string | number }>(sql`
      SELECT version FROM directory_search_version WHERE id = 1
    `);
    return c.json({ version: String(rows[0]?.version ?? '0') });
  })
  .get('/snapshot', async (c) => {
    if (!db) return c.json({ error: 'Database not available' }, 503);
    const [versionRows, documents] = await Promise.all([
      db.execute<{ version: string | number }>(sql`
        SELECT version FROM directory_search_version WHERE id = 1
      `),
      db.execute<SearchRow>(sql`
        SELECT entity_type AS type, entity_id AS id, name, detail, search_text AS "searchText"
        FROM search_documents
        ORDER BY entity_type, name
      `),
    ]);
    return c.json({ version: String(versionRows[0]?.version ?? '0'), results: documents });
  })
  .get('/', async (c) => {
  const query = normalizeSearchQuery((c.req.query('q') ?? '').slice(0, 100));
  if (!query) return c.json({ results: [] as SearchRow[] });
  const pattern = `%${query.replace(/[\\%_]/g, '\\$&')}%`;
  if (!db) return c.json({ error: 'Database not available' }, 503);

  const rows = await db.execute<SearchRow>(sql`
    SELECT entity_type AS type, entity_id AS id, name, detail, search_text AS "searchText"
    FROM search_documents
    WHERE search_text LIKE ${pattern} ESCAPE chr(92)
    ORDER BY CASE WHEN search_normalize(name) = ${query} THEN 0 ELSE 1 END, name
    LIMIT 12
  `);
  return c.json({ results: rows });
  });
