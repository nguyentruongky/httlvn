import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const configuredUrl = process.env.DATABASE_URL;
const databaseUrl = configuredUrl ? new URL(configuredUrl) : null;
const isSupabasePooler = databaseUrl?.hostname.endsWith('.pooler.supabase.com') ?? false;

// Session pooling pins a backend connection to each serverless client, even
// between requests. This API uses transactions, not session-scoped features.
if (databaseUrl && isSupabasePooler) databaseUrl.port = '6543';

// Disable prepared statements for Supabase Supavisor Transaction Pooler (port 6543)
const client = databaseUrl
  ? postgres(databaseUrl.toString(), {
      prepare: false,
      max: isSupabasePooler || process.env.VERCEL ? 1 : 5,
      idle_timeout: 20,
      max_lifetime: 300,
      connect_timeout: 10,
    })
  : null;

export const db = client ? drizzle(client, { schema }) : null;
export const hasDatabase = Boolean(db);
