import { Hono } from 'hono';
import { sql } from 'drizzle-orm';
import { db } from '../../db';
import { normalizeSearchQuery } from '../../lib/vietnamese';

type SearchRow = { type: 'church' | 'pastor'; id: number; name: string; detail: string | null };

export const searchRoute = new Hono().get('/', async (c) => {
  const query = normalizeSearchQuery((c.req.query('q') ?? '').slice(0, 100));
  if (!query) return c.json({ results: [] as SearchRow[] });
  const pattern = `%${query.replace(/[\\%_]/g, '\\$&')}%`;
  if (!db) return c.json({ error: 'Database not available' }, 503);

  const rows = await db.execute<SearchRow>(sql`
    SELECT type, id, name, detail FROM (
      (SELECT 'church'::text AS type, id, name, form AS detail,
        CASE WHEN search_normalize(name) = ${query} THEN 0 ELSE 1 END AS rank
       FROM churches WHERE search_normalize(name) LIKE ${pattern} ESCAPE chr(92)
       ORDER BY rank, name LIMIT 8)
      UNION ALL
      (SELECT 'pastor'::text AS type, id, full_name AS name, title AS detail,
        CASE WHEN search_normalize(full_name) = ${query} THEN 0 ELSE 1 END AS rank
       FROM pastors WHERE search_normalize(full_name) LIKE ${pattern} ESCAPE chr(92)
       ORDER BY rank, full_name LIMIT 8)
    ) matches ORDER BY rank, name LIMIT 12
  `);
  return c.json({ results: rows });
});
