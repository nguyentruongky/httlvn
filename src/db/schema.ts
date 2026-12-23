import type { Changes } from "../shared/edit-requests";
import {
  pgTable,
  jsonb,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  real,
  index,
  primaryKey,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const searchDocuments = pgTable(
  "search_documents",
  {
    entityType: text("entity_type").notNull(),
    entityId: integer("entity_id").notNull(),
    name: text("name").notNull(),
    detail: text("detail"),
    searchText: text("search_text").notNull(),
  },
  (table) => ({
    pk: primaryKey({
      name: "search_documents_entity_pk",
      columns: [table.entityType, table.entityId],
    }),
  }),
);

export const governanceLevels = pgTable("governance_levels", {
  id: serial("id").primaryKey(),
  tier: integer("tier").notNull().unique(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  permissionsSummary: text("permissions_summary").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const organizations = pgTable(
  "organizations",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    nameIdx: index("organizations_name_idx").on(table.name),
  }),
);

export const regions = pgTable("regions", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  areaDescription: text("area_description").notNull(),
  coordinatorName: text("coordinator_name"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const leadershipMembers = pgTable(
  "leadership_members",
  {
    id: serial("id").primaryKey(),
    period: text("period"),
    role: text("role").notNull(),
    name: text("name").notNull(),
    responsibilities: text("responsibilities"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    roleIdx: index("leadership_members_role_idx").on(table.role),
    sortIdx: index("leadership_members_sort_idx").on(table.sortOrder),
  }),
);

export const pastors = pgTable(
  "pastors",
  {
    id: serial("id").primaryKey(),
    fullName: text("full_name").notNull(),
    title: text("title").notNull().default("Mục sư"),
    phone: text("phone"),
    email: text("email"),
    status: text("status").notNull().default("active"),
    chucVu: text("chuc_vu"),
    namSinh: integer("nam_sinh"),
    tenNhiemSo: text("ten_nhiem_so"),
    diaChi: text("dia_chi"),
    regionId: integer("region_id").references(() => regions.id, {
      onDelete: "set null",
    }),
    searchText: text("search_text"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    nameIdx: index("pastors_name_idx").on(table.fullName),
    searchIdx: index("pastors_search_idx").on(table.searchText),
    statusIdx: index("pastors_status_idx").on(table.status),
    regionIdx: index("pastors_region_idx").on(table.regionId),
  }),
);

export const pastorNhuDanh = pgTable("pastor_nhu_danh", {
  id: serial("id").primaryKey(),
  pastorId: integer("pastor_id")
    .notNull()
    .references(() => pastors.id, { onDelete: "cascade" }),
  nhuDanh: text("nhu_danh").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const pastorHistories = pgTable(
  "pastor_histories",
  {
    id: serial("id").primaryKey(),
    pastorId: integer("pastor_id")
      .notNull()
      .references(() => pastors.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    workplace: text("workplace").notNull(),
    locationType: text("location_type"),
    startYear: integer("start_year"),
    endYear: integer("end_year"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    pastorIdx: index("pastor_histories_pastor_idx").on(table.pastorId),
    sortIdx: index("pastor_histories_sort_idx").on(
      table.pastorId,
      table.sortOrder,
    ),
  }),
);

export const churches = pgTable(
  "churches",
  {
    id: serial("id").primaryKey(),
    form: text("form").notNull().default("Chi hội"),
    legalType: text("legal_type").notNull().default("Chính thức"),
    name: text("name").notNull().unique(),
    regionId: integer("region_id").references(() => regions.id, {
      onDelete: "restrict",
    }),
    foundedYear: integer("founded_year"),
    newAddress: text("new_address"),
    newWard: text("new_ward"),
    province: text("province"),
    memberCount: integer("member_count").notNull().default(0),
    regularAttendanceCount: integer("regular_attendance_count")
      .notNull()
      .default(0),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    regionIdx: index("churches_region_idx").on(table.regionId),
    nameIdx: index("churches_name_idx").on(table.name),
  }),
);

export const ministryContacts = pgTable(
  "ministry_contacts",
  {
    id: serial("id").primaryKey(),
    period: text("period").notNull(),
    department: text("department").notNull(),
    name: text("name").notNull(),
    note: text("note"),
    pastorId: integer("pastor_id").references(() => pastors.id, {
      onDelete: "set null",
    }),
    churchId: integer("church_id").references(() => churches.id, {
      onDelete: "set null",
    }),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    periodNameIdx: uniqueIndex("ministry_contacts_period_name_idx").on(
      table.period,
      table.name,
    ),
    periodDepartmentIdx: index("ministry_contacts_period_department_idx").on(
      table.period,
      table.department,
    ),
  }),
);

export const churchBranches = pgTable(
  "church_branches",
  {
    id: serial("id").primaryKey(),
    parentChurchId: integer("parent_church_id")
      .notNull()
      .references(() => churches.id, { onDelete: "cascade" }),
    childChurchId: integer("child_church_id")
      .notNull()
      .references(() => churches.id, { onDelete: "cascade" }),
    branchName: text("branch_name"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    parentIdx: index("church_branches_parent_idx").on(table.parentChurchId),
    childIdx: index("church_branches_child_idx").on(table.childChurchId),
  }),
);

export const pastoralAssignments = pgTable(
  "pastoral_assignments",
  {
    id: serial("id").primaryKey(),
    churchId: integer("church_id").references(() => churches.id, {
      onDelete: "cascade",
    }),
    organizationId: integer("organization_id").references(
      () => organizations.id,
      { onDelete: "cascade" },
    ),
    pastorId: integer("pastor_id")
      .notNull()
      .references(() => pastors.id, { onDelete: "cascade" }),
    role: text("role").notNull().default("Quản nhiệm"),
    isPrimary: boolean("is_primary").notNull().default(true),
    assignmentType: text("assignment_type").notNull().default("church"),
    workName: text("work_name"),
    rawAssignmentText: text("raw_assignment_text"),
    assignedAt: timestamp("assigned_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => ({
    pastorIdx: index("assignments_pastor_idx").on(table.pastorId),
    churchIdx: index("assignments_church_idx").on(table.churchId),
    orgIdx: index("assignments_org_idx").on(table.organizationId),
  }),
);

export const departments = pgTable("departments", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  levelScope: text("level_scope").notNull(),
  headName: text("head_name").notNull(),
  headTitle: text("head_title").notNull(),
  activeUnitsCount: integer("active_units_count").notNull().default(0),
  totalMembersCount: integer("total_members_count").notNull().default(0),
  description: text("description").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const churchDepartments = pgTable("church_departments", {
  id: serial("id").primaryKey(),
  churchId: integer("church_id")
    .notNull()
    .references(() => churches.id, { onDelete: "cascade" }),
  departmentId: integer("department_id")
    .notNull()
    .references(() => departments.id, { onDelete: "cascade" }),
  leaderName: text("leader_name").notNull(),
  memberCount: integer("member_count").notNull().default(0),
  meetingSchedule: text("meeting_schedule")
    .notNull()
    .default("Chúa Nhật · 10:30"),
});

export const administrativeWards = pgTable("administrative_wards", {
  id: serial("id").primaryKey(),
  stt: integer("stt"),
  name: text("name").notNull(),
  province: text("province").notNull().default("TP.HCM"),
  areaKm2: real("area_km2"),
  population: integer("population"),
  hasChurch: boolean("has_church").notNull().default(false),
  regionId: integer("region_id").references(() => regions.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const churchPersonnel = pgTable("church_personnel", {
  id: serial("id").primaryKey(),
  churchId: integer("church_id").references(() => churches.id, {
    onDelete: "set null",
  }),
  regionId: integer("region_id").references(() => regions.id, {
    onDelete: "set null",
  }),
  rawChurchName: text("raw_church_name"),
  fullName: text("full_name").notNull(),
  ministryRole: text("ministry_role")
    .notNull()
    .default("Đặc trách Truyền giáo"),
  phone: text("phone"),
  email: text("email"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const assemblyDelegates = pgTable("assembly_delegates", {
  id: serial("id").primaryKey(),
  assemblyNumber: integer("assembly_number").notNull().default(49),
  delegateCategory: text("delegate_category").notNull(),
  stt: integer("stt").notNull(),
  title: text("title").notNull(),
  lastName: text("last_name"),
  firstName: text("first_name"),
  fullName: text("full_name").notNull(),
  birthYear: integer("birth_year"),
  role: text("role"),
  churchId: integer("church_id").references(() => churches.id, {
    onDelete: "set null",
  }),
  pastorId: integer("pastor_id").references(() => pastors.id, {
    onDelete: "set null",
  }),
  rawChurchName: text("raw_church_name"),
  province: text("province").notNull().default("Tp. HCM"),
  autonomyNote: text("autonomy_note"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const lessons = pgTable("lessons", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  sourceUrl: text("source_url").notNull(),
  tags: text("tags").array().notNull().default([]),
  questions: text("questions").notNull(),
  contact: text("contact").notNull(),
  lessonType: text("lesson_type"),
  searchText: text("search_text"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().default("user"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const editRequests = pgTable("edit_requests", {
  id: serial("id").primaryKey(),
  targetType: text("target_type").notNull(),
  targetId: integer("target_id").notNull(),
  targetName: text("target_name").notNull(),
  requesterName: text("requester_name").notNull(),
  requesterEmail: text("requester_email").notNull(),
  reason: text("reason").notNull(),
  changes: jsonb("changes").$type<Changes>().notNull(),
  previousValues: jsonb("previous_values").$type<Changes>().notNull(),
  status: text("status").notNull().default("pending"),
  notificationSentAt: timestamp("notification_sent_at", { withTimezone: true }),
  reviewedBy: integer("reviewed_by").references(() => users.id),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({ statusIdx: index("edit_requests_status_idx").on(table.status) }));
