import { z } from "zod";

export const churchFields = {
  foundedYear: "Năm thành lập",
  memberCount: "Số tín hữu",
  regularAttendanceCount: "Số trung tín",
};
export const pastorFields = {
  title: "Chức danh",
  namSinh: "Năm sinh",
  phone: "Điện thoại",
  email: "Email",
};
export const pastorRoles = [
  "Quản nhiệm",
  "Kiêm nhiệm",
  "Đặc trách",
  "Phụ tá",
] as const;
export const ministryDepartments = [
  "Truyền giáo",
  "Thanh thiếu nhi",
  "Thể thao",
  "Cơ Đốc giáo dục",
  "Công tác y tế xã hội",
  "Công tác phụ nữ",
] as const;
export const numericFields = [
  "foundedYear",
  "memberCount",
  "regularAttendanceCount",
  "namSinh",
];
const year = z.number().int().min(1000).max(2200).nullable();
const historyChange = z
  .object({
    historyId: z.number().int().positive().optional(),
    role: z.string().trim().min(1).max(1000).optional(),
    startYear: year,
    endYear: z
      .union([
        year,
        z
          .string()
          .trim()
          .regex(/^(?:\d{4}|nay|hiện nay)$/i),
      ])
      .transform((value) =>
        typeof value === "string"
          ? /^\d{4}$/.test(value)
            ? Number(value)
            : null
          : value,
      )
      .pipe(year),
    churchOrOrgName: z.string().trim().min(1).max(300),
  })
  .strict()
  .refine(
    (value) =>
      value.startYear === null ||
      value.endYear === null ||
      value.endYear >= value.startYear,
    { message: "Năm kết thúc phải sau năm bắt đầu." },
  );
const pastorUpdate = z
  .object({
    pastorName: z.string().trim().min(1).max(200),
    pastorId: z.number().int().positive().optional(),
    role: z.string().trim().min(1).max(100),
  })
  .strict();
export const churchChanges = z
  .object({
    foundedYear: year.optional(),
    memberCount: z.number().int().min(0).max(10000000).optional(),
    regularAttendanceCount: z.number().int().min(0).max(10000000).optional(),
    pastorUpdates: z.array(pastorUpdate).min(1).max(50).optional(),
    pastorRemovals: z
      .array(
        z
          .object({
            pastorId: z.number().int().positive(),
            pastorName: z.string().trim().min(1).max(200),
            role: z.string().trim().min(1).max(100),
          })
          .strict(),
      )
      .min(1)
      .max(50)
      .optional(),
    ministryContact: z
      .object({
        department: z.enum(ministryDepartments),
        personName: z.string().trim().min(1).max(200),
        note: z.string().trim().max(300).nullable().optional(),
        email: z
          .union([z.string().trim().email().max(254), z.literal(""), z.null()])
          .optional(),
        phone: z.string().trim().max(50).nullable().optional(),
      })
      .strict()
      .optional(),
  })
  .strict();
export const pastorChanges = z
  .object({
    title: z.string().trim().min(1).max(100).optional(),
    phone: z.string().trim().max(50).nullable().optional(),
    email: z
      .union([z.string().trim().email().max(254), z.literal(""), z.null()])
      .optional(),
    namSinh: year.optional(),
    pastorHistories: z.array(historyChange).min(1).max(50).optional(),
    pastorHistoryRemovals: z.array(z.number().int().positive()).min(1).max(50).optional(),
  })
  .strict();
export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };
export type Changes = Record<string, JsonValue>;
export const requestSchema = z.object({
  targetType: z.enum(["church", "pastor"]),
  targetId: z.number().int().positive(),
  requesterName: z.string().trim().max(200).default(""),
  requesterEmail: z
    .union([z.string().trim().email().max(254), z.string().trim().length(0)])
    .default(""),
  reason: z.string().trim().max(2000).default(""),
  changes: z
    .record(z.unknown())
    .refine((value) => Object.keys(value).length > 0),
});

const detailLabels: Record<string, string> = {
  historyId: "Mã giai đoạn",
  workplace: "Nhiệm sở",
  title: "Chức vụ",
  startYear: "Từ năm",
  endYear: "Đến năm",
  churchOrOrgName: "Nhiệm sở",
  notes: "Chức vụ / ghi chú",
  pastorName: "Giáo phẩm",
  pastorId: "Mã giáo phẩm",
  role: "Chức vụ",
  action: "Thao tác",
  rawAssignmentText: "Ghi chú",
  isPrimary: "Nhiệm sở chính",
  department: "Mục vụ",
  personName: "Họ tên",
  email: "Email",
  phone: "Điện thoại",
  note: "Vai trò / ghi chú",
};
export function formatChange(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (Array.isArray(value))
    return value.length ? value.map(formatChange).join("\n\n") : "—";
  if (typeof value === "object")
    return Object.entries(value)
      .filter(([key]) => key in detailLabels)
      .map(
        ([key, item]) =>
          `${detailLabels[key]}: ${key === "action" ? (({ assign: "Bổ nhiệm", update: "Cập nhật", remove: "Thôi kiêm nhiệm" } as Record<string, string>)[String(item)] ?? String(item)) : formatChange(item)}`,
      )
      .join("\n");
  return typeof value === "boolean" ? (value ? "Có" : "Không") : String(value);
}
