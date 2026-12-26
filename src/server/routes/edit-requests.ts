import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "../../db";
import {
  churches,
  pastors,
  editRequests,
  pastoralAssignments,
  pastorHistories,
} from "../../db/schema";
import { requireAdmin } from "../middleware/auth";
import {
  churchChanges,
  churchFields,
  pastorChanges,
  pastorFields,
  requestSchema,
  formatChange,
  type Changes,
} from "../../shared/edit-requests";
import { normalizeSearchQuery } from "../../lib/vietnamese";
import { clearPastorDetailCache } from "./pastor";
import { sendSmtpEmail } from "../email/smtp";

type RequestRow = typeof editRequests.$inferSelect;
function describeChanges(request: RequestRow): string {
  return Object.entries(request.changes)
    .map(([field, value]) => {
      if (field === "pastorUpdates" && Array.isArray(value)) {
        const previous = Array.isArray(request.previousValues[field])
          ? request.previousValues[field]
          : [];
        return `Cập nhật giáo phẩm:\n${value
          .map((item) => {
            const pastor = item as Record<string, unknown>;
            const assignment = previous.find(
              (entry) =>
                typeof entry === "object" &&
                entry !== null &&
                !Array.isArray(entry) &&
                entry.pastorId === pastor.pastorId,
            );
            const oldRole =
              assignment &&
              typeof assignment === "object" &&
              !Array.isArray(assignment)
                ? assignment.role
                : undefined;
            return oldRole === undefined
              ? `- Thêm ${pastor.pastorName} với chức vụ ${pastor.role}`
              : `- ${pastor.pastorName}: ${oldRole === pastor.role ? `giữ chức vụ ${pastor.role}` : `${oldRole} → ${pastor.role}`}`;
          })
          .join("\n")}`;
      }
      if (field === "pastorRemovals" && Array.isArray(value)) {
        return `Gỡ giáo phẩm khỏi Hội Thánh:\n${value
          .map((item) => {
            const pastor = item as Record<string, unknown>;
            return `- ${pastor.pastorName} (chức vụ hiện tại: ${pastor.role})`;
          })
          .join("\n")}`;
      }
      if (field === "ministryContact" && value && typeof value === "object") {
        const contact = value as Record<string, unknown>;
        return `Người phụ trách mục vụ (${formatChange(contact.department)}):\n- Họ tên: ${formatChange(contact.personName)}\n- Vai trò / ghi chú: ${formatChange(contact.note)}\n- Email: ${formatChange(contact.email)}\n- Điện thoại: ${formatChange(contact.phone)}`;
      }
      if (field === "pastorHistories" && Array.isArray(value)) {
        return `Cập nhật quá trình hầu việc Chúa:\n${value
          .map((item) => {
            const history = item as Record<string, unknown>;
            return `- ${history.churchOrOrgName} (${formatChange(history.startYear)}–${history.endYear == null ? "nay" : formatChange(history.endYear)})${history.role ? `, ${history.role}` : ""}`;
          })
          .join("\n")}`;
      }
      if (field === "pastorHistoryRemovals" && Array.isArray(value)) {
        const previous = Array.isArray(request.previousValues[field])
          ? request.previousValues[field]
          : [];
        return `Xóa quá trình hầu việc Chúa:\n${value
          .map((id) => {
            const history = previous.find(
              (item) => typeof item === "object" && item !== null && !Array.isArray(item) && item.id === id,
            );
            return history && typeof history === "object" && !Array.isArray(history)
              ? `- ${formatChange(history.workplace)} (${formatChange(history.startYear)}–${history.endYear == null ? "nay" : formatChange(history.endYear)})`
              : `- #${id}`;
          })
          .join("\n")}`;
      }
      const labels =
        request.targetType === "church" ? churchFields : pastorFields;
      return `${(labels as Record<string, string>)[field] ?? field}: ${formatChange(request.previousValues[field])} → ${formatChange(value)}`;
    })
    .join("\n\n");
}
async function notify(request: RequestRow, requestOrigin: string) {
  const origin = process.env.APP_URL?.trim() || requestOrigin;
  await sendSmtpEmail({
    to: "nguyentruongky33@gmail.com",
    subject: `Yêu cầu chỉnh sửa #${request.id}: ${request.targetName}`,
    text: `${request.requesterName || "Khách truy cập"}${request.requesterEmail ? ` (${request.requesterEmail})` : ""} đề nghị chỉnh sửa ${request.targetType === "church" ? "Hội Thánh" : "giáo phẩm"} ${request.targetName}.\n\nLý do: ${request.reason || "Không cung cấp"}\n\nNội dung đề nghị:\n${describeChanges(request)}\n\nĐăng nhập quản trị để duyệt: ${origin.replace(/\/$/, "")}/admin/edit-requests`,
  });
  // Only record success after the SMTP server accepts the recipient.
  await db!
    .update(editRequests)
    .set({ notificationSentAt: new Date() })
    .where(eq(editRequests.id, request.id));
}

// jsonb reorders object keys; compare values independently of that storage order.
function canonicalValue(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(canonicalValue);
  if (value !== null && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, item]) => [key, canonicalValue(item)]),
    );
  return value;
}
function fail(message: string, status: 400 | 404 | 409 = 409): never {
  throw new HTTPException(status, { message });
}
const listSchema = z.object({
  status: z.enum(["pending", "approved", "rejected"]).default("pending"),
  page: z.coerce.number().int().min(1).default(1),
});
const idSchema = z.object({ id: z.coerce.number().int().positive() });
export const editRequestsRoute = new Hono()
  .post("/", zValidator("json", requestSchema), async (c) => {
    if (!db) return c.json({ error: "Database not available" }, 503);
    const body = c.req.valid("json");
    const parsed = (
      body.targetType === "church" ? churchChanges : pastorChanges
    ).safeParse(body.changes);
    if (!parsed.success)
      return c.json(
        {
          error: parsed.error.issues
            .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
            .join("; "),
        },
        400,
      );
    const table = body.targetType === "church" ? churches : pastors;
    const [target] = await db
      .select()
      .from(table)
      .where(eq(table.id, body.targetId));
    if (!target) return c.json({ error: "Không tìm thấy thông tin." }, 404);
    if (body.targetType === "church") {
      const updates = churchChanges.parse(parsed.data).pastorUpdates;
      const pastorIds = new Set<number>();
      for (const update of updates ?? []) {
        const matches = await db
          .select()
          .from(pastors)
          .where(
            update.pastorId
              ? and(
                  eq(pastors.id, update.pastorId),
                  sql`lower(trim(${pastors.fullName})) = lower(${update.pastorName})`,
                )
              : sql`lower(trim(${pastors.fullName})) = lower(${update.pastorName})`,
          )
          .limit(2);
        if (matches.length !== 1)
          return c.json(
            {
              error: `Giáo phẩm “${update.pastorName}” phải khớp duy nhất một hồ sơ hiện có.`,
            },
            400,
          );
        update.pastorId = matches[0].id;
        if (pastorIds.has(update.pastorId)) {
          return c.json(
            { error: "Mỗi giáo phẩm chỉ được cập nhật một lần trong yêu cầu." },
            400,
          );
        }
        pastorIds.add(update.pastorId);
      }
      if (updates)
        (parsed.data as z.infer<typeof churchChanges>).pastorUpdates = updates;
      const removals = churchChanges.parse(parsed.data).pastorRemovals ?? [];
      const removalKeys = new Set<string>();
      for (const removal of removals) {
        const key = `${removal.pastorId}:${removal.role}`;
        const matches = await db
          .select({ id: pastoralAssignments.id })
          .from(pastoralAssignments)
          .innerJoin(pastors, eq(pastors.id, pastoralAssignments.pastorId))
          .where(
            and(
              eq(pastoralAssignments.churchId, body.targetId),
              eq(pastoralAssignments.pastorId, removal.pastorId),
              eq(pastoralAssignments.role, removal.role),
              eq(pastors.fullName, removal.pastorName),
            ),
          );
        if (
          matches.length !== 1 ||
          removalKeys.has(key) ||
          pastorIds.has(removal.pastorId)
        ) {
          return c.json(
            {
              error:
                "Giáo phẩm cần gỡ không hợp lệ hoặc đã thay đổi. Vui lòng đóng và mở lại biểu mẫu.",
            },
            400,
          );
        }
        removalKeys.add(key);
      }
    }
    if (body.targetType === "pastor") {
      const pastorChange = pastorChanges.parse(parsed.data);
      const histories = pastorChange.pastorHistories ?? [];
      const removals = pastorChange.pastorHistoryRemovals ?? [];
      const existing = await db
        .select()
        .from(pastorHistories)
        .where(eq(pastorHistories.pastorId, body.targetId));
      const historyIds = new Set<number>();
      for (const history of histories) {
        if (history.historyId === undefined) continue;
        if (
          !existing.some((item) => item.id === history.historyId) ||
          historyIds.has(history.historyId)
        ) {
          return c.json(
            {
              error:
                "Giai đoạn hầu việc Chúa không hợp lệ. Vui lòng đóng và mở lại biểu mẫu.",
            },
            400,
          );
        }
        historyIds.add(history.historyId);
      }
      if (
        new Set(removals).size !== removals.length ||
        removals.some(
          (id) =>
            !existing.some((item) => item.id === id) || historyIds.has(id),
        )
      ) {
        return c.json(
          { error: "Giai đoạn hầu việc Chúa cần xóa không hợp lệ. Vui lòng đóng và mở lại biểu mẫu." },
          400,
        );
      }
    }
    const current = target as unknown as Changes;
    const changes: Changes = {};
    const previousValues: Changes = {};
    for (const [key, value] of Object.entries(parsed.data)) {
      if (value !== undefined && value !== current[key]) {
        changes[key] = value as Changes[string];
        previousValues[key] =
          key === "pastorUpdates" || key === "pastorRemovals"
            ? JSON.parse(
                JSON.stringify(
                  await db
                    .select()
                    .from(pastoralAssignments)
                    .where(eq(pastoralAssignments.churchId, body.targetId))
                    .orderBy(asc(pastoralAssignments.id)),
                ),
              )
            : key === "pastorHistories" || key === "pastorHistoryRemovals"
              ? JSON.parse(
                  JSON.stringify(
                    await db
                      .select()
                      .from(pastorHistories)
                      .where(eq(pastorHistories.pastorId, body.targetId))
                      .orderBy(asc(pastorHistories.id)),
                  ),
                )
              : (current[key] ?? null);
      }
    }
    if (!Object.keys(changes).length)
      return c.json({ error: "Vui lòng thay đổi ít nhất một thông tin." }, 400);
    // Only use contact-based throttling when a contact was provided; anonymous
    // requests must not share an empty-email rate-limit bucket.
    if (body.requesterEmail) {
      const [recent] = await db
        .select()
        .from(editRequests)
        .where(eq(editRequests.requesterEmail, body.requesterEmail))
        .orderBy(desc(editRequests.createdAt))
        .limit(1);
      if (recent && Date.now() - recent.createdAt.getTime() < 60000)
        return c.json(
          { error: "Vui lòng chờ một phút trước khi gửi yêu cầu tiếp theo." },
          429,
        );
    }
    const [request] = await db
      .insert(editRequests)
      .values({
        ...body,
        changes,
        previousValues,
        targetName: String(current.name ?? current.fullName),
      })
      .returning();
    let notificationSent = false;
    try {
      await notify(request, new URL(c.req.url).origin);
      notificationSent = true;
    } catch (error) {
      console.error("[Edit request notification]", request.id, error);
    }
    return c.json({ id: request.id, notificationSent }, 201);
  })
  .get("/ministry-contacts", async (c) => {
    if (!db) return c.json({ contacts: [] }, 503);
    const rows = await db
      .select({
        requestId: editRequests.id,
        targetId: editRequests.targetId,
        churchName: churches.name,
        changes: editRequests.changes,
      })
      .from(editRequests)
      .innerJoin(churches, eq(editRequests.targetId, churches.id))
      .where(
        and(
          eq(editRequests.targetType, "church"),
          eq(editRequests.status, "approved"),
        ),
      )
      .orderBy(desc(editRequests.reviewedAt), desc(editRequests.id));
    const contacts = rows.flatMap((row) => {
      const contact = row.changes.ministryContact;
      if (!contact || typeof contact !== "object" || Array.isArray(contact))
        return [];
      const entry = contact as Record<string, unknown>;
      return [
        {
          requestId: row.requestId,
          churchId: row.targetId,
          church: row.churchName,
          department: entry.department,
          name: entry.personName,
          note: entry.note || null,
          email: entry.email || null,
          phone: entry.phone || null,
        },
      ];
    });
    return c.json({ contacts });
  })
  .get("/", requireAdmin(), zValidator("query", listSchema), async (c) => {
    const { status, page } = c.req.valid("query");
    const rows = await db!
      .select()
      .from(editRequests)
      .where(eq(editRequests.status, status))
      .orderBy(desc(editRequests.createdAt), desc(editRequests.id))
      .limit(21)
      .offset((page - 1) * 20);
    return c.json({ requests: rows.slice(0, 20), hasMore: rows.length > 20 });
  })
  .post(
    "/:id/notify",
    requireAdmin(),
    zValidator("param", idSchema),
    async (c) => {
      const [request] = await db!
        .select()
        .from(editRequests)
        .where(eq(editRequests.id, c.req.valid("param").id));
      if (!request) return c.json({ error: "Không tìm thấy yêu cầu." }, 404);
      if (!request.notificationSentAt) {
        try {
          await notify(request, new URL(c.req.url).origin);
        } catch (error) {
          console.error("[Edit request notification]", request.id, error);
          return c.json(
            {
              error:
                "Chưa gửi được email. Yêu cầu vẫn được lưu; vui lòng thử lại sau.",
            },
            502,
          );
        }
      }
      return c.json({ ok: true });
    },
  )
  .post(
    "/:id/review",
    requireAdmin(),
    zValidator("param", idSchema),
    zValidator(
      "json",
      z.object({ decision: z.enum(["approved", "rejected"]) }),
    ),
    async (c) => {
      const id = c.req.valid("param").id;
      const { decision } = c.req.valid("json");
      const result = await db!.transaction(async (tx) => {
        const [request] = await tx
          .select()
          .from(editRequests)
          .where(eq(editRequests.id, id))
          .for("update");
        if (!request) fail("Không tìm thấy yêu cầu.", 404);
        if (request.status !== "pending") fail("Yêu cầu đã được xử lý.");
        if (decision === "approved") {
          const parsed = (
            request.targetType === "church" ? churchChanges : pastorChanges
          ).safeParse(request.changes);
          if (!parsed.success)
            fail("Dữ liệu yêu cầu không hợp lệ. Vui lòng từ chối và gửi lại.");
          const table = request.targetType === "church" ? churches : pastors;
          const [target] = await tx
            .select()
            .from(table)
            .where(eq(table.id, request.targetId))
            .for("update");
          if (!target) fail("Thông tin gốc đã bị xóa.");
          const current = target as unknown as Changes;
          for (const [key, value] of Object.entries(request.previousValues)) {
            if ((key === "pastorHistories" || key === "pastorHistoryRemovals") && value === null) continue;
            const actual =
              key === "pastorUpdates" || key === "pastorRemovals"
                ? await tx
                    .select()
                    .from(pastoralAssignments)
                    .where(eq(pastoralAssignments.churchId, request.targetId))
                    .orderBy(asc(pastoralAssignments.id))
                    .for("update")
                : key === "pastorHistories" || key === "pastorHistoryRemovals"
                  ? await tx
                      .select()
                      .from(pastorHistories)
                      .where(eq(pastorHistories.pastorId, request.targetId))
                      .orderBy(asc(pastorHistories.id))
                      .for("update")
                  : (current[key] ?? null);
            if (
              JSON.stringify(canonicalValue(actual)) !==
              JSON.stringify(canonicalValue(value))
            )
              fail(
                "Thông tin gốc đã thay đổi. Vui lòng từ chối yêu cầu và gửi lại với dữ liệu mới.",
              );
          }
          if (request.targetType === "church") {
            const {
              pastorUpdates,
              pastorRemovals,
              ministryContact: _ministryContact,
              ...changes
            } = churchChanges.parse(parsed.data);
            void _ministryContact;
            if (Object.keys(changes).length)
              await tx
                .update(churches)
                .set(changes)
                .where(eq(churches.id, request.targetId));
            for (const removal of pastorRemovals ?? []) {
              const condition = and(
                eq(pastoralAssignments.churchId, request.targetId),
                eq(pastoralAssignments.pastorId, removal.pastorId),
                eq(pastoralAssignments.role, removal.role),
              );
              const assignments = await tx
                .select()
                .from(pastoralAssignments)
                .where(condition)
                .for("update");
              if (assignments.length !== 1)
                fail(
                  `Nhiệm sở của ${removal.pastorName} đã thay đổi. Vui lòng gửi lại.`,
                );
              await tx
                .delete(pastoralAssignments)
                .where(eq(pastoralAssignments.id, assignments[0].id));
            }
            for (const update of pastorUpdates ?? []) {
              if (!update.pastorId)
                fail("Yêu cầu thiếu mã giáo phẩm. Vui lòng gửi lại.");
              const [pastor] = await tx
                .select()
                .from(pastors)
                .where(eq(pastors.id, update.pastorId))
                .for("update");
              if (
                !pastor ||
                pastor.fullName.toLowerCase().trim() !==
                  update.pastorName.toLowerCase().trim()
              )
                fail("Hồ sơ giáo phẩm đã thay đổi. Vui lòng gửi lại.");
              const condition = and(
                eq(pastoralAssignments.churchId, request.targetId),
                eq(pastoralAssignments.pastorId, pastor.id),
              );
              const assignments = await tx
                .select()
                .from(pastoralAssignments)
                .where(condition)
                .for("update");
              if (!assignments.length) {
                await tx.insert(pastoralAssignments).values({
                  churchId: request.targetId,
                  pastorId: pastor.id,
                  role: update.role,
                  assignmentType: "church",
                  isPrimary: update.role === "Quản nhiệm",
                });
              } else {
                if (assignments.length !== 1)
                  fail(
                    `Không xác định được nhiệm sở duy nhất của ${update.pastorName}.`,
                  );
                await tx
                  .update(pastoralAssignments)
                  .set({
                    role: update.role,
                    isPrimary: update.role === "Quản nhiệm",
                  })
                  .where(condition);
              }
            }
          } else {
            const { pastorHistories: histories, pastorHistoryRemovals: removals, ...changes } =
              pastorChanges.parse(parsed.data);
            const merged = { ...current, ...changes };
            const searchText = normalizeSearchQuery(
              [
                merged.fullName,
                merged.title,
                merged.phone,
                merged.email,
                merged.chucVu,
              ]
                .filter(Boolean)
                .join(" "),
            );
            if (Object.keys(changes).length)
              await tx
                .update(pastors)
                .set({ ...changes, searchText })
                .where(eq(pastors.id, request.targetId));
            if (histories?.length) {
              const existing = await tx
                .select()
                .from(pastorHistories)
                .where(eq(pastorHistories.pastorId, request.targetId));
              const nextOrder =
                Math.max(-1, ...existing.map((item) => item.sortOrder)) + 1;
              const linkedChurches = await tx
                .select({
                  id: churches.id,
                  name: churches.name,
                  form: churches.form,
                })
                .from(pastoralAssignments)
                .innerJoin(
                  churches,
                  eq(pastoralAssignments.churchId, churches.id),
                )
                .where(eq(pastoralAssignments.pastorId, request.targetId));
              for (const [index, history] of histories.entries()) {
                const previous = existing.find(
                  (item) => item.id === history.historyId,
                );
                const explicitType = history.churchOrOrgName.match(
                  /^(hội thánh|chi hội|điểm nhóm|hội nhánh)\s+/i,
                )?.[1];
                const bareName = history.churchOrOrgName
                  .replace(
                    /^(hội thánh|chi hội|điểm nhóm|hội nhánh|church)\s+/i,
                    "",
                  )
                  .trim()
                  .toLowerCase();
                const matches = linkedChurches.filter(
                  (church) => church.name.trim().toLowerCase() === bareName,
                );
                const locationType =
                  previous?.workplace === history.churchOrOrgName
                    ? previous.locationType
                    : (explicitType ??
                      (new Set(matches.map((church) => church.id)).size === 1
                        ? matches[0].form
                        : null));
                const fields = {
                  title:
                    history.role ?? previous?.title ?? String(merged.title),
                  workplace: history.churchOrOrgName,
                  startYear: history.startYear,
                  endYear: history.endYear,
                  locationType,
                };
                if (history.historyId !== undefined) {
                  if (!existing.some((item) => item.id === history.historyId))
                    fail(
                      "Giai đoạn hầu việc Chúa đã bị xóa. Vui lòng gửi lại.",
                    );
                  await tx
                    .update(pastorHistories)
                    .set(fields)
                    .where(
                      and(
                        eq(pastorHistories.id, history.historyId),
                        eq(pastorHistories.pastorId, request.targetId),
                      ),
                    );
                } else {
                  await tx.insert(pastorHistories).values({
                    ...fields,
                    pastorId: request.targetId,
                    sortOrder: nextOrder + index,
                  });
                }
              }
            }
            for (const historyId of removals ?? []) {
              await tx
                .delete(pastorHistories)
                .where(
                  and(
                    eq(pastorHistories.id, historyId),
                    eq(pastorHistories.pastorId, request.targetId),
                  ),
                );
            }
          }
        }
        const user = c.get("user" as never) as { id: number };
        const [reviewed] = await tx
          .update(editRequests)
          .set({
            status: decision,
            reviewedAt: new Date(),
            reviewedBy: user.id,
          })
          .where(eq(editRequests.id, id))
          .returning();
        return reviewed;
      });
      if (decision === "approved") clearPastorDetailCache();
      return c.json({ request: result });
    },
  );
