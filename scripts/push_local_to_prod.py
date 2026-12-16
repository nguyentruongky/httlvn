import argparse
import json
import subprocess
import sys

# Paste your production PostgreSQL connection URL directly below:
# Example: PROD_DATABASE_URL = "postgresql://user:password@host:5432/dbname?sslmode=require"
PROD_DATABASE_URL = ""

LOCAL_DATABASE_URL = "postgresql://kynguyen@localhost:5432/app_local_db"

# In-scope tables (excluding unused tables) in dependency and reset order:
TARGET_TABLES = [
    "regions",
    "organizations",
    "churches",
    "church_branches",
    "pastors",
    "pastoral_assignments",
    "pastor_histories",
]


def query_json_rows(local_url: str, sql_query: str) -> list[dict]:
    wrapped = f"SELECT COALESCE(json_agg(t), '[]'::json) FROM ({sql_query}) t;"
    res = subprocess.run(
        ["psql", local_url, "-t", "-A", "-v", "ON_ERROR_STOP=1", "-c", wrapped],
        check=True,
        capture_output=True,
        text=True,
    )
    raw = res.stdout.strip()
    return json.loads(raw) if raw else []


def sql_val(v) -> str:
    if v is None:
        return "NULL"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, (int, float)):
        return str(v)
    return "'" + str(v).replace("'", "''") + "'"


def build_prod_sql(local_url: str) -> str:
    regions = query_json_rows(
        local_url,
        "SELECT id, code, name, area_description, coordinator_name, created_at FROM regions ORDER BY id",
    )
    organizations = query_json_rows(
        local_url,
        "SELECT id, name, created_at FROM organizations ORDER BY id",
    )
    churches = query_json_rows(
        local_url,
        """
        SELECT id, form, legal_type, autonomy, name, region_id, founded_year,
               new_address, new_ward, province, member_count, regular_attendance_count,
               note, created_at
        FROM churches
        ORDER BY id
        """,
    )
    church_branches = query_json_rows(
        local_url,
        """
        SELECT id, parent_church_id, child_church_id, branch_name, created_at
        FROM church_branches
        ORDER BY id
        """,
    )
    pastors = query_json_rows(
        local_url,
        """
        SELECT id, full_name, title, phone, email, status, chuc_vu, nam_sinh,
               ten_nhiem_so, dia_chi, region_id, search_text, created_at
        FROM pastors
        ORDER BY id
        """,
    )
    assignments = query_json_rows(
        local_url,
        """
        SELECT id, church_id, organization_id, pastor_id, role, is_primary,
               assignment_type, work_name, raw_assignment_text, assigned_at
        FROM pastoral_assignments
        ORDER BY id
        """,
    )
    histories = query_json_rows(
        local_url,
        """
        SELECT id, pastor_id, title, workplace, location_type, start_year,
               end_year, sort_order, created_at
        FROM pastor_histories
        ORDER BY id
        """,
    )

    lines: list[str] = [
        "BEGIN;",
        "",
        "-- Truncate only in-scope tables (unused tables are excluded)",
        "TRUNCATE TABLE",
        "  pastoral_assignments,",
        "  pastor_histories,",
        "  church_branches,",
        "  churches,",
        "  pastors,",
        "  organizations,",
        "  regions",
        "RESTART IDENTITY CASCADE;",
        "",
    ]

    for r in regions:
        lines.append(
            "INSERT INTO regions (id, code, name, area_description, coordinator_name, created_at) VALUES ("
            f"{sql_val(r['id'])}, {sql_val(r['code'])}, {sql_val(r['name'])}, "
            f"{sql_val(r['area_description'])}, {sql_val(r['coordinator_name'])}, {sql_val(r['created_at'])});"
        )
    lines.append("")

    for o in organizations:
        lines.append(
            "INSERT INTO organizations (id, name, created_at) VALUES ("
            f"{sql_val(o['id'])}, {sql_val(o['name'])}, {sql_val(o['created_at'])});"
        )
    lines.append("")

    for c in churches:
        lines.append(
            "INSERT INTO churches (id, form, legal_type, autonomy, name, region_id, founded_year, "
            "new_address, new_ward, province, member_count, regular_attendance_count, note, created_at) VALUES ("
            f"{sql_val(c['id'])}, {sql_val(c['form'])}, {sql_val(c['legal_type'])}, {sql_val(c['autonomy'])}, "
            f"{sql_val(c['name'])}, {sql_val(c['region_id'])}, {sql_val(c['founded_year'])}, "
            f"{sql_val(c['new_address'])}, {sql_val(c['new_ward'])}, {sql_val(c['province'])}, "
            f"{sql_val(c['member_count'])}, {sql_val(c['regular_attendance_count'])}, "
            f"{sql_val(c['note'])}, {sql_val(c['created_at'])});"
        )
    lines.append("")

    for b in church_branches:
        lines.append(
            "INSERT INTO church_branches (id, parent_church_id, child_church_id, branch_name, created_at) VALUES ("
            f"{sql_val(b['id'])}, {sql_val(b['parent_church_id'])}, {sql_val(b['child_church_id'])}, "
            f"{sql_val(b['branch_name'])}, {sql_val(b['created_at'])});"
        )
    lines.append("")

    for p in pastors:
        lines.append(
            "INSERT INTO pastors (id, full_name, title, phone, email, status, chuc_vu, nam_sinh, "
            "ten_nhiem_so, dia_chi, region_id, search_text, created_at) VALUES ("
            f"{sql_val(p['id'])}, {sql_val(p['full_name'])}, {sql_val(p['title'])}, {sql_val(p['phone'])}, "
            f"{sql_val(p['email'])}, {sql_val(p['status'])}, {sql_val(p['chuc_vu'])}, {sql_val(p['nam_sinh'])}, "
            f"{sql_val(p['ten_nhiem_so'])}, {sql_val(p['dia_chi'])}, {sql_val(p['region_id'])}, "
            f"{sql_val(p['search_text'])}, {sql_val(p['created_at'])});"
        )
    lines.append("")

    for a in assignments:
        lines.append(
            "INSERT INTO pastoral_assignments (id, church_id, organization_id, pastor_id, role, is_primary, "
            "assignment_type, work_name, raw_assignment_text, assigned_at) VALUES ("
            f"{sql_val(a['id'])}, {sql_val(a['church_id'])}, {sql_val(a['organization_id'])}, "
            f"{sql_val(a['pastor_id'])}, {sql_val(a['role'])}, {sql_val(a['is_primary'])}, "
            f"{sql_val(a['assignment_type'])}, {sql_val(a['work_name'])}, "
            f"{sql_val(a['raw_assignment_text'])}, {sql_val(a['assigned_at'])});"
        )
    lines.append("")

    for h in histories:
        lines.append(
            "INSERT INTO pastor_histories (id, pastor_id, title, workplace, location_type, "
            "start_year, end_year, sort_order, created_at) VALUES ("
            f"{sql_val(h['id'])}, {sql_val(h['pastor_id'])}, {sql_val(h['title'])}, "
            f"{sql_val(h['workplace'])}, {sql_val(h['location_type'])}, {sql_val(h['start_year'])}, "
            f"{sql_val(h['end_year'])}, {sql_val(h['sort_order'])}, {sql_val(h['created_at'])});"
        )
    lines.append("")

    for tbl in TARGET_TABLES:
        lines.append(
            f"SELECT setval(pg_get_serial_sequence('{tbl}', 'id'), COALESCE((SELECT max(id) FROM {tbl}), 1), true);"
        )

    lines.extend([
        "",
        "DO $$",
        "BEGIN",
        "  IF EXISTS (SELECT 1 FROM pg_matviews WHERE matviewname = 'mv_church_pastor_directory') THEN",
        "    REFRESH MATERIALIZED VIEW mv_church_pastor_directory;",
        "  END IF;",
        "END $$;",
        "",
        "COMMIT;",
    ])
    return "\n".join(lines)


def get_prod_url() -> str:
    url = PROD_DATABASE_URL.strip()
    if not url:
        print(
            "Error: Please set PROD_DATABASE_URL inside push_local_to_prod.py before running with --apply.",
            file=sys.stderr,
        )
        sys.exit(1)
    return url


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Pull in-scope church & pastor data from local DB and push to production DB."
    )
    parser.add_argument("--local-url", default=LOCAL_DATABASE_URL, help="Local PostgreSQL URL")
    parser.add_argument("--out", default="push_local_to_prod.sql", help="Generated SQL output file")
    parser.add_argument("--apply", action="store_true", help="Push generated SQL to PROD_DATABASE_URL")
    parser.add_argument("--yes", action="store_true", help="Skip confirmation prompt")
    args = parser.parse_args()

    sql_text = build_prod_sql(args.local_url)
    with open(args.out, "w", encoding="utf-8") as f:
        f.write(sql_text)
    print(f"Exported SQL from local DB ({args.local_url}) to {args.out}.")

    if args.apply:
        prod_url = get_prod_url()
        if not args.yes:
            print("WARNING: This will overwrite in-scope tables on production:")
            print(f"  {prod_url}")
            confirm = input("Type 'yes' to proceed: ").strip().lower()
            if confirm not in {"yes", "y"}:
                print("Aborted.")
                sys.exit(1)
        subprocess.run(["psql", prod_url, "-v", "ON_ERROR_STOP=1", "-f", args.out], check=True)
        print("Pushed local database data to production successfully.")


if __name__ == "__main__":
    main()