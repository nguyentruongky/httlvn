import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { z } from 'zod';
import { asc, eq, inArray, and, or, ilike, count, sql } from 'drizzle-orm';
import { db } from '../../db';
import { churches, regions, pastoralAssignments, pastors, churchBranches } from '../../db/schema';
import { requireAdmin } from '../middleware/auth';
import { matchesPrefix } from '../../lib/utils';
import { normalizeSearchQuery } from '../../lib/vietnamese';

const createChurchSchema = z.object({
  name: z.string().min(2).max(120),
  form: z.enum(['Chi hội', 'Điểm nhóm', 'Hội nhánh']),
  legalType: z.enum(['Chính thức', 'Nội bộ']).default('Chính thức'),
  regionCode: z.enum(['I', 'II', 'III', 'IV', 'V', 'VI']),
  parentChurchName: z.string().max(120).nullable().optional(),
  newAddress: z.string().min(3).max(220),
  newWard: z.string().min(2).max(80),
  pastorName: z.string().max(100).nullable().optional(),
  pastorRole: z.enum(['Quản nhiệm', 'Kiêm nhiệm', 'Đặc trách']).default('Quản nhiệm'),
  pastorPhone: z.string().max(20).nullable().optional(),
  memberCount: z.coerce.number().int().min(0).max(50000).default(50),
  regularAttendanceCount: z.coerce.number().int().min(0).max(50000).default(0),
  foundedYear: z.coerce.number().int().min(1900).max(2030).nullable().optional(),
});

const updateChurchSchema = z.object({
  memberCount: z.coerce.number().int().min(0).max(50000).optional(),
  regularAttendanceCount: z.coerce.number().int().min(0).max(50000).optional(),
  legalType: z.enum(['Chính thức', 'Nội bộ']).optional(),
  newAddress: z.string().min(3).max(220).optional(),
  newWard: z.string().max(80).optional(),
  foundedYear: z.coerce.number().int().min(1900).max(2030).nullable().optional(),
  name: z.string().min(2).max(120).optional(),
  note: z.string().max(500).nullable().optional(),
});

const idParam = z.object({ id: z.coerce.number().int().positive() });
const REGION_CODE_ALIASES: Record<string, string> = {
  KV1: 'I', KV2: 'II', KV3: 'III', KV4: 'IV', KV5: 'V', KV6: 'VI',
};
const canonicalRegionCode = (code: string | null | undefined) =>
  code ? REGION_CODE_ALIASES[code] ?? code : 'I';

function normalizeProvince(value: string | null | undefined): string {
  return (value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/gi, '').toLowerCase();
}

const assignmentSchema = z.object({
  pastorId: z.coerce.number().int().positive(),
  role: z.enum(['Quản nhiệm', 'Kiêm nhiệm', 'Đặc trách', 'Phụ tá']).default('Quản nhiệm'),
  isPrimary: z.boolean().default(true),
  assignmentType: z.enum(['church', 'organization', 'other']).default('church'),
  workName: z.string().max(200).nullable().optional(),
});

const updateAssignmentSchema = z.object({
  role: z.enum(['Quản nhiệm', 'Kiêm nhiệm', 'Đặc trách', 'Phụ tá']).optional(),
  isPrimary: z.boolean().optional(),
});

export const churchesRoute = new Hono()
  .get('/:id', zValidator('param', idParam), async (c) => {
    const { id } = c.req.valid('param');

    if (!db) return c.json({ error: 'Database not available' }, 503);

    const [detail] = await db
      .select({ church: churches, reg: regions, assign: pastoralAssignments, pastor: pastors })
      .from(churches)
      .leftJoin(regions, eq(regions.id, churches.regionId))
      .leftJoin(pastoralAssignments, eq(pastoralAssignments.churchId, churches.id))
      .leftJoin(pastors, eq(pastors.id, pastoralAssignments.pastorId))
      .where(eq(churches.id, id))
      .orderBy(asc(pastoralAssignments.id))
      .limit(1);

    if (!detail) return c.json({ error: 'Congregation not found' }, 404);

    const { church, reg, assign, pastor } = detail;

    return c.json({
      church: {
        id: church.id,
        stt: church.id,
        code: `CH-${String(church.id).padStart(3, '0')}`,
        form: church.form,
        legalType: church.legalType,
        name: church.name,
        shortName: church.name,
        parentChurchId: null,
        parentChurchName: null,
        regionCode: canonicalRegionCode(reg?.code),
        regionName: reg?.name ?? 'Khu vực I',
        foundedYear: church.foundedYear,
        newAddress: church.newAddress,
        newWard: church.newWard,
        isInHcm: Boolean(church.province),
        memberCount: church.memberCount,
        regularAttendanceCount: church.regularAttendanceCount,
        note: church.note,
        pastorId: pastor?.id ?? null,
        pastorName: pastor?.fullName ?? null,
        pastorTitle: pastor?.title ?? null,
        pastorRole: assign?.role ?? null,
        pastorPhone: pastor?.phone ? pastor.phone.replace(/\s+/g, '').trim() : null,
      },
    });
  })
  .get('/:id/pastors', zValidator('param', idParam), async (c) => {
    const { id } = c.req.valid('param');

    if (!db) return c.json({ error: 'Database not available' }, 500);

    const assignments = await db
      .select()
      .from(pastoralAssignments)
      .where(eq(pastoralAssignments.churchId, id));

    const pastorTable = pastors;
    const pastorIds = assignments.map((a) => a.pastorId);
    const allPastors =
      pastorIds.length > 0
        ? await db
            .select()
            .from(pastorTable)
            .where(inArray(pastorTable.id, pastorIds))
        : [];

    const pastorMap = new Map(allPastors.map((p) => [p.id, p]));

    return c.json({
      pastors: assignments.map((a) => {
        const p = pastorMap.get(a.pastorId);
        return {
          id: p?.id ?? null,
          name: p?.fullName ?? 'Unknown',
          title: p?.title ?? null,
          phone: p?.phone ?? null,
          role: a.role,
        };
      }),
    });
  })
  .get('/', async (c) => {
    const region = c.req.query('region') || 'ALL';
    const form = c.req.query('form') || 'ALL';
    const legalType = c.req.query('legalType') || 'ALL';
    const province = c.req.query('province') || 'ALL';
    const q = normalizeSearchQuery((c.req.query('q') || '').trim());
    const page = Math.max(Number(c.req.query('page')) || 1, 1);
    const limit = Math.max(Number(c.req.query('limit')) || 20, 1);

    if (!db) return c.json({ error: 'Database not available' }, 503);

    const offset = (page - 1) * limit;
    const whereParts = [];
    if (region !== 'ALL') {
      const canonical = canonicalRegionCode(region);
      const legacy = Object.entries(REGION_CODE_ALIASES)
        .filter(([, code]) => code === canonical)
        .map(([code]) => code);
      whereParts.push(inArray(regions.code, [canonical, ...legacy]));
    }
    if (form !== 'ALL') whereParts.push(eq(churches.form, form));
    if (legalType !== 'ALL') whereParts.push(eq(churches.legalType, legalType));
    if (province !== 'ALL') whereParts.push(ilike(churches.province, `%${province}%`));
    if (q) {
      const term = `%${q.replace(/[\\%_]/g, '\\$&')}%`;
      whereParts.push(or(
        sql`search_normalize(${churches.name}) LIKE ${term} ESCAPE chr(92)`,
        sql`exists (select 1 from pastoral_assignments pa join pastors p on p.id = pa.pastor_id where pa.church_id = ${churches.id} and search_normalize(p.search_text) LIKE ${term} ESCAPE chr(92))`,
        sql`exists (select 1 from church_branches cb join churches parent on parent.id = cb.parent_church_id where cb.child_church_id = ${churches.id} and search_normalize(parent.name) LIKE ${term} ESCAPE chr(92))`,
      )!);
    }
    const whereClause = whereParts.length ? and(...whereParts) : undefined;
    const [totalResult] = await db.select({ count: count() })
      .from(churches)
      .leftJoin(regions, eq(regions.id, churches.regionId))
      .where(whereClause);
    const total = totalResult?.count ?? 0;
    const rows = await db.select({ church: churches, reg: regions })
      .from(churches)
      .leftJoin(regions, eq(regions.id, churches.regionId))
      .where(whereClause)
      .orderBy(asc(churches.id))
      .limit(limit)
      .offset(offset);
    const allChurches = rows.map((row) => row.church);
    const allRegions = rows.map((row) => row.reg).filter((r): r is NonNullable<typeof r> => r !== null);
    const churchIds = allChurches.map((church) => church.id);
    const [allAssignments, allPastors, allBranches] = await Promise.all([
      churchIds.length ? db.select().from(pastoralAssignments).where(inArray(pastoralAssignments.churchId, churchIds)) : [],
      churchIds.length
        ? db.select({ pastor: pastors }).from(pastoralAssignments).innerJoin(pastors, eq(pastors.id, pastoralAssignments.pastorId)).where(inArray(pastoralAssignments.churchId, churchIds)).then((rows) => rows.map((row) => row.pastor))
        : [],
      churchIds.length ? db.select().from(churchBranches).where(inArray(churchBranches.childChurchId, churchIds)) : [],
    ]);

    const regionMap = new Map(allRegions.map((r) => [r.id, r]));
    const pastorMap = new Map(allPastors.map((p) => [p.id, p]));

    // Build parent name lookup from churchBranches
    const churchMap = new Map(allChurches.map((c) => [c.id, c]));
    const parentIds = [...new Set(allBranches.map((branch) => branch.parentChurchId))];
    const parentRows = parentIds.length ? await db.select().from(churches).where(inArray(churches.id, parentIds)) : [];
    for (const parent of parentRows) churchMap.set(parent.id, parent);
    const parentNameMap = new Map<number, string>();
    for (const b of allBranches) {
      const parent = churchMap.get(b.parentChurchId);
      if (parent) {
        parentNameMap.set(b.childChurchId, parent.name);
      }
    }

    // Build assignment map prioritizing Quản nhiệm role for each church
    const assignmentByChurch = new Map<number, typeof allAssignments[0]>();
    for (const a of allAssignments) {
      if (!a.churchId) continue;
      const existing = assignmentByChurch.get(a.churchId);
      if (!existing) {
        assignmentByChurch.set(a.churchId, a);
      } else {
        // Prefer Quản nhiệm over other roles, and isPrimary over non-primary
        const existingIsQuanNhiem = existing.role === 'Quản nhiệm';
        const currentIsQuanNhiem = a.role === 'Quản nhiệm';
        if (currentIsQuanNhiem && !existingIsQuanNhiem) {
          assignmentByChurch.set(a.churchId, a);
        } else if (currentIsQuanNhiem === existingIsQuanNhiem) {
          if (a.isPrimary && !existing.isPrimary) {
            assignmentByChurch.set(a.churchId, a);
          }
        }
      }
    }

    const childCountMap = new Map<number, number>();
    for (const branch of allBranches) {
      childCountMap.set(branch.parentChurchId, (childCountMap.get(branch.parentChurchId) ?? 0) + 1);
    }

    const list = allChurches.map((item) => {
      const reg = regionMap.get(item.regionId);
      const assign = assignmentByChurch.get(item.id);
      const pastor = assign ? pastorMap.get(assign.pastorId) : undefined;
      const parentName = parentNameMap.get(item.id) ?? null;

      return {
        id: item.id,
        stt: item.id,
        code: `CH-${String(item.id).padStart(3, '0')}`,
        form: item.form,
        legalType: item.legalType,
        name: item.name,
        shortName: item.name,
        parentChurchId: allBranches.find((branch) => branch.childChurchId === item.id)?.parentChurchId ?? null,
        parentChurchName: parentName,
        regionCode: canonicalRegionCode(reg?.code),
        regionName: reg?.name ?? 'Khu vực I',
        foundedYear: item.foundedYear,
        newAddress: item.newAddress,
        newWard: item.newWard,
        province: item.province,
        isInHcm: Boolean(item.province),
        memberCount: item.memberCount,
        regularAttendanceCount: item.regularAttendanceCount,
        note: item.note,
        pastorId: pastor?.id ?? null,
        pastorName: pastor?.fullName ?? null,
        pastorTitle: pastor?.title ?? null,
        pastorRole: assign?.role ?? null,
        pastorPhone: pastor?.phone
          ? pastor.phone.replace(/\s+/g, '').trim()
          : null,
        affiliatedCount: childCountMap.get(item.id) ?? 0,
      };
    });

    return c.json({
      churches: list,
      total,
      page,
      limit,
      hasMore: offset + limit < total,
    });
  })
  .post('/', requireAdmin(), zValidator('json', createChurchSchema), async (c) => {
    const body = c.req.valid('json');
    if (!db) return c.json({ error: 'Database not available' }, 503);

    const [reg] = await db
      .select()
      .from(regions)
      .where(eq(regions.code, body.regionCode));

    const [created] = await db
      .insert(churches)
      .values({
        form: body.form,
        legalType: body.legalType,
        name: body.name.toUpperCase(),
        regionId: reg?.id ?? 1,
        foundedYear: body.foundedYear ?? 2026,
        newAddress: body.newAddress,
        newWard: body.newWard,
        memberCount: body.memberCount,
        regularAttendanceCount: body.regularAttendanceCount ?? 0,
      })
      .returning();

    if (body.pastorName) {
      const [pastor] = await db
        .insert(pastors)
        .values({
          fullName: body.pastorName,
          title: 'Mục sư',
          phone: body.pastorPhone || null,
        })
        .returning();

      await db.insert(pastoralAssignments).values({
        churchId: created.id,
        pastorId: pastor.id,
        role: body.pastorRole,
        isPrimary: true,
      });
    }

    return c.json({ church: created }, 201);
  })
  .patch(
    '/:id',
    requireAdmin(),
    zValidator('param', idParam),
    zValidator('json', updateChurchSchema),
    async (c) => {
      const { id } = c.req.valid('param');
      const body = c.req.valid('json');

      if (!db) return c.json({ error: 'Database not available' }, 503);

      const [updated] = await db
        .update(churches)
        .set(body)
        .where(eq(churches.id, id))
        .returning();

      if (!updated) return c.json({ error: 'Congregation not found' }, 404);
      return c.json({ church: updated });
    }
  )
  // Get pastors for a church
  .get('/:id/pastors', zValidator('param', idParam), async (c) => {
    const { id } = c.req.valid('param');

    if (!db) return c.json({ error: 'Database not available' }, 500);

    const assignments = await db
      .select()
      .from(pastoralAssignments)
      .where(eq(pastoralAssignments.churchId, id));

    const pastorIds = assignments.map((a) => a.pastorId);
    const allPastors =
      pastorIds.length > 0
        ? await db.select().from(pastors).where(inArray(pastors.id, pastorIds))
        : [];

    const pastorMap = new Map(allPastors.map((p) => [p.id, p]));

    return c.json({
      pastors: assignments.map((a) => {
        const p = pastorMap.get(a.pastorId);
        return {
          id: p?.id ?? null,
          name: p?.fullName ?? 'Unknown',
          title: p?.title ?? null,
          phone: p?.phone ?? null,
          role: a.role,
          isPrimary: a.isPrimary,
          assignmentType: a.assignmentType,
          workName: a.workName,
        };
      }),
    });
  })
  // Add pastor to church
  .post(
    '/:id/pastors',
    requireAdmin(),
    zValidator('param', idParam),
    zValidator('json', assignmentSchema),
    async (c) => {
      const { id } = c.req.valid('param');
      const body = c.req.valid('json');

      if (!db) return c.json({ error: 'Database not available' }, 500);

      const [church] = await db.select().from(churches).where(eq(churches.id, id));
      if (!church) return c.json({ error: 'Congregation not found' }, 404);

      const [pastor] = await db.select().from(pastors).where(eq(pastors.id, body.pastorId));
      if (!pastor) return c.json({ error: 'Pastor not found' }, 404);

      // If adding a Quản nhiệm, ensure only one exists
      if (body.role === 'Quản nhiệm' && body.isPrimary) {
        await db
          .update(pastoralAssignments)
          .set({ isPrimary: false })
          .where(
            and(
              eq(pastoralAssignments.churchId, id),
              eq(pastoralAssignments.role, 'Quản nhiệm'),
            ),
          );
      }

      const [assignment] = await db
        .insert(pastoralAssignments)
        .values({
          churchId: id,
          pastorId: body.pastorId,
          role: body.role,
          isPrimary: body.isPrimary,
          assignmentType: body.assignmentType,
          workName: body.workName,
        })
        .returning();

      return c.json({ assignment }, 201);
    }
  )
  // Update pastor assignment
  .patch(
    '/:id/pastors/:assignmentId',
    requireAdmin(),
    zValidator('param', idParam.extend({ assignmentId: z.coerce.number().int().positive() })),
    zValidator('json', updateAssignmentSchema),
    async (c) => {
      const { id, assignmentId } = c.req.valid('param');
      const body = c.req.valid('json');

      if (!db) return c.json({ error: 'Database not available' }, 500);

      const [assignment] = await db
        .select()
        .from(pastoralAssignments)
        .where(
          and(
            eq(pastoralAssignments.id, assignmentId),
            eq(pastoralAssignments.churchId, id),
          ),
        );

      if (!assignment) return c.json({ error: 'Assignment not found' }, 404);

      // If setting as Quản nhiệm and primary, unset others
      if (body.role === 'Quản nhiệm' && body.isPrimary) {
        await db
          .update(pastoralAssignments)
          .set({ isPrimary: false })
          .where(
            and(
              eq(pastoralAssignments.churchId, id),
              eq(pastoralAssignments.role, 'Quản nhiệm'),
            ),
          );
      }

      const [updated] = await db
        .update(pastoralAssignments)
        .set(body)
        .where(eq(pastoralAssignments.id, assignmentId))
        .returning();

      return c.json({ assignment: updated });
    }
  )
  // Remove pastor from church
  .delete(
    '/:id/pastors/:assignmentId',
    requireAdmin(),
    zValidator('param', idParam.extend({ assignmentId: z.coerce.number().int().positive() })),
    async (c) => {
      const { id, assignmentId } = c.req.valid('param');

      if (!db) return c.json({ error: 'Database not available' }, 500);

      const [assignment] = await db
        .select()
        .from(pastoralAssignments)
        .where(
          and(
            eq(pastoralAssignments.id, assignmentId),
            eq(pastoralAssignments.churchId, id),
          ),
        );

      if (!assignment) return c.json({ error: 'Assignment not found' }, 404);

      await db.delete(pastoralAssignments).where(eq(pastoralAssignments.id, assignmentId));

      return c.json({ success: true });
    }
  );
