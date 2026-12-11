import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';
import { eq, ilike } from 'drizzle-orm';
import { removeVietnameseDiacritics } from '../lib/vietnamese';

async function seedPastoralAssignments() {
  const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('❌ Missing DATABASE_URL or DIRECT_URL in .env');
    process.exit(1);
  }

  console.log('🌱 Connecting to PostgreSQL and seeding pastoral assignments...');
  const client = postgres(connectionString, { prepare: false, max: 1 });
  const db = drizzle(client, { schema });

  await db.delete(schema.pastoralAssignments);

  const pastors = await db.select().from(schema.pastors);
  const churches = await db.select().from(schema.churches);

  const churchByName = new Map<string, number>();
  for (const church of churches) {
    const key = removeVietnameseDiacritics(church.name).toLowerCase();
    churchByName.set(key, church.id);
  }

  let linked = 0;
  for (const pastor of pastors) {
    if (!pastor.tenNhiemSo) continue;

    const searchKey = removeVietnameseDiacritics(pastor.tenNhiemSo).toLowerCase();
    const churchId = churchByName.get(searchKey);

    if (churchId) {
      await db.insert(schema.pastoralAssignments).values({
        churchId,
        pastorId: pastor.id,
        role: (pastor.chucVu || 'Quản nhiệm') === 'PTQN' ? 'Phụ tá' : pastor.chucVu || 'Quản nhiệm',
        isPrimary: true,
        assignmentType: 'church',
        workName: pastor.tenNhiemSo,
      });
      linked++;
    }
  }

  console.log(`✅ Seeded ${linked} pastoral assignments`);
  await client.end();
}

seedPastoralAssignments().catch((err) => {
  console.error('❌ Seed pastoral assignments failed:', err);
  process.exit(1);
});