import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { db } from "../../db";
import {
  churches,
  regions,
  governanceLevels,
  pastors,
  pastoralAssignments,
  departments,
} from "../../db/schema";
import { LEADERSHIP_MEMBERS } from "../../shared/leadership";

const CANONICAL_REGION_CODES = ["I", "II", "III", "IV", "V", "VI"] as const;
const canonicalRegionCode = (code: string) => {
  const normalized = code.trim().toUpperCase();
  const match = normalized.match(/^(?:KV\s*)?([1-6])$/);
  return match ? CANONICAL_REGION_CODES[Number(match[1]) - 1] : normalized;
};

export const dashboardRoute = new Hono().get("/", async (c) => {
  if (!db) return c.json({ error: 'Database not available' }, 503);

  const [storedChurches, allRegions, allPastors] = await Promise.all([
    db.select({
      regionId: churches.regionId,
      form: churches.form,
      legalType: churches.legalType,
      autonomy: churches.autonomy,
      memberCount: churches.memberCount,
    }).from(churches),
    db.select().from(regions),
    db.selectDistinct({ id: pastors.id, regionCode: regions.code })
      .from(pastors)
      .innerJoin(pastoralAssignments, eq(pastoralAssignments.pastorId, pastors.id))
      .innerJoin(churches, eq(churches.id, pastoralAssignments.churchId))
      .innerJoin(regions, eq(regions.id, churches.regionId)),
  ]);

  const includedRegionIds = new Set(allRegions.filter((region) =>
    CANONICAL_REGION_CODES.some((code) => code === canonicalRegionCode(region.code)),
  ).map((region) => region.id));
  const totalPastors = new Set(allPastors.filter((pastor) =>
    CANONICAL_REGION_CODES.some((code) => code === canonicalRegionCode(pastor.regionCode)),
  ).map((pastor) => pastor.id)).size;
  const allChurches = storedChurches.filter((church) => includedRegionIds.has(church.regionId!)).map((church) => ({
    ...church,
    form: church.form === "Chi hội nội bộ" ? "Chi hội" : church.form,
    legalType: church.form === "Chi hội nội bộ" ? "Nội bộ" : church.legalType,
  }));
  const totalMembers = allChurches.reduce(
    (sum, item) => sum + item.memberCount,
    0,
  );

  const regionBreakdown = CANONICAL_REGION_CODES.map((code, index) => {
      const matchingRegions = allRegions.filter((item) => canonicalRegionCode(item.code) === code);
      const reg = matchingRegions[0];
      const regionIds = new Set(matchingRegions.map((item) => item.id));
      const regChurches = allChurches.filter((church) => {
        if (regionIds.has(church.regionId)) return true;
        const churchRegion = allRegions.find((item) => item.id === church.regionId);
        return churchRegion ? canonicalRegionCode(churchRegion.code) === code : false;
      });
      return {
        ...(reg ?? { id: index + 1, code, name: `Khu vực ${code}`, areaDescription: "", coordinatorName: null }),
        code,
        name: reg?.name ?? `Khu vực ${code}`,
        totalUnits: regChurches.length,
        chiHoiCount: regChurches.filter((x) => x.form === "Chi hội").length,
        diemNhomCount: regChurches.filter((x) => x.form === "Điểm nhóm").length,
        hoiNhanhCount: regChurches.filter((x) => x.form === "Hội nhánh").length,
        memberCount: regChurches.reduce((s, x) => s + x.memberCount, 0),
      };
    });

  const [allLevels, allDepartments] = await Promise.all([
    db.select().from(governanceLevels).catch(() => []),
    db.select({ id: departments.id }).from(departments).catch(() => []),
  ]);

  return c.json({
    mode: "postgres" as const,
    summary: {
      totalCongregations: allChurches.length,
      totalMembers,
      chiHoiCount: allChurches.filter((x) => x.form === "Chi hội").length,
      diemNhomCount: allChurches.filter((x) => x.form === "Điểm nhóm").length,
      hoiNhanhCount: allChurches.filter((x) => x.form === "Hội nhánh").length,
      tuLapCount: allChurches.filter((x) => x.autonomy === "Tự lập").length,
      tuDuongCount: allChurches.filter((x) => x.autonomy === "Tự dưỡng").length,
      chinhThucCount: allChurches.filter((x) => x.legalType === "Chính thức")
        .length,
      noiBoCount: allChurches.filter((x) => x.legalType === "Nội bộ").length,
      totalPastors,
      totalDepartments: allDepartments.length,
    },
    regionBreakdown,
    governanceLevels: allLevels.sort((a, b) => a.tier - b.tier),
    leadershipMembers: LEADERSHIP_MEMBERS,
  });
});
