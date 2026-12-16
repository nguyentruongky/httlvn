import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { db } from "../../db";
import {
  pastors,
  pastoralAssignments,
  churches,
  regions,
  pastorNhuDanh,
  pastorHistories,
  organizations,
} from "../../db/schema";
import { eq, inArray, ilike, or, desc, count, sql } from "drizzle-orm";
import { memoryStore } from "../memory-store";
import { requireAdmin } from "../middleware/auth";
import { matchesPrefix } from "../../lib/utils";
import { removeVietnameseDiacritics } from "../../lib/vietnamese";

const updatePastorSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  phone: z.string().max(20).nullable().optional(),
  email: z.string().email().max(100).nullable().optional(),
  chucVu: z.string().max(100).nullable().optional(),
  namSinh: z.coerce.number().int().min(1900).max(2100).nullable().optional(),
  tenNhiemSo: z.string().max(100).nullable().optional(),
  diaChi: z.string().max(200).nullable().optional(),
  status: z.enum(["active", "inactive"]).optional(),
  histories: z
    .array(
      z.object({
        title: z.string().min(1).max(100),
        workplace: z.string().min(1).max(200),
        locationType: z.string().max(50).nullable().optional(),
        startYear: z.coerce
          .number()
          .int()
          .min(1900)
          .max(2100)
          .nullable()
          .optional(),
        endYear: z.coerce
          .number()
          .int()
          .min(1900)
          .max(2100)
          .nullable()
          .optional(),
      }),
    )
    .optional(),
});

const NORMALIZE_PASTOR_NAME: Record<string, string> = {
  "v. h. thiên ân": "Vũ Hoàng Thiên Ân",
};

function normalizePastorName(raw: string): string {
  const key = raw.toLowerCase().trim();
  return NORMALIZE_PASTOR_NAME[key] ?? raw;
}

function parsePastorName(raw: string): {
  name: string;
  namSinh: number | null;
} {
  const match = raw.match(/[\[\(](\d{4})[\]\)]\s*$/);
  const namSinh = match ? Number(match[1]) : null;
  const name = match ? raw.replace(/[\[\(]\d{4}[\]\)]\s*$/, "").trim() : raw;
  return { name: normalizePastorName(name), namSinh };
}

function normalizePhone(phone: string | null): string | null {
  if (!phone) return null;
  return phone.replace(/\s+/g, "").trim() || null;
}

const CHUC_DANH_ROLE_KEYWORDS = [
  "quản nhiệm",
  "kiêm nhiệm",
  "phụ tá",
  "phụ trách",
  "đặc trách",
  "tạm lo",
  "ủy viên tlh",
  "ủy viên",
  "trưởng ban",
  "chuyên trách",
  "phó hội trưởng",
  "viện trưởng",
  "phó tổng thủ quỹ",
  "hội trưởng",
  "thư ký",
  "giám quản",
  "giám thị",
  "giám học",
  "truyền giáo tại",
  "nhân sự đại diện",
];

function stripDateSuffix(text: string): string {
  return text.replace(/\s*\(NK:\s*\d{4}-\d{4}\)\s*$/i, "");
}

const PASTOR_DETAIL_CACHE_TTL_MS = 5 * 60 * 1000;
const pastorDetailCache = new Map<
  number,
  { expiresAt: number; response: { pastor: unknown } }
>();

export const pastorRoute = new Hono()
  .get("/", async (c) => {
    const q = (c.req.query("q") || "").trim().toLowerCase();
    const page = Math.max(Number(c.req.query("page")) || 1, 1);
    const limit = Math.max(Number(c.req.query("limit")) || 20, 1);
    const offset = (page - 1) * limit;

    if (!db) {
      const map = new Map<
        string,
        {
          name: string;
          title: string;
          phone: string | null;
          chucVu: string | null;
          nhuDanh: string | null;
          assignments: {
            churchId: number | null;
            organizationId: number | null;
            churchName: string;
            form: string;
            regionCode: string;
            role: string;
            memberCount: number;
            source: "db" | "chuc-danh";
            isInHcm: boolean;
          }[];
        }
      >();

      for (const ch of memoryStore.churches) {
        if (!ch.pastorName) continue;
        const key = normalizePastorName(ch.pastorName);
        const existing = map.get(key);
        const assignment = {
          churchId: ch.id,
          organizationId: null as number | null,
          churchName: ch.name,
          form: ch.form,
          regionCode: ch.regionCode,
          role: ch.pastorRole ?? "Quản nhiệm",
          memberCount: ch.memberCount,
          source: "db" as const,
          isInHcm: Boolean(ch.province),
        };
        if (existing) {
          existing.assignments.push(assignment);
          if (!existing.phone && ch.pastorPhone)
            existing.phone = normalizePhone(ch.pastorPhone);
          else if (existing.phone)
            existing.phone = normalizePhone(existing.phone);
        } else {
          map.set(key, {
            ...parsePastorName(ch.pastorName),
            title: ch.pastorTitle ?? "Mục sư",
            phone: normalizePhone(ch.pastorPhone),
            chucVu: null,
            nhuDanh: null,
            assignments: [assignment],
          });
        }
      }

      let list = Array.from(map.values()).sort((a, b) => {
        const aHasHcm = a.assignments.some((x) => x.isInHcm);
        const bHasHcm = b.assignments.some((x) => x.isInHcm);
        if (aHasHcm !== bHasHcm) return bHasHcm ? 1 : -1;
        const aLast = a.name.trim().split(/\s+/).pop() ?? "";
        const bLast = b.name.trim().split(/\s+/).pop() ?? "";
        return aLast.localeCompare(bLast, "vi", { sensitivity: "base" });
      });

      if (q) {
        list = list.filter(
          (p) =>
            matchesPrefix(p.name, q) ||
            p.assignments.some((a) => matchesPrefix(a.churchName, q)),
        );
      }

      list.sort((a, b) => {
        const aHasHcm = a.assignments.some((x) => x.isInHcm);
        const bHasHcm = b.assignments.some((x) => x.isInHcm);
        if (aHasHcm !== bHasHcm) return bHasHcm ? 1 : -1;
        const aLast = a.name.trim().split(/\s+/).pop() ?? "";
        const bLast = b.name.trim().split(/\s+/).pop() ?? "";
        return aLast.localeCompare(bLast, "vi", { sensitivity: "base" });
      });

      const memoryStart = (page - 1) * limit;
      const memoryPage = list.slice(memoryStart, memoryStart + limit);
      return c.json({
        pastor: memoryPage,
        total: list.length,
        page,
        limit,
        hasMore: memoryStart + limit < list.length,
      });
    }

    // Build search condition
    const searchTerm = q
      ? `%${removeVietnameseDiacritics(q).toLowerCase()}%`
      : null;

    // Get total count first
    let whereClause: any;
    if (searchTerm) {
      whereClause = or(
        ilike(pastors.searchText, searchTerm),
        sql`exists (
        select 1 from pastoral_assignments pa
        join churches ch on pa.church_id = ch.id
        where pa.pastor_id = ${pastors.id}
        and ch.name ILIKE ${searchTerm}
      )`,
      );
    }

    const [totalResult] = await db
      .select({ count: count() })
      .from(pastors)
      .where(whereClause);

    const total = totalResult?.count || 0;

    // Fetch paginated pastors
    const pastorRows = await db
      .select()
      .from(pastors)
      .where(whereClause)
      .orderBy(
        // Sort: HCM first, then by last name, then by ID for stable pagination
        sql`case when exists (
        select 1 from pastoral_assignments pa
        join churches ch on pa.church_id = ch.id
        where pa.pastor_id = ${pastors.id}
        and ch.province ILIKE 'TP%HCM%'
      ) then 0 else 1 end`,
        sql`split_part(trim(${pastors.fullName}), ' ', array_length(string_to_array(trim(${pastors.fullName}), ' '), 1))`,
        sql`${pastors.id}`,
      )
      .limit(limit)
      .offset(offset);

    if (pastorRows.length === 0) {
      return c.json({ pastor: [], total: 0, page, limit, hasMore: false });
    }

    const pastorIds = pastorRows.map((p) => p.id);

    // Fetch assignments for these pastors only
    const allAssignments = await db
      .select()
      .from(pastoralAssignments)
      .where(inArray(pastoralAssignments.pastorId, pastorIds));

    const assignmentsByPastor = new Map<number, typeof allAssignments>();
    for (const assignment of allAssignments) {
      const group = assignmentsByPastor.get(assignment.pastorId);
      if (group) group.push(assignment);
      else assignmentsByPastor.set(assignment.pastorId, [assignment]);
    }

    const churchIds = allAssignments
      .map((a) => a.churchId)
      .filter((id): id is number => id !== null);
    const organizationIds = allAssignments
      .map((a) => a.organizationId)
      .filter((id): id is number => id !== null);

    const [allChurches, allOrganizations, allRegions, allNhuDanh] =
      await Promise.all([
        churchIds.length > 0
          ? db.select().from(churches).where(inArray(churches.id, churchIds))
          : [],
        organizationIds.length > 0
          ? db
              .select()
              .from(organizations)
              .where(inArray(organizations.id, organizationIds))
          : [],
        db.select().from(regions),
        db
          .select()
          .from(pastorNhuDanh)
          .where(inArray(pastorNhuDanh.pastorId, pastorIds)),
      ]);

    const churchMap = new Map(allChurches.map((ch) => [ch.id, ch]));
    const orgMap = new Map(allOrganizations.map((o) => [o.id, o]));
    const regionMap = new Map(allRegions.map((r) => [r.id, r]));
    const nhuDanhMap = new Map(allNhuDanh.map((n) => [n.pastorId, n.nhuDanh]));

    const list = pastorRows.map((p) => {
      const parsed = parsePastorName(p.fullName);

      const dbAssigns = (assignmentsByPastor.get(p.id) ?? [])
        .map((a) => {
          if (a.assignmentType === "other") {
            return {
              churchId: null as number | null,
              organizationId: null as number | null,
              churchName: a.workName ?? a.rawAssignmentText ?? "Công việc khác",
              form: "Khác" as const,
              regionCode: "—" as const,
              role: a.role,
              memberCount: 0,
              source: "db" as const,
              isInHcm: false,
              isOtherWork: true,
            };
          }
          if (a.organizationId) {
            const org = orgMap.get(a.organizationId);
            return {
              churchId: null as number | null,
              organizationId: a.organizationId,
              churchName: org?.name ?? "Unknown",
              form: "Cơ quan" as const,
              regionCode: "—" as const,
              role: a.role,
              memberCount: 0,
              source: "db" as const,
              isInHcm: false,
              isOtherWork: false,
            };
          }
          const ch = churchMap.get(a.churchId as number);
          const reg = ch ? regionMap.get(ch.regionId) : undefined;
          return {
            churchId: a.churchId as number | null,
            organizationId: null as number | null,
            churchName: ch?.name ?? "Unknown",
            form: ch?.form ?? "Chi hội",
            regionCode: reg?.code ?? "I",
            role: a.role,
            memberCount: ch?.memberCount ?? 0,
            source: "db" as const,
            isInHcm: Boolean(ch?.province),
            isOtherWork: false,
          };
        });

      return {
        id: p.id,
        name: parsed.name,
        title: p.title,
        phone: normalizePhone(p.phone),
        email: p.email,
        chucVu: p.chucVu,
        namSinh: p.namSinh ?? parsed.namSinh,
        tenNhiemSo: p.tenNhiemSo,
        diaChi: p.diaChi,
        nhuDanh: nhuDanhMap.get(p.id) ?? null,
        assignments: [...dbAssigns],
      };
    });

    // Deduplicate pastors by normalized name (merge assignments, keep best data)
    const dedupedMap = new Map<
      string,
      {
        id: number;
        name: string;
        title: string | null;
        phone: string | null;
        email: string | null;
        chucVu: string | null;
        namSinh: number | null;
        tenNhiemSo: string | null;
        diaChi: string | null;
        nhuDanh: string | null;
        assignments: {
          churchId: number | null;
          organizationId: number | null;
          churchName: string;
          form: string;
          regionCode: string;
          role: string;
          memberCount: number;
          source: "db" | "chuc-danh";
          isInHcm: boolean;
          isOtherWork?: boolean;
        }[];
      }
    >();

    for (const person of list) {
      const key = normalizePastorName(person.name);
      const existing = dedupedMap.get(key);
      if (existing) {
        existing.assignments.push(...person.assignments);
        if (!existing.phone && person.phone) existing.phone = person.phone;
        if (!existing.email && person.email) existing.email = person.email;
        if (!existing.chucVu && person.chucVu) existing.chucVu = person.chucVu;
        if (!existing.namSinh && person.namSinh)
          existing.namSinh = person.namSinh;
        if (!existing.title && person.title) existing.title = person.title;
      } else {
        dedupedMap.set(key, {
          ...person,
          assignments: [...person.assignments],
        });
      }
    }

    // Deduplicate assignments within each pastor by normalized church name
    const normalizeChurchKey = (name: string) =>
      name
        .trim()
        .replace(/^(chi hội|hội nhánh|điểm nhóm)\s+/i, "")
        .replace(/\s*\([^)]*\)\s*$/, "")
        .toLowerCase()
        .replace(/\s+/g, " ");

    for (const pastor of dedupedMap.values()) {
      const dedupedAssignments = new Map<
        string,
        (typeof pastor.assignments)[number]
      >();
      for (const a of pastor.assignments) {
        const key = normalizeChurchKey(a.churchName);
        const existing = dedupedAssignments.get(key);
        if (!existing) {
          dedupedAssignments.set(key, a);
        } else if (a.source === "db" && existing.source !== "db") {
          dedupedAssignments.set(key, a);
        } else if (
          a.source === "db" &&
          existing.source === "db" &&
          a.churchId !== null &&
          existing.churchId === null
        ) {
          dedupedAssignments.set(key, a);
        }
      }
      pastor.assignments = Array.from(dedupedAssignments.values());
    }

    let dedupedList = Array.from(dedupedMap.values());

    dedupedList.sort((a, b) => {
      const aHasHcm = a.assignments.some((x) => x.isInHcm);
      const bHasHcm = b.assignments.some((x) => x.isInHcm);
      if (aHasHcm !== bHasHcm) return bHasHcm ? 1 : -1;
      const aLast = a.name.trim().split(/\s+/).pop() ?? "";
      const bLast = b.name.trim().split(/\s+/).pop() ?? "";
      return aLast.localeCompare(bLast, "vi", { sensitivity: "base" });
    });

    return c.json({
      pastor: dedupedList,
      total,
      page,
      limit,
      hasMore: offset + limit < total,
    });
  })

  .get("/:identifier", async (c) => {
    // Numeric identifiers use the primary key; retain legacy name links.
    const name = c.req.param("identifier");
    const id = /^\d+$/.test(name) ? Number(name) : null;
    if (id !== null && (!Number.isSafeInteger(id) || id < 1 || id > 2147483647)) {
      return c.json({ error: "Invalid pastor ID" }, 400);
    }

    if (!db) {
      const churches = memoryStore.churches.filter(
        (ch) =>
          ch.pastorName && ch.pastorName.toLowerCase() === name.toLowerCase(),
      );
      if (churches.length === 0)
        return c.json({ error: "Pastor not found" }, 404);
      const first = churches[0];
      const assignments = churches.map((ch) => ({
        churchId: ch.id,
        churchName: ch.name,
        form: ch.form,
        regionCode: ch.regionCode,
        regionName: ch.regionName,
        role: ch.pastorRole ?? "Quản nhiệm",
        memberCount: ch.memberCount,
      }));
      return c.json({
        pastor: {
          name: first.pastorName,
          title: first.pastorTitle ?? "Mục sư",
          phone: first.pastorPhone ?? null,
          email: first.pastorEmail ?? null,
          chucVu: null,
          namSinh: null,
          tenNhiemSo: null,
          diaChi: null,
          nhuDanh: null,
          status: "active",
          assignments,
          histories: [],
        },
      });
    }

    if (id !== null) {
      const cached = pastorDetailCache.get(id);
      if (cached && cached.expiresAt > Date.now()) {
        return c.json(cached.response);
      }
      if (cached) pastorDetailCache.delete(id);
    }

    const [pastor] = await db
      .select()
      .from(pastors)
      .where(id !== null ? eq(pastors.id, id) : eq(pastors.fullName, name))
      .limit(1);
    if (!pastor) return c.json({ error: "Pastor not found" }, 404);

    const [assignmentRows, histories] = await Promise.all([
      db
        .select({
          assignment: pastoralAssignments,
          churchName: churches.name,
          churchForm: churches.form,
          churchMemberCount: churches.memberCount,
          organizationName: organizations.name,
          regionCode: regions.code,
          regionName: regions.name,
        })
        .from(pastoralAssignments)
        .leftJoin(churches, eq(pastoralAssignments.churchId, churches.id))
        .leftJoin(regions, eq(churches.regionId, regions.id))
        .leftJoin(organizations, eq(pastoralAssignments.organizationId, organizations.id))
        .where(eq(pastoralAssignments.pastorId, pastor.id)),
      db.select().from(pastorHistories)
        .where(eq(pastorHistories.pastorId, pastor.id))
        .orderBy(pastorHistories.sortOrder, desc(pastorHistories.startYear)),
    ]);

    const assignments = assignmentRows.map((row) => {
      const a = row.assignment;
      if (a.assignmentType === "other") {
        return {
          churchId: null as number | null,
          organizationId: null as number | null,
          churchName: a.workName ?? a.rawAssignmentText ?? "Công việc khác",
          form: "Khác" as const,
          regionCode: "—" as const,
          role: a.role,
          memberCount: 0,
          source: "db" as const,
          isInHcm: false,
          isOtherWork: true,
        };
      }
      if (a.organizationId) {
        return {
          churchId: null as number | null,
          organizationId: a.organizationId,
          churchName: row.organizationName ?? "Unknown",
          form: "Cơ quan" as const,
          regionCode: "—" as const,
          role: a.role,
          memberCount: 0,
          source: "db" as const,
          isInHcm: false,
        };
      }
      return {
        churchId: a.churchId,
        organizationId: null as number | null,
        churchName: row.churchName ?? "Unknown",
        form: row.churchForm ?? "Chi hội",
        regionCode: row.regionCode ?? "I",
        regionName: row.regionName ?? "Khu vực I",
        role: a.role,
        memberCount: row.churchMemberCount ?? 0,
        isPrimary: a.isPrimary,
      };
    });

    const response = {
      pastor: {
        id: pastor.id,
        name: pastor.fullName,
        title: pastor.title,
        phone: pastor.phone,
        status: pastor.status,
        email: pastor.email,
        chucVu: pastor.chucVu,
        namSinh: pastor.namSinh,
        tenNhiemSo: pastor.tenNhiemSo,
        diaChi: pastor.diaChi,
        assignments,
        histories: histories.map((history) => ({
          id: history.id,
          title: history.title,
          workplace: history.workplace,
          locationType: history.locationType,
          startYear: history.startYear,
          endYear: history.endYear,
          sortOrder: history.sortOrder,
        })),
      },
    };

    pastorDetailCache.set(pastor.id, {
      expiresAt: Date.now() + PASTOR_DETAIL_CACHE_TTL_MS,
      response,
    });

    return c.json(response);
  })
  .patch(
    "/:name",
    requireAdmin(),
    zValidator("json", updatePastorSchema),
    async (c) => {
      const name = decodeURIComponent(c.req.param("name"));
      const body = c.req.valid("json");

      if (!db) return c.json({ error: "Database not available" }, 503);

      const [pastor] = await db
        .select()
        .from(pastors)
        .where(eq(pastors.fullName, name))
        .limit(1);

      if (!pastor) return c.json({ error: "Pastor not found" }, 404);

      const { histories, ...pastorData } = body;

      const updated = await db.transaction(async (tx) => {
        const [pastorRecord] = await tx
          .update(pastors)
          .set(pastorData)
          .where(eq(pastors.id, pastor.id))
          .returning();

        if (!pastorRecord) return null;

        if (histories) {
          await tx
            .delete(pastorHistories)
            .where(eq(pastorHistories.pastorId, pastor.id));

          if (histories.length > 0) {
            await tx.insert(pastorHistories).values(
              histories.map((history, sortOrder) => ({
                pastorId: pastor.id,
                title: history.title,
                workplace: history.workplace,
                locationType: history.locationType ?? null,
                startYear: history.startYear ?? null,
                endYear: history.endYear ?? null,
                sortOrder,
              })),
            );
          }
        }

        return pastorRecord;
      });

      if (!updated) return c.json({ error: "Pastor not found" }, 404);

      pastorDetailCache.delete(pastor.id);

      const updatedHistories = await db
        .select()
        .from(pastorHistories)
        .where(eq(pastorHistories.pastorId, pastor.id))
        .orderBy(pastorHistories.sortOrder);

      return c.json({
        pastor: {
          ...updated,
          histories: updatedHistories,
        },
      });
    },
  )

  .get("/organizations/:id", async (c) => {
    const id = Number(c.req.param("id"));

    if (!db) return c.json({ error: "Database not available" }, 500);

    const [org] = await db
      .select()
      .from(organizations)
      .where(eq(organizations.id, id));
    if (!org) return c.json({ error: "Organization not found" }, 404);

    const allAssignments = await db
      .select()
      .from(pastoralAssignments)
      .where(eq(pastoralAssignments.organizationId, id));

    const pastorIds = allAssignments.map((a) => a.pastorId);
    const allPastors =
      pastorIds.length > 0
        ? await db.select().from(pastors).where(inArray(pastors.id, pastorIds))
        : [];

    const pastorMap = new Map(allPastors.map((p) => [p.id, p]));

    const relatedPastors = allAssignments.map((a) => {
      const p = pastorMap.get(a.pastorId);
      return {
        id: p?.id ?? null,
        name: p?.fullName ?? "Unknown",
        title: p?.title ?? null,
        phone: p?.phone ?? null,
        role: a.role,
      };
    });

    return c.json({
      organization: {
        id: org.id,
        name: org.name,
      },
      pastors: relatedPastors,
    });
  });

export function clearPastorDetailCache(id?: number) {
  if (id === undefined) pastorDetailCache.clear();
  else pastorDetailCache.delete(id);
}
