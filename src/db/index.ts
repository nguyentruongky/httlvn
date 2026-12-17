import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const configuredUrl = process.env.DATABASE_URL;
if (!configuredUrl) throw new Error('DATABASE_URL must be configured');
const databaseUrl = new URL(configuredUrl);
const isSupabasePooler = databaseUrl.hostname.endsWith('.pooler.supabase.com');

// postgres.js pipelines concurrent queries. Supavisor transaction mode can
// hang or return rows from a different query with this driver, even when
// prepared statements are disabled. Use session mode and release idle clients
// promptly so serverless instances do not hold backend connections for long.
if (isSupabasePooler) databaseUrl.port = '5432';

const client = postgres(databaseUrl.toString(), {
  prepare: false,
  max: isSupabasePooler || process.env.VERCEL ? 1 : 5,
  idle_timeout: isSupabasePooler ? 5 : 20,
  max_lifetime: 300,
  connect_timeout: 10,
});

export const db = drizzle(client, { schema });
