import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { eq } from "drizzle-orm";
import * as schema from "./schema";
import rawSeedRecords from "./seed-data.json";
import { removeVietnameseDiacritics } from "../lib/vietnamese";

interface RawChurchSeed {
  form: string;
  legalType: string;
  autonomy: string | null;
  name: string;
  shortName: string;
  displayName: string;
  parentName: string | null;
  regionCode: string;
  foundedYear: number | null;
  oldWard: string | null;
  oldAddress: string | null;
  newAddress: string | null;
  newWard: string | null;
  pastorRaw: string | null;
  phone: string | null;
  memberCount: number;
  note: string | null;
  isInHcm: boolean;
  province?: string;
}

const REGION_METADATA: Record<
  string,
  { name: string; areaDescription: string; coordinatorName: string }
> = {
  I: {
    name: "Khu vực I",
    areaDescription:
      "Trung tâm Sài Gòn, Chợ Lớn, Quận 1, 3, 4, 5, 8, 10, Nhà Bè, Cần Giờ",
    coordinatorName: "Mục sư Võ Hoàng Sinh Nhựt",
  },
  II: {
    name: "Khu vực II",
    areaDescription: "TP. Thủ Đức (Quận 2, Quận 9, Thủ Đức cũ) & Khu Đông",
    coordinatorName: "Mục sư Trần Huỳnh Quốc Việt",
  },
  III: {
    name: "Khu vực III",
    areaDescription: "Tân Bình, Tân Phú, Phú Nhuận, Bình Thạnh, Gò Vấp",
    coordinatorName: "Mục sư Huỳnh Thành Tín",
  },
  IV: {
    name: "Khu vực IV",
    areaDescription: "Quận 6, Quận 11, Bình Tân, Quận 12, Hóc Môn, Củ Chi",
    coordinatorName: "Mục sư Nguyễn Văn Thiện",
  },
  V: {
    name: "Khu vực V",
    areaDescription:
      "Bình Dương mở rộng (Thủ Dầu Một, Thuận An, Dĩ An, Bến Cát, Tân Uyên)",
    coordinatorName: "Mục sư Nguyễn Hoàng Phú",
  },
  VI: {
    name: "Khu vực VI",
    areaDescription:
      "Bà Rịa – Vũng Tàu mở rộng (Vũng Tàu, Phú Mỹ, Châu Đức, Xuyên Mộc, Long Điền)",
    coordinatorName: "Mục sư Nguyễn Hoàng Thanh Lâm",
  },
};

const LEADERSHIP_DATA = [
  {
    role: "Trưởng ban",
    name: "Mục sư Lê An Khương",
    responsibilities: null,
    sortOrder: 0,
  },
  {
    role: "Phó Trưởng ban",
    name: "Mục sư Võ Hoàng Sinh Nhựt",
    responsibilities: "Trưởng khu vực 1",
    sortOrder: 1,
  },
  {
    role: "Ủy viên",
    name: "Mục sư Nguyễn Hoàng Thanh Lâm",
    responsibilities: "Thư ký BĐD · Trưởng khu vực 6",
    sortOrder: 2,
  },
  {
    role: "Ủy viên",
    name: "Mục sư Trần Huỳnh Quốc Việt",
    responsibilities: "Thủ quỹ BĐD · Công tác Y tế - Xã hội · Trưởng khu vực 2",
    sortOrder: 3,
  },
  {
    role: "Ủy viên",
    name: "Mục sư Nguyễn Văn Tơ",
    responsibilities: "Truyền giáo",
    sortOrder: 4,
  },
  {
    role: "Ủy viên",
    name: "Mục sư Nguyễn Văn Thiện",
    responsibilities: "Cơ Đốc giáo dục · Trưởng khu vực 4",
    sortOrder: 5,
  },
  {
    role: "Ủy viên",
    name: "Mục sư Nguyễn Hoàng Phú",
    responsibilities: "Thanh Thiếu nhi · Trưởng khu vực 5",
    sortOrder: 6,
  },
  {
    role: "Ủy viên",
    name: "Mục sư Trà Phục",
    responsibilities: "Công tác Phụ nữ",
    sortOrder: 7,
  },
  {
    role: "Ủy viên",
    name: "Mục sư Huỳnh Thành Tín",
    responsibilities: "Mục vụ thể thao · Trưởng khu vực 3",
    sortOrder: 8,
  },
];

const GOVERNANCE_LEVEL_DATA = [
  {
    tier: 1,
    code: "LVL-BĐD",
    name: "Cấp 1: Ban Đại Diện Tin Lành TP.HCM",
    description:
      "Cơ quan điều hành cao nhất cấp Thành phố, trực thuộc Tổng Liên Hội.",
    permissionsSummary:
      "Phê duyệt thành lập Chi hội, bổ nhiệm Quản nhiệm, điều phối 6 Khu vực & các Ban Chuyên Môn.",
  },
  {
    tier: 2,
    code: "LVL-KV",
    name: "Cấp 2: Ban Điều Hành Khu vực (KV I – VI)",
    description:
      "Quản lý hành chính và mục vụ theo cụm địa bàn liên phường/xã sau sáp nhập 2026.",
    permissionsSummary:
      "Giám sát hoạt động Chi hội, Điểm nhóm, báo cáo số liệu tín hữu và hiệp nguyện Khu vực.",
  },
  {
    tier: 3,
    code: "LVL-CH",
    name: "Cấp 3: Chi hội Cơ Sở (Tự Lập / Tự Dưỡng)",
    description:
      "Đơn vị Hội Thánh cơ sở có Ban Chấp Sự điều hành và Mục sư Quản nhiệm.",
    permissionsSummary:
      "Quản lý danh sách tín hữu, tài chánh nội bộ, các Ban Ngành và bảo trợ Hội nhánh / Điểm nhóm.",
  },
  {
    tier: 4,
    code: "LVL-ĐN",
    name: "Cấp 4: Hội nhánh & Điểm nhóm Trực Thuộc",
    description:
      "Điểm sinh hoạt truyền giảng và gây dựng đức tin trực thuộc một Chi hội mẹ.",
    permissionsSummary:
      "Sinh hoạt thờ phượng định kỳ dưới sự kiêm nhiệm hoặc đặc trách của Truyền đạo / Mục sư.",
  },
];

const DEPARTMENT_DATA = [
  {
    code: "BAN-TT",
    name: "Ban Thanh Tráng",
    levelScope: "Toàn Khu vực & Chi hội",
    headName: "Mục sư Nguyễn Công Minh Sơn",
    headTitle: "Trưởng Ban Thanh Tráng KV",
    activeUnitsCount: 118,
    totalMembersCount: 8450,
    description:
      "Mục vụ dành cho giới trẻ đi làm, gia đình trẻ và nhân sự chuyên môn tại các Chi hội.",
  },
  {
    code: "BAN-TN",
    name: "Ban Thanh Niên",
    levelScope: "Toàn Khu vực & Chi hội",
    headName: "Truyền đạo Phan Tùng Nghĩa",
    headTitle: "Đặc Trách Thanh Niên",
    activeUnitsCount: 134,
    totalMembersCount: 9620,
    description:
      "Sinh hoạt sinh viên, học sinh THPT, trại hè bồi linh và huấn luyện kỹ năng lãnh đạo trẻ.",
  },
  {
    code: "BAN-TCN",
    name: "Ban Thiếu Nhi & Trường Chúa Nhật",
    levelScope: "Cấp Chi hội & Điểm nhóm",
    headName: "Mục sư Nhiệm chức Phan Minh Thành",
    headTitle: "Trưởng Ban Cơ Đốc Giáo Dục",
    activeUnitsCount: 158,
    totalMembersCount: 7840,
    description:
      "Chương trình giáo dục Kinh Thánh theo lứa tuổi Ấu nhi, Nhi đồng, Thiếu nhi và Thiếu niên.",
  },
  {
    code: "BAN-PN",
    name: "Ban Phụ Nữ",
    levelScope: "Toàn Khu vực & Chi hội",
    headName: "Bà Mục sư Châu Minh Tâm",
    headTitle: "Trưởng Ban Phụ Nữ KV",
    activeUnitsCount: 142,
    totalMembersCount: 10200,
    description:
      "Bồi dưỡng đời sống gia đình Cơ Đốc, thăm viếng chăm sóc và công tác từ thiện xã hội.",
  },
  {
    code: "BAN-TRN",
    name: "Ban Tráng Niên & Lão Niên",
    levelScope: "Cấp Chi hội",
    headName: "Mục sư Trần Lương Đông",
    headTitle: "Cố Vấn Mục Vụ Tráng Niên",
    activeUnitsCount: 105,
    totalMembersCount: 5993,
    description:
      "Chăm sóc đời sống thuộc linh, cầu thay và nâng đỡ các tín hữu trung niên, cao tuổi.",
  },
  {
    code: "BAN-TG",
    name: "Ban Truyền Giảng & Mở Hội Thánh Mới",
    levelScope: "Liên Hội Thánh (KV I–VI)",
    headName: "Mục sư Lê Khắc Cường",
    headTitle: "Trưởng Ban Truyền Giảng",
    activeUnitsCount: 62,
    totalMembersCount: 3150,
    description:
      "Phát triển các Điểm nhóm mới, chương trình truyền giảng Khu vực và huấn luyện chứng đạo.",
  },
  {
    code: "BAN-AN",
    name: "Ban Âm Nhạc & Thờ Phượng",
    levelScope: "Toàn Khu vực",
    headName: "Truyền đạo Nguyễn Ngọc Tuấn",
    headTitle: "Điều Phối Thờ Phượng",
    activeUnitsCount: 129,
    totalMembersCount: 4120,
    description:
      "Đào tạo ca đoàn, ban nhạc lễ拜 và tổ chức các chương trình Thánh nhạc Khu vực.",
  },
  {
    code: "BAN-TC",
    name: "Ban Tài Chánh & Quản Trị Cơ Sở",
    levelScope: "Ban Đại Diện & Chi hội",
    headName: "Mục sư Võ Hoàng Sinh Nhựt",
    headTitle: "Thủ Quỹ Ban Đại Diện",
    activeUnitsCount: 110,
    totalMembersCount: 890,
    description:
      "Minh bạch ngân sách, hỗ trợ các Chi hội Tự dưỡng và thủ tục pháp lý cơ sở tôn giáo.",
  },
];

const NORMALIZE_PASTOR_NAME: Record<string, string> = {
  "v. h. thiên ân": "Vũ Hoàng Thiên Ân",
};

function normalizePastorName(raw: string): string {
  const key = raw.toLowerCase().trim();
  return NORMALIZE_PASTOR_NAME[key] ?? raw;
}

function parsePastorInfo(raw: string | null) {
  if (!raw) return null;
  const isConcurrent = /\(Kiêm\)/i.test(raw);
  const isSpecial = /\(ĐT\)/i.test(raw);
  const cleanName = normalizePastorName(
    raw.replace(/\((Kiêm|ĐT)\)/gi, "").trim(),
  );

  let title = "Mục sư";
  if (cleanName.startsWith("MsNc")) title = "Mục sư Nhiệm chức";
  else if (cleanName.startsWith("Tđ")) title = "Truyền đạo";

  const role = isConcurrent
    ? "Kiêm nhiệm"
    : isSpecial
      ? "Đặc trách"
      : "Quản nhiệm";
  return { cleanName, title, role };
}

async function seed() {
  const connectionString = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("❌ Missing DATABASE_URL or DIRECT_URL in .env");
    process.exit(1);
  }

  console.log(
    "🌱 Connecting to PostgreSQL and seeding Church Management System...",
  );
  const client = postgres(connectionString, { prepare: false, max: 1 });
  const db = drizzle(client, { schema });

  // Seed admin user
  const adminEmail = process.env.ADMIN_EMAIL || "admin@htkv.vn";
  const adminPassword = process.env.ADMIN_PASSWORD || "admin123";
  const passwordHash = await Bun.password.hash(adminPassword);

  const [existingAdmin] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, adminEmail));

  if (!existingAdmin) {
    await db.insert(schema.users).values({
      email: adminEmail,
      passwordHash,
      role: "admin",
    });
    console.log(
      `✅ Seeded admin user: ${adminEmail} (password: ${adminPassword})`,
    );
  } else {
    console.log(`ℹ️  Admin user already exists: ${adminEmail}`);
  }

  const records = rawSeedRecords as RawChurchSeed[];

  // 1. Seed Governance Levels
  for (const lvl of GOVERNANCE_LEVEL_DATA) {
    await db
      .insert(schema.governanceLevels)
      .values(lvl)
      .onConflictDoUpdate({
        target: schema.governanceLevels.tier,
        set: {
          name: lvl.name,
          description: lvl.description,
          permissionsSummary: lvl.permissionsSummary,
        },
      });
  }
  console.log(`✅ Seeded ${GOVERNANCE_LEVEL_DATA.length} governance levels`);

  // 2. Seed Regions (KV I - VI)
  const regionIdByCode = new Map<string, number>();
  for (const [code, meta] of Object.entries(REGION_METADATA)) {
    const [row] = await db
      .insert(schema.regions)
      .values({ code, ...meta })
      .onConflictDoUpdate({
        target: schema.regions.code,
        set: meta,
      })
      .returning();
    regionIdByCode.set(code, row.id);
  }
  console.log(
    `✅ Seeded ${regionIdByCode.size} administrative regions (KV I–VI)`,
  );

  // 3. Seed Ban Dai Dien leadership roster
  await db.delete(schema.leadershipMembers);
  await db.insert(schema.leadershipMembers).values(LEADERSHIP_DATA);
  console.log(`✅ Seeded ${LEADERSHIP_DATA.length} Ban Đại diện leaders`);

  // 3. Seed Deduplicated Pastors
  const existingPastors = await db.select().from(schema.pastors);
  const pastorIdByName = new Map<string, number>(
    existingPastors.map((p) => [p.fullName.toLowerCase(), p.id]),
  );

  for (const rec of records) {
    const parsed = parsePastorInfo(rec.pastorRaw);
    if (!parsed) continue;
    const key = parsed.cleanName.toLowerCase();
    if (!pastorIdByName.has(key)) {
      const [inserted] = await db
        .insert(schema.pastors)
        .values({
          fullName: parsed.cleanName,
          title: parsed.title,
          phone: rec.phone,
          status: "active",
          searchText: removeVietnameseDiacritics(
            `${parsed.cleanName} ${rec.phone ?? ""}`,
          ).toLowerCase(),
        })
        .returning();
      pastorIdByName.set(key, inserted.id);
    }
  }
  console.log(`✅ Seeded ${pastorIdByName.size} pastor records`);

  // Update searchText for existing pastors
  for (const pastor of existingPastors) {
    if (!pastor.searchText) {
      await db
        .update(schema.pastors)
        .set({
          searchText: removeVietnameseDiacritics(
            `${pastor.fullName} ${pastor.phone ?? ""}`,
          ).toLowerCase(),
        })
        .where(eq(schema.pastors.id, pastor.id));
    }
  }

  // 4. First Pass: Insert / Upsert all Churches
  const churchIdByShortName = new Map<string, number>();

  for (const rec of records) {
    const regionId =
      regionIdByCode.get(rec.regionCode) ?? regionIdByCode.get("I")!;

    // For branches (Điểm nhóm, Hội nhánh), make name unique by including parent name
    let uniqueName = rec.name;
    if (
      rec.parentName &&
      (rec.form === "Điểm nhóm" || rec.form === "Hội nhánh")
    ) {
      uniqueName = `${rec.name} (${rec.parentName})`;
    }

    const [upserted] = await db
      .insert(schema.churches)
      .values({
        form: rec.form,
        legalType: rec.legalType,
        autonomy: rec.autonomy,
        name: uniqueName,
        regionId,
        foundedYear: rec.foundedYear,
        newAddress: rec.newAddress,
        newWard: rec.newWard,
        province: rec.province ?? (rec.isInHcm ? "TP. HCM" : null),
        memberCount: rec.memberCount,
        note: rec.note,
      })
      .onConflictDoUpdate({
        target: schema.churches.name,
        set: {
          form: rec.form,
          legalType: rec.legalType,
          autonomy: rec.autonomy,
          regionId,
          foundedYear: rec.foundedYear,
          newAddress: rec.newAddress,
          newWard: rec.newWard,
          province: rec.province ?? (rec.isInHcm ? "TP. HCM" : null),
          memberCount: rec.memberCount,
          note: rec.note,
        },
      })
      .returning();

    churchIdByShortName.set(rec.name.toUpperCase(), upserted.id);
  }

  // 5. Second Pass: Link Parent Mother Churches (CH trực thuộc) & Pastoral Assignments
  await db.delete(schema.pastoralAssignments);

  let linkedParents = 0;
  let linkedPastors = 0;

  for (const rec of records) {
    // Use same unique name logic as first pass
    let uniqueName = rec.name;
    if (
      rec.parentName &&
      (rec.form === "Điểm nhóm" || rec.form === "Hội nhánh")
    ) {
      uniqueName = `${rec.name} (${rec.parentName})`;
    }
    const churchId = churchIdByShortName.get(uniqueName.toUpperCase());

    if (!churchId) continue;

    if (rec.parentName) {
      const parentId = churchIdByShortName.get(rec.parentName.toUpperCase());
      if (parentId && parentId !== churchId) {
        // Create branch record instead of parent_church_id
        await db
          .insert(schema.churchBranches)
          .values({
            parentChurchId: parentId,
            childChurchId: churchId,
            branchName: rec.name,
          })
          .onConflictDoNothing();
        linkedParents++;
      }
    }

    const parsed = parsePastorInfo(rec.pastorRaw);
    if (parsed) {
      const pastorId = pastorIdByName.get(parsed.cleanName.toLowerCase());
      if (pastorId) {
        await db.insert(schema.pastoralAssignments).values({
          churchId,
          pastorId,
          role: parsed.role,
          isPrimary: true,
        });
        linkedPastors++;
      }
    }
  }
  console.log(
    `✅ Seeded ${records.length} congregations (${linkedParents} parent Chi hội links, ${linkedPastors} pastoral assignments)`,
  );

  // 6. Seed Departments
  const seededDepts = [];
  for (const dept of DEPARTMENT_DATA) {
    const [row] = await db
      .insert(schema.departments)
      .values(dept)
      .onConflictDoUpdate({
        target: schema.departments.code,
        set: dept,
      })
      .returning();
    seededDepts.push(row);
  }
  console.log(`✅ Seeded ${seededDepts.length} functional departments`);

  // 7. Seed sample local department assignments for major Chi hội
  const majorChurches = records
    .filter((r) => r.form === "Chi hội" && r.memberCount >= 300)
    .slice(0, 10);
  for (const mc of majorChurches) {
    const cId = churchIdByShortName.get(mc.name.toUpperCase());
    if (!cId) continue;
    for (const dept of seededDepts.slice(0, 4)) {
      await db
        .insert(schema.churchDepartments)
        .values({
          churchId: cId,
          departmentId: dept.id,
          leaderName: `Chấp sự Đặc trách ${dept.name.replace("Ban ", "")}`,
          memberCount: Math.max(15, Math.round(mc.memberCount * 0.14)),
          meetingSchedule: "Chúa Nhật · 10:30",
        })
        .onConflictDoNothing();
    }
  }

  console.log("🎉 Database seed completed successfully!");
  await client.end();
}

seed().catch((err) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
