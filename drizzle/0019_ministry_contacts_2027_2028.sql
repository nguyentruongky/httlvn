CREATE TABLE IF NOT EXISTS "ministry_contacts" (
	"id" serial PRIMARY KEY NOT NULL,
	"period" text NOT NULL,
	"department" text NOT NULL,
	"name" text NOT NULL,
	"note" text,
	"pastor_id" integer REFERENCES "pastors"("id") ON DELETE SET NULL,
	"church_id" integer REFERENCES "churches"("id") ON DELETE SET NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "ministry_contacts_period_name_idx" ON "ministry_contacts" USING btree ("period", "name");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ministry_contacts_period_department_idx" ON "ministry_contacts" USING btree ("period", "department");
--> statement-breakpoint
WITH official(name, department, sort_order) AS (
  VALUES
    ('Mục sư Trần Huỳnh Quốc Việt', 'Công tác xã hội', 0),
    ('Mục sư Nguyễn Văn To', 'Truyền giáo', 1),
    ('Mục sư Nguyễn Văn Thiện', 'Cơ Đốc giáo dục', 2),
    ('Mục sư Nguyễn Hoàng Phú', 'Thanh Thiếu nhi', 3),
    ('Mục sư Trà Phục', 'Công tác Phụ nữ', 4),
    ('Mục sư Huỳnh Thành Tín', 'Mục vụ thể thao', 5)
), matched AS (
  SELECT
    official.name,
    official.department,
    official.sort_order,
    pastor.id AS pastor_id,
    assignment.church_id
  FROM official
  LEFT JOIN LATERAL (
    SELECT p.id
    FROM pastors p
    WHERE lower(regexp_replace(official.name, '^(Mục sư|Truyền đạo)\s+', '', 'i')) = lower(trim(p.full_name))
    ORDER BY p.id
    LIMIT 1
  ) pastor ON true
  LEFT JOIN LATERAL (
    SELECT pa.church_id
    FROM pastoral_assignments pa
    WHERE pa.pastor_id = pastor.id AND pa.church_id IS NOT NULL
    ORDER BY pa.is_primary DESC, pa.assigned_at DESC, pa.id DESC
    LIMIT 1
  ) assignment ON true
)
INSERT INTO ministry_contacts (period, department, name, pastor_id, church_id, sort_order)
SELECT '2027-2028', department, name, pastor_id, church_id, sort_order
FROM matched
ON CONFLICT (period, name) DO UPDATE SET
  department = EXCLUDED.department,
  pastor_id = EXCLUDED.pastor_id,
  church_id = EXCLUDED.church_id,
  sort_order = EXCLUDED.sort_order;
