#!/usr/bin/env python3
"""Fix punctuation/bracket spacing in existing public.bible_lessons rows via psql (no 3rd-party deps).

Requires: psql installed and available on PATH.
"""

from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from typing import Any
import unicodedata

# Provide your PostgreSQL connection string here (or override via --database-url / DATABASE_URL).
DATABASE_URL = "postgresql://postgres.cgljxeyocgaiwuiecubv:xtTeiYypFrQnX9n4@aws-1-ap-southeast-1.pooler.supabase.com:5432/postgres"

BATCH_SIZE = 500
DEFAULT_LESSON_TYPE = "kinh-thanh-hang-ngay"
BACKUP_FILE = Path("bible_lessons_before_format_fix.json")

READING_PLAN_RE = re.compile(
    r"(?:^|\n|\s*)Đọc\s+Kinh\s+Thánh\s+trong\s+ba\s+năm\s*:.*?(?=\n|$)",
    re.IGNORECASE,
)

# Formatting patterns for punctuation and bracket spacing
SPACE_BEFORE_PUNCT_RE = re.compile(r"\s+([)\]}.,;:!?…])")
SPACE_AFTER_OPEN_BRACKET_RE = re.compile(r"([(\[{])\s+")
SPACE_BEFORE_CLOSING_QUOTE_RE = re.compile(r"\s+([”’])")
SPACE_AFTER_OPENING_QUOTE_RE = re.compile(r"([“‘])\s+")


def format_text(text: str) -> str:
    """Fix stray spaces before punctuation/closing brackets and after opening brackets/quotes."""
    if not text:
        return ""
    cleaned = re.sub(r"[ \t]+", " ", text)
    cleaned = SPACE_BEFORE_PUNCT_RE.sub(r"\1", cleaned)
    cleaned = SPACE_AFTER_OPEN_BRACKET_RE.sub(r"\1", cleaned)
    cleaned = SPACE_BEFORE_CLOSING_QUOTE_RE.sub(r"\1", cleaned)
    cleaned = SPACE_AFTER_OPENING_QUOTE_RE.sub(r"\1", cleaned)
    return cleaned.strip()


def format_multiline_text(text: str) -> str:
    """Apply format_text per line while preserving paragraph/line breaks."""
    if not text:
        return ""
    lines = text.splitlines()
    formatted_lines = [format_text(line) for line in lines]
    return "\n".join(formatted_lines).strip()


def build_search_text(content: str) -> str:
    if not content:
        return ""
    cleaned = READING_PLAN_RE.sub(" ", content)
    text = cleaned.lower().replace("đ", "d")
    text = unicodedata.normalize("NFD", text)
    text = "".join(ch for ch in text if unicodedata.category(ch) != "Mn")
    text = re.sub(r"[^a-z0-9\s:]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def normalize(value: str) -> str:
    decomposed = unicodedata.normalize("NFD", value)
    return (
        "".join(char for char in decomposed if unicodedata.category(char) != "Mn")
        .replace("đ", "d")
        .replace("Đ", "d")
        .lower()
    )


def resolve_database_url(cli_url: str | None) -> str:
    return (
        (cli_url or "").strip()
        or DATABASE_URL.strip()
        or (os.environ.get("DATABASE_URL") or "").strip()
    )


def run_psql_query_json(psql_path: str, connection_string: str, select_sql: str) -> list[dict[str, Any]]:
    wrapped_sql = f"""
\\set ON_ERROR_STOP on
SELECT COALESCE(json_agg(t), '[]'::json)
FROM ({select_sql}) AS t;
"""
    completed = subprocess.run(
        [psql_path, connection_string, "-v", "ON_ERROR_STOP=1", "-t", "-A"],
        input=wrapped_sql,
        text=True,
        encoding="utf-8",
        capture_output=True,
        check=False,
    )
    if completed.returncode != 0:
        stderr = completed.stderr.strip() or "psql query exited with non-zero status"
        raise RuntimeError(stderr)

    raw_output = completed.stdout.strip()
    if not raw_output:
        return []
    parsed = json.loads(raw_output)
    if not isinstance(parsed, list):
        raise RuntimeError("Unexpected JSON payload returned from PostgreSQL")
    return parsed


def to_pg_text_array(values: list[str]) -> str:
    if not values:
        return "{}"
    escaped_items: list[str] = []
    for item in values:
        escaped = item.replace("\\", "\\\\").replace('"', '\\"')
        escaped_items.append(f'"{escaped}"')
    return "{" + ",".join(escaped_items) + "}"


def to_copy_field(value: Any) -> str:
    if value is None:
        return r"\N"
    if isinstance(value, bool):
        text = "true" if value else "false"
    elif isinstance(value, (dict, list)):
        text = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    else:
        text = str(value)

    return (
        text.replace("\\", "\\\\")
        .replace("\t", "\\t")
        .replace("\n", "\\n")
        .replace("\r", "\\r")
    )


def fix_record(record: dict[str, Any]) -> tuple[dict[str, Any], bool]:
    """Return (updated_record, changed_flag)."""
    updated = dict(record)
    changed = False

    for field in ("title", "bible_reference", "memorized_verse", "questions"):
        val = updated.get(field)
        if isinstance(val, str):
            new_val = format_text(val)
            if new_val != val:
                updated[field] = new_val
                changed = True

    content_val = updated.get("content")
    if isinstance(content_val, str):
        new_content = format_multiline_text(content_val)
        if new_content != content_val:
            updated["content"] = new_content
            changed = True

    tags_val = updated.get("tags")
    if isinstance(tags_val, list):
        new_tags = [format_text(t) if isinstance(t, str) else t for t in tags_val]
        if new_tags != tags_val:
            updated["tags"] = new_tags
            changed = True

    if changed:
        final_content = updated.get("content") if isinstance(updated.get("content"), str) else ""
        updated["search_text"] = build_search_text(final_content)

    return updated, changed


def make_row(record: dict[str, Any], default_lesson_type: str = DEFAULT_LESSON_TYPE) -> tuple[Any, ...]:
    lesson_id = str(record["id"]).strip()
    title = str(record["title"]).strip()
    content = str(record["content"]).strip()

    source_url = record.get("source_url")
    if source_url is not None:
        source_url = str(source_url)

    raw_tags = record.get("tags")
    tags = [str(t) for t in raw_tags] if isinstance(raw_tags, list) else []

    questions = record.get("questions")
    if questions is not None:
        questions = str(questions)

    raw_search = record.get("search_text")
    if isinstance(raw_search, str) and raw_search.strip():
        search_text = normalize(raw_search)
    else:
        search_text = build_search_text(content)

    raw_lesson_type = record.get("lesson_type")
    lesson_type = str(raw_lesson_type).strip() if isinstance(raw_lesson_type, str) and raw_lesson_type.strip() else default_lesson_type

    bible_ref = record.get("bible_reference")
    if bible_ref is not None:
        bible_ref = str(bible_ref)

    mem_verse = record.get("memorized_verse")
    if mem_verse is not None:
        mem_verse = str(mem_verse)

    return (
        lesson_id,
        title,
        content,
        source_url,
        to_pg_text_array(tags),
        questions,
        search_text,
        lesson_type,
        bible_ref,
        mem_verse,
    )


def build_copy_payload(rows: list[tuple[Any, ...]]) -> str:
    lines = ["\t".join(to_copy_field(col) for col in row) for row in rows]
    return "\n".join(lines) + ("\n" if lines else "")


def run_psql_batch(
    psql_path: str,
    connection_string: str,
    batch_rows: list[tuple[Any, ...]],
) -> None:
    copy_data = build_copy_payload(batch_rows)

    sql_script = f"""
\\set ON_ERROR_STOP on
BEGIN;

CREATE TEMP TABLE _stg_bible_lessons (
  LIKE bible_lessons INCLUDING DEFAULTS
) ON COMMIT DROP;

COPY _stg_bible_lessons (
  id, title, content, source_url, tags, questions, search_text,
  lesson_type, bible_reference, memorized_verse
) FROM STDIN WITH (FORMAT text);
{copy_data}\\.

INSERT INTO bible_lessons (
  id, title, content, source_url, tags, questions, search_text,
  lesson_type, bible_reference, memorized_verse
)
SELECT
  id, title, content, source_url, tags, questions, search_text,
  lesson_type, bible_reference, memorized_verse
FROM _stg_bible_lessons
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  content = EXCLUDED.content,
  source_url = EXCLUDED.source_url,
  tags = EXCLUDED.tags,
  questions = EXCLUDED.questions,
  search_text = EXCLUDED.search_text,
  lesson_type = EXCLUDED.lesson_type,
  bible_reference = EXCLUDED.bible_reference,
  memorized_verse = EXCLUDED.memorized_verse;

COMMIT;
"""

    completed = subprocess.run(
        [psql_path, connection_string, "-v", "ON_ERROR_STOP=1", "-q"],
        input=sql_script,
        text=True,
        encoding="utf-8",
        capture_output=True,
        check=False,
    )
    if completed.returncode != 0:
        stderr = completed.stderr.strip() or "psql exited with non-zero status"
        raise RuntimeError(stderr)


def preview_changes(originals: list[dict[str, Any]], updates: list[dict[str, Any]], limit: int = 10) -> None:
    orig_by_id = {str(r["id"]): r for r in originals}
    print(f"Found {len(updates)} row(s) needing formatting fixes.")
    for item in updates[:limit]:
        rec_id = str(item["id"])
        before = orig_by_id[rec_id]
        print("-" * 72)
        print(f"id: {rec_id}")
        for field in ("title", "bible_reference", "memorized_verse", "questions", "content"):
            b_val = before.get(field) or ""
            a_val = item.get(field) or ""
            if b_val != a_val:
                b_snippet = b_val[:160].replace("\n", " ")
                a_snippet = a_val[:160].replace("\n", " ")
                print(f"  [{field}]")
                print(f"    BEFORE: {b_snippet}{'...' if len(b_val) > 160 else ''}")
                print(f"    AFTER : {a_snippet}{'...' if len(a_val) > 160 else ''}")
    if len(updates) > limit:
        print(f"... and {len(updates) - limit} more row(s).")


def prompt_approval(count: int) -> bool:
    if count <= 0:
        return False
    if not sys.stdin.isatty():
        print("Non-interactive terminal: pass --yes to apply updates without interactive prompt.", file=sys.stderr)
        return False
    answer = input(f"Apply punctuation/bracket fixes to {count} lesson(s) in public.bible_lessons? [y/N]: ").strip().lower()
    return answer in {"y", "yes"}


def main() -> int:
    parser = argparse.ArgumentParser(description="Fix punctuation/bracket spacing in public.bible_lessons")
    parser.add_argument("--batch-size", type=int, default=BATCH_SIZE)
    parser.add_argument("--lesson-type", default=None, help="Optional filter by lesson_type")
    parser.add_argument("--database-url", default=None, help="PostgreSQL connection string")
    parser.add_argument("--backup-file", type=Path, default=BACKUP_FILE, help="Save original rows before update")
    parser.add_argument("--dry-run", action="store_true", help="Preview changes without updating PostgreSQL")
    parser.add_argument("--yes", action="store_true", help="Update without interactive y/N prompt")
    args = parser.parse_args()

    if args.batch_size < 1:
        parser.error("--batch-size must be at least 1")

    connection_string = resolve_database_url(args.database_url)
    if not connection_string or "your_database" in connection_string:
        print("Set DATABASE_URL in the script (or pass --database-url) before running.", file=sys.stderr)
        return 2

    psql_path = shutil.which("psql")
    if not psql_path:
        print("psql not found on PATH; install PostgreSQL client tools", file=sys.stderr)
        return 2

    where_clause = ""
    if args.lesson_type and args.lesson_type.strip():
        safe_type = args.lesson_type.strip().replace("'", "''")
        where_clause = f"WHERE lesson_type = '{safe_type}'"

    select_sql = f"""
        SELECT
          id, title, content, source_url, tags, questions, search_text,
          lesson_type, bible_reference, memorized_verse
        FROM public.bible_lessons
        {where_clause}
        ORDER BY id
    """

    try:
        rows_data = run_psql_query_json(psql_path, connection_string, select_sql)
    except RuntimeError as error:
        print(f"Database read error: {error}", file=sys.stderr)
        return 1

    if not rows_data:
        print("No rows found in public.bible_lessons.")
        return 0

    changed_records: list[dict[str, Any]] = []
    for rec in rows_data:
        fixed, changed = fix_record(rec)
        if changed:
            changed_records.append(fixed)

    preview_changes(rows_data, changed_records)

    if not changed_records:
        print("Nothing to update; all rows already match formatting rules.")
        return 0

    if args.dry_run:
        print("Dry-run mode enabled; no changes written to database.")
        return 0

    if not args.yes and not prompt_approval(len(changed_records)):
        print("Update cancelled by user.")
        return 0

    args.backup_file.write_text(
        json.dumps(rows_data, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"Saved snapshot of {len(rows_data)} existing row(s) to {args.backup_file}")

    rows_to_upsert = [make_row(rec) for rec in changed_records]

    try:
        for start in range(0, len(rows_to_upsert), args.batch_size):
            batch = rows_to_upsert[start : start + args.batch_size]
            run_psql_batch(psql_path, connection_string, batch)
            print(f"Updated {min(start + args.batch_size, len(rows_to_upsert))}/{len(rows_to_upsert)}")
    except RuntimeError as error:
        print(f"Database update error: {error}", file=sys.stderr)
        return 1

    print(f"Done. Updated {len(rows_to_upsert)} row(s) in public.bible_lessons.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())