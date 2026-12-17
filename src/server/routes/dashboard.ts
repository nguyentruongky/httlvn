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
  leadershipMembers,
} from "../../db/schema";
import { memoryStore } from "../memory-store";

const CANONICAL_REGION_CODES = ["I", "II", "III", "IV", "V", "VI"] as const;
const canonicalRegionCode = (code: string) => {
  const normalized = code.trim().toUpperCase();
  const match = normalized.match(/^(?:KV\s*)?([1-6])$/);
  return match ? CANONICAL_REGION_CODES[Number(match[1]) - 1] : normalized;
};

export const dashboardRoute = new Hono().get("/", async (c) => {
  if (!db) {
    const list = memoryStore.churches.filter((church) =>
      CANONICAL_REGION_CODES.some((code) => code === canonicalRegionCode(church.regionCode)),
    );
    const totalMembers = list.reduce((sum, item) => sum + item.memberCount, 0);
    const chiHoiCount = list.filter((x) => x.form === "Chi hội").length;
    const diemNhomCount = list.filter((x) => x.form === "Điểm nhóm").length;
    const hoiNhanhCount = list.filter((x) => x.form === "Hội nhánh").length;
    const tuLapCount = list.filter((x) => x.autonomy === "Tự lập").length;
    const tuDuongCount = list.filter((x) => x.autonomy === "Tự dưỡng").length;
    const chinhThucCount = list.filter(
      (x) => x.legalType === "Chính thức",
    ).length;
    const noiBoCount = list.filter((x) => x.legalType === "Nội bộ").length;

    const uniquePastors = new Set(
      list.map((x) => x.pastorName?.trim().toLocaleLowerCase("vi"))
        .filter((name): name is string => Boolean(name)),
    );

    const regionBreakdown = CANONICAL_REGION_CODES.map((code, index) => {
      const reg = memoryStore.regions.find((item) => canonicalRegionCode(item.code) === code)
        ?? { id: index + 1, code, name: `Khu vực ${code}`, areaDescription: "", coordinatorName: null };
      const regChurches = list.filter((church) => canonicalRegionCode(church.regionCode) === code);
      return {
        ...reg,
        code,
        totalUnits: regChurches.length,
        chiHoiCount: regChurches.filter((x) => x.form === "Chi hội").length,
        diemNhomCount: regChurches.filter((x) => x.form === "Điểm nhóm").length,
        hoiNhanhCount: regChurches.filter((x) => x.form === "Hội nhánh").length,
        memberCount: regChurches.reduce((s, x) => s + x.memberCount, 0),
      };
    });

    return c.json({
      mode: "memory" as const,
      summary: {
        totalCongregations: list.length,
        totalMembers,
        chiHoiCount,
        diemNhomCount,
        hoiNhanhCount,
        tuLapCount,
        tuDuongCount,
        chinhThucCount,
        noiBoCount,
        totalPastors: uniquePastors.size,
        totalDepartments: memoryStore.departments.filter((department) =>
          department.levelScope === "regional" || department.levelScope === "city"
        ).length,
      },
      regionBreakdown,
      governanceLevels: memoryStore.governanceLevels,
      leadershipMembers: memoryStore.leadershipMembers,
    });
  }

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

  const [allLevels, allDepartments, allLeadershipMembers] = await Promise.all([
    db.select().from(governanceLevels).catch(() => []),
    db.select({ id: departments.id }).from(departments).catch(() => []),
    db.select().from(leadershipMembers).orderBy(leadershipMembers.sortOrder).catch(() => []),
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
    leadershipMembers: allLeadershipMembers,
  });
});
