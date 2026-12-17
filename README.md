# Hệ Thống Quản Lý Hội Thánh Khu Vực TP.HCM (Church Management System)

A multi-tier **Church Governance, Department & Congregation Management System** built with **Bun**, **Vite**, **React 19**, **Tailwind CSS v4**, **TanStack Router & Query**, **Hono RPC**, and **Drizzle ORM** connected directly via `DATABASE_URL` (Supabase PostgreSQL).

## Multi-Level Hierarchy & Database Architecture

1. **Governance Levels (`governance_levels`):**
   - **Cấp 1 — Tổng Liên Hội / Ban Đại Diện TP.HCM** (Regional Executive Council)
   - **Cấp 2 — Khu Vực (KV I – KV VI)** (6 Administrative Zones covering 172 congregations & 42,103+ members)
   - **Cấp 3 — Chi Hội (110)** (Mother Churches — `Tự lập` & `Tự dưỡng`)
   - **Cấp 4 — Hội Nhánh (11) & Điểm Nhóm (51)** (Branch Churches & Fellowship Points linked to parent `Chi Hội`)
2. **Clergy & Leadership (`pastors` & `pastoral_assignments`):**
   - Deduplicated directory of 136+ pastors (`Mục sư`, `Mục sư Nhiệm chức`, `Truyền đạo`) with role flags for **Quản nhiệm** (Senior Pastor), **Kiêm nhiệm** (Concurrent Pastor), and **Đặc trách** (Special Assignment).
3. **Congregations (`churches`):**
   - All **172 records** from the 2026 TP.HCM dataset with both legacy administrative addresses (`PHƯỜNG/XÃ Cũ`) and post-2026 merger addresses (`ĐỊA CHỈ MỚI Sau sáp nhập 2026`), legal status (`Chính thức` / `Nội bộ`), autonomy tier (`TỰ LẬP` / `TỰ DƯỠNG`), and member counts.
4. **Departments & Committees (`departments` & `church_departments`):**
   - Standard church ministries (**Ban Thanh Tráng**, **Ban Thanh Niên**, **Ban Thiếu Nhi / Trường Chúa Nhật**, **Ban Tráng Niên**, **Ban Phụ Nữ**, **Ban Truyền Giảng**, **Ban Âm Nhạc & Thờ Phượng**, **Ban Tài Chánh & Xây Dựng**) tracked across management levels and local congregations.

## Quick Start

### 1. Install Dependencies
```bash
bun install
```

### 2. Run Locally Right Away (Zero-Config Pre-Seeded Mode)
```bash
bun run dev
```
- **Frontend (Vite):** http://localhost:5173
- **Backend API (Hono RPC):** http://localhost:3001/api/health

### 3. Push Schema & Seed Supabase PostgreSQL (`DATABASE_URL`)
```bash
cp .env.example .env
# Add your Supabase DATABASE_URL (port 6543) and DIRECT_URL (port 5432)
bun run db:push
bun run db:seed
```
The idempotent seed script (`src/db/seed.ts`) parses `src/db/seed-data.json` (all 172 records from your CSV) and populates `regions`, `governance_levels`, `pastors`, `churches` (with parent-child `Chi Hội` hierarchy), `pastoral_assignments`, and `departments`.

The application uses Supabase's shared pooler in **session mode (port 5432)**.
For `*.pooler.supabase.com` URLs, the application normalizes the port to 5432:
Postgres.js query pipelining is incompatible with transaction mode and can
return mismatched rows or hang requests. Each application instance uses at most
one pooled connection and releases it after five idle seconds. Ensure the
Supabase session pool has capacity for the number of active application instances.
Direct database URLs retain their configured port.

### Daily Bible lesson import (Vercel Cron)

`vercel.json` schedules `/api/cron/pull-today-lesson` daily at `0 23 * * *`
(23:00 UTC, or 06:00 the following day in Asia/Ho_Chi_Minh). Vercel Hobby
may invoke the job anywhere between 06:00 and 06:59; Pro/Enterprise invoke
within the scheduled minute.

Set these **Production** environment variables in Vercel, then deploy:

- `CRON_SECRET`: a random bearer secret of at least 32 characters.
- `DATABASE_URL`: the application database containing `public.bible_lessons`.

The protected Python function reuses `scripts/pull-today-lesson.py` for crawling,
parsing, validation and Vietnam date selection. It automatically upserts into
`public.bible_lessons` in one transaction using Psycopg, without review, local
files or the `psql` executable. Existing IDs are updated on repeated runs.
The job uses the deployed application's `DATABASE_URL`. The app's separate `lessons` table is
not the crawler's destination. The expected `bible_lessons` schema must already
exist; this job does not create tables.

View execution results in Vercel function logs. A missing lesson returns 404;
a failed crawl or database write returns 500. Vercel Cron does not automatically
retry failed runs. Cron jobs activate only after a production deployment.

### Church and pastor edit requests

Visitors can select **Đề nghị chỉnh sửa** in church and pastor details. Requests
are stored in `edit_requests`; the published record changes only after an admin
approves it. Sign in through `/login`, then open **Duyệt chỉnh sửa** at
`/admin/edit-requests`. The review screen filters pending, approved and rejected requests with 20 requests
per page, original and proposed values, reviewer history, and approval or rejection actions. Conflicting changes must
be rejected and submitted again using current information.

Sender name, email and reason are optional; a request can contain only the changes
(such as removing a church pastor assignment). Approval applies scalar
fields, appends pastor ministry histories, and adds or updates church pastor
assignments in the same transaction as the review record. Existing assignment notes
and ministry histories are preserved. Pastor request forms prefill current workplaces
and ongoing history dates. Unchanged rows are omitted; edits to an existing history
update that history after approval, with conflict checks, instead of duplicating it. New history entries use the pastor’s title;
“Nay” means an ongoing assignment. Assignment requests require a unique
existing pastor name; ambiguous names are rejected. Concurrent or stale reviews
cannot partially update records. Rejected requests never change published data.
Church edit forms prefill current pastors and roles; unchanged rows are omitted
from the request. Role dropdowns offer Quản nhiệm, Kiêm nhiệm, Đặc trách and Phụ tá.
Existing pastor IDs identify prefilled records, including pastors with duplicate names.
Edit requests exclude church name, form, legal status, autonomy, addresses, ward, province,
notes, assignment action and appointment notes from both the form and API payload.

Before enabling this feature:

- Apply `drizzle/0008_edit_requests.sql` through your database migration process.
- Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER` and `SMTP_PASS`.
- Sender defaults to `SMTP_USER`; optionally set `SMTP_FROM` or `EDIT_REQUEST_EMAIL_FROM`.
- Notifications use SMTP directly. `EMAIL_DELIVERY_MODE=file` does not divert them to files.
- Optionally set `APP_URL` for approval links (otherwise the request origin is used), and configure `ADMIN_JWT_SECRET`.

SMTP acceptance determines `notificationSent`; this does not confirm inbox delivery.
Notification emails go to `nguyentruongky33@gmail.com`. Email failures do not
remove submitted requests. The confirmation reports the failure, and an admin
can use **Gửi lại thông báo** in the review screen after fixing configuration.
No email is sent by merely applying the migration or starting the app.
