#!/usr/bin/env python3
"""Crawl today's Bible lesson, review before seeding, and bulk upsert via psql (no 3rd-party deps).

Requires: psql installed and available on PATH.
"""

from __future__ import annotations

import argparse
from datetime import date, datetime
from html import unescape
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
from typing import Any
import unicodedata
from urllib.parse import urljoin
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

# Provide your PostgreSQL connection string here (or override via --database-url / DATABASE_URL).
DATABASE_URL = ""

LIST_URL = "https://httlvn.org/hoc-biet-chua-moi-ngay"
OUTPUT_FILE = Path("today_lesson.json")
MAX_SCAN_PAGES = 5
BATCH_SIZE = 500
DEFAULT_LESSON_TYPE = "kinh-thanh-hang-ngay"

# Set to None to use today's date in Asia/Ho_Chi_Minh, or "YYYY-MM-DD" to override.
TARGET_DATE_ISO: str | None = None

HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; LessonCrawler/1.0)",
}

LESSON_URL_PATTERN = re.compile(r"httlvn\.org/(.+?)-(\d{1,2})-(\d{1,2})-(\d{4})\.html(?:\?.*)?$")

BIBLE_BOOKS = [
    "Sáng Thế Ký",
    "Xuất Ê-díp-tô Ký",
    "Lê-vi Ký",
    "Dân Số Ký",
    "Phục Truyền Luật Lệ Ký",
    "Giô-suê",
    "Các Quan Xét",
    "Ru-tơ",
    "1 Sa-mu-ên",
    "2 Sa-mu-ên",
    "1 Các Vua",
    "2 Các Vua",
    "1 Sử Ký",
    "2 Sử Ký",
    "E-xơ-ra",
    "Nê-hê-mi",
    "Ê-xơ-tê",
    "Gióp",
    "Thi Thiên",
    "Châm Ngôn",
    "Truyền Đạo",
    "Nhã Ca",
    "Ê-sai",
    "Giê-rê-mi",
    "Ca Thương",
    "Ê-xê-chi-ên",
    "Đa-ni-ên",
    "Ô-sê",
    "Giô-ên",
    "A-mốt",
    "Áp-đia",
    "Giô-na",
    "Mi-chê",
    "Na-hum",
    "Ha-ba-cúc",
    "Sô-phô-ni",
    "A-ghê",
    "Xa-cha-ri",
    "Ma-la-chi",
    "Ma-thi-ơ",
    "Mác",
    "Lu-ca",
    "Giăng",
    "Công Vụ các Sứ Đồ",
    "Rô-ma",
    "1 Cô-rinh-tô",
    "2 Cô-rinh-tô",
    "Ga-la-ti",
    "Ê-phê-sô",
    "Phi-líp",
    "Cô-lô-se",
    "1 Tê-sa-lô-ni-ca",
    "2 Tê-sa-lô-ni-ca",
    "1 Ti-mô-thê",
    "2 Ti-mô-thê",
    "Tít",
    "Phi-lê-môn",
    "Hê-bơ-rơ",
    "Gia-cơ",
    "1 Phi-e-rơ",
    "2 Phi-e-rơ",
    "1 Giăng",
    "2 Giăng",
    "3 Giăng",
    "Giu-đe",
    "Khải Huyền",
]

NUMERAL_ALTERNATES = {
    "1": ["1", "I"],
    "2": ["2", "II"],
    "3": ["3", "III"],
}

FOOTER_START_PATTERNS = [
    re.compile(r"^Phòng Truyền Thông\b", re.IGNORECASE),
    re.compile(r"^Mọi ý kiến đóng góp\b", re.IGNORECASE),
    re.compile(r"^Kênh Youtube\b", re.IGNORECASE),
]

QUESTION_PREFIX_RE = re.compile(r"^Câu hỏi suy ngẫm\s*:\s*", re.IGNORECASE)
TRAILING_DATE_RE = re.compile(r"(?:\s*[-–—|/]\s*|\s+)(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})\s*$")
DATE_ANY_RE = re.compile(r"(?<!\d)(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(?!\d)")
READING_PLAN_RE = re.compile(
    r"(?:^|\n|\s*)Đọc\s+Kinh\s+Thánh\s+trong\s+ba\s+năm\s*:.*?(?=\n|$)",
    re.IGNORECASE,
)

# Join adjacent split inline tags (e.g., </em>\n<em>) that split words across tags
SPLIT_INLINE_TAGS_RE = re.compile(r"</(em|i|b|strong|span)>\s*<\1\b[^>]*>", re.IGNORECASE)

# Formatting patterns for punctuation and bracket spacing
SPACE_BEFORE_PUNCT_RE = re.compile(r"\s+([)\]}.,;:!?…])")
SPACE_AFTER_OPEN_BRACKET_RE = re.compile(r"([(\[{])\s+")
SPACE_BEFORE_CLOSING_QUOTE_RE = re.compile(r"\s+([”’])")
SPACE_AFTER_OPENING_QUOTE_RE = re.compile(r"([“‘])\s+")

# Case normalization rules for recurring Vietnamese terms
CASE_RULES: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"(?<!\w)kinh[ \t\r\n]+thánh(?!\w)", re.IGNORECASE), "Kinh Thánh"),
    (re.compile(r"(?<!\w)hội[ \t\r\n]+thánh(?!\w)", re.IGNORECASE), "Hội Thánh"),
]


def normalize_term_casing(text: str) -> str:
    """Normalize casing for 'Kinh Thánh' and 'Hội Thánh'."""
    if not text:
        return ""
    result = text
    for pattern, replacement in CASE_RULES:
        result = pattern.sub(replacement, result)
    return result


def format_text(text: str) -> str:
    """Fix stray spaces before punctuation/closing brackets and after opening brackets/quotes."""
    if not text:
        return ""
    cleaned = re.sub(r"[ \t]+", " ", text)
    cleaned = SPACE_BEFORE_PUNCT_RE.sub(r"\1", cleaned)
    cleaned = SPACE_AFTER_OPEN_BRACKET_RE.sub(r"\1", cleaned)
    cleaned = SPACE_BEFORE_CLOSING_QUOTE_RE.sub(r"\1", cleaned)
    cleaned = SPACE_AFTER_OPENING_QUOTE_RE.sub(r"\1", cleaned)
    cleaned = normalize_term_casing(cleaned)
    return cleaned.strip()


def get_target_date(override_iso: str | None = None) -> date:
    raw = override_iso or TARGET_DATE_ISO
    if raw:
        return date.fromisoformat(raw.strip())
    return datetime.now(ZoneInfo("Asia/Ho_Chi_Minh")).date()


def _to_yyyymmdd(dd: str, mm: str, yyyy: str) -> str:
    year = yyyy if len(yyyy) == 4 else f"20{yyyy}"
    return f"{year}{mm.zfill(2)}{dd.zfill(2)}"


def _clean_space(text: str) -> str:
    return format_text(re.sub(r"\s+", " ", text).strip())


def fetch_html(url: str, timeout: int = 20) -> str:
    req = Request(url, headers=HEADERS)
    with urlopen(req, timeout=timeout) as resp:
        charset = resp.headers.get_content_charset() or "utf-8"
        raw = resp.read()
        try:
            return raw.decode(charset, errors="replace")
        except LookupError:
            return raw.decode("utf-8", errors="replace")


class LinkExtractor(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.links: list[tuple[str, str]] = []
        self._in_a = False
        self._href = ""
        self._parts: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag.lower() == "a":
            href = ""
            for k, v in attrs:
                if k.lower() == "href" and v:
                    href = v.strip()
                    break
            if href:
                self._in_a = True
                self._href = href
                self._parts = []

    def handle_data(self, data: str) -> None:
        if self._in_a:
            self._parts.append(unescape(data))

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() == "a" and self._in_a:
            self.links.append((self._href, _clean_space("".join(self._parts))))
            self._in_a = False
            self._href = ""
            self._parts = []


class LessonParser(HTMLParser):
    UNWANTED_TAGS = {"script", "style", "nav"}
    UNWANTED_CLASSES = {"share", "related"}

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.in_heading: str | None = None
        self.headings: dict[str, list[str]] = {"h1": [], "h2": []}
        self.current_heading_parts: list[str] = []

        self.skip_depth = 0
        self.skip_stack: list[bool] = []

        self.in_p = False
        self.current_p_parts: list[str] = []
        self.paragraphs: list[str] = []
        self.fallback_parts: list[str] = []

    @staticmethod
    def _has_unwanted_class(attrs: list[tuple[str, str | None]]) -> bool:
        for k, v in attrs:
            if k.lower() == "class" and v:
                classes = set(v.lower().split())
                if classes & LessonParser.UNWANTED_CLASSES:
                    return True
        return False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        t = tag.lower()

        should_skip = (t in self.UNWANTED_TAGS) or self._has_unwanted_class(attrs)
        self.skip_stack.append(should_skip)
        if should_skip:
            self.skip_depth += 1
            return

        if self.skip_depth > 0:
            return

        if t in ("h1", "h2") and self.in_heading is None:
            self.in_heading = t
            self.current_heading_parts = []

        if t == "p":
            self.in_p = True
            self.current_p_parts = []

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()

        if self.skip_stack:
            was_skipped = self.skip_stack.pop()
            if was_skipped:
                self.skip_depth = max(0, self.skip_depth - 1)
                return

        if self.skip_depth > 0:
            return

        if self.in_heading == t:
            text = _clean_space("".join(self.current_heading_parts))
            if text:
                self.headings[t].append(text)
            self.in_heading = None
            self.current_heading_parts = []

        if t == "p" and self.in_p:
            text = _clean_space("".join(self.current_p_parts))
            if text:
                self.paragraphs.append(text)
            self.in_p = False
            self.current_p_parts = []
        elif t in ("br", "div", "li", "tr", "h1", "h2", "h3", "h4", "h5", "h6"):
            self.fallback_parts.append("\n")

    def handle_data(self, data: str) -> None:
        if self.skip_depth > 0:
            return
        text = unescape(data)
        if self.in_heading is not None:
            self.current_heading_parts.append(text)
        if self.in_p:
            self.current_p_parts.append(text)
        self.fallback_parts.append(text)

    def get_raw_title(self) -> str:
        for h in ("h1", "h2"):
            if self.headings[h]:
                return _clean_space(self.headings[h][0])
        return ""

    def get_title(self) -> str:
        return clean_title(self.get_raw_title())

    def get_raw_blocks(self) -> list[str]:
        if self.paragraphs:
            return self.paragraphs
        raw_fallback = "".join(self.fallback_parts)
        return [_clean_space(line) for line in raw_fallback.splitlines() if _clean_space(line)]


def clean_title(raw_title: str) -> str:
    cleaned = _clean_space(raw_title)
    cleaned = TRAILING_DATE_RE.sub("", cleaned).strip()
    return _clean_space(cleaned)


def _loose_pattern_for_book(canonical_book: str) -> re.Pattern[str]:
    parts = canonical_book.split(" ", 1)
    if len(parts) == 2 and parts[0] in NUMERAL_ALTERNATES:
        prefix_group = "(?:" + "|".join(re.escape(p) for p in NUMERAL_ALTERNATES[parts[0]]) + ")"
        body_tokens = [re.escape(tok) for tok in parts[1].split()]
        body_pattern = r"\s*".join(body_tokens)
        name_pattern = rf"{prefix_group}\s+{body_pattern}"
    else:
        tokens = [re.escape(tok) for tok in canonical_book.split()]
        name_pattern = r"\s*".join(tokens)

    return re.compile(
        rf"(?:^|(?<![A-Za-zÀ-Ỹà-ỹĐđ0-9_-]))({name_pattern})(?=$|\s+\d|\s*[;•|/–—,-])",
        re.IGNORECASE,
    )


def build_book_matchers(books: list[str]) -> list[tuple[str, re.Pattern[str]]]:
    matchers: list[tuple[str, re.Pattern[str]]] = []
    for canonical_book in sorted(books, key=len, reverse=True):
        matchers.append((canonical_book, _loose_pattern_for_book(canonical_book)))
    return matchers


BOOK_MATCHERS = build_book_matchers(BIBLE_BOOKS)


def normalize_bible_reference(ref_text: str) -> str:
    if not ref_text:
        return ""
    text = _clean_space(ref_text)
    for canonical_book, pattern in BOOK_MATCHERS:
        text = pattern.sub(lambda m, b=canonical_book: b, text)
    text = re.sub(r"\b(\d)\s+(\d)\b", r"\1\2", text)
    text = re.sub(r"\s*:\s*", ":", text)
    return _clean_space(text)


def extract_tags_from_first_line(reference_text: str) -> list[str]:
    if not reference_text:
        return []
    first_line = reference_text.splitlines()[0].strip()

    found: list[tuple[int, str]] = []
    seen_books: set[str] = set()

    for canonical_book, pattern in BOOK_MATCHERS:
        match = pattern.search(first_line)
        if match and canonical_book not in seen_books:
            seen_books.add(canonical_book)
            found.append((match.start(1), canonical_book))

    found.sort(key=lambda item: item[0])
    return [book for _, book in found]


def _is_footer_start(block: str) -> bool:
    return any(pat.search(block) for pat in FOOTER_START_PATTERNS)


def _is_bible_reference(block: str) -> bool:
    if len(block) > 120:
        return False
    if "“" in block or '"' in block or "”" in block:
        return False
    return bool(extract_tags_from_first_line(block)) and (
        ":" in block or "–" in block or "-" in block or re.search(r"\d", block)
    )


def _is_memorized_verse(block: str) -> bool:
    has_quote = ("“" in block and "”" in block) or (block.startswith("“") and ")" in block)
    has_verse_ref = bool(re.search(r"\([^)]*\d+:\d+[^)]*\)", block))
    return has_quote or (has_verse_ref and len(block) < 350)


def split_lesson_fields(blocks: list[str]) -> dict[str, str]:
    blocks = [_clean_space(b) for b in blocks if _clean_space(b)]
    if not blocks:
        return {
            "bible_reference": "",
            "memorized_verse": "",
            "content": "",
            "questions": "",
        }

    footer_idx = next((i for i, b in enumerate(blocks) if _is_footer_start(b)), len(blocks))
    body_blocks = blocks[:footer_idx]

    bible_reference = ""
    memorized_verse = ""
    idx = 0

    if idx < len(body_blocks) and _is_bible_reference(body_blocks[idx]):
        bible_reference = normalize_bible_reference(body_blocks[idx])
        idx += 1

    if idx < len(body_blocks) and _is_memorized_verse(body_blocks[idx]):
        memorized_verse = format_text(body_blocks[idx])
        idx += 1

    questions = ""
    content_parts: list[str] = []

    for b in body_blocks[idx:]:
        if QUESTION_PREFIX_RE.match(b) and not questions:
            questions = format_text(QUESTION_PREFIX_RE.sub("", b))
        else:
            content_parts.append(format_text(b))

    return {
        "bible_reference": bible_reference,
        "memorized_verse": memorized_verse,
        "content": "\n\n".join(content_parts),
        "questions": questions,
    }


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


def extract_url_date_yyyymmdd(url: str) -> str | None:
    match = LESSON_URL_PATTERN.search(url)
    if match:
        _, dd, mm, yyyy = match.groups()
        return _to_yyyymmdd(dd, mm, yyyy)
    return None


def extract_title_date_yyyymmdd(raw_title: str) -> str | None:
    match = TRAILING_DATE_RE.search(_clean_space(raw_title))
    if match:
        dd, mm, yyyy = match.groups()
        return _to_yyyymmdd(dd, mm, yyyy)
    return None


def build_lesson_id(url: str, date_key: str) -> str:
    match = LESSON_URL_PATTERN.search(url)
    if match:
        slug, _, _, _ = match.groups()
        return f"{date_key}-{slug}"
    return url.rstrip("/").split("/")[-1].replace(".html", "")


def matches_target_date(url: str, label: str, target_key: str) -> bool:
    if extract_url_date_yyyymmdd(url) == target_key:
        return True
    for m in DATE_ANY_RE.finditer(f"{url} {label}"):
        if _to_yyyymmdd(m.group(1), m.group(2), m.group(3)) == target_key:
            return True
    return False


def parse_lesson(url: str, target_key: str) -> dict[str, Any] | None:
    html = fetch_html(url, timeout=20)
    html = SPLIT_INLINE_TAGS_RE.sub(r"<\1>", html)
    parser = LessonParser()
    parser.feed(html)

    raw_title = parser.get_raw_title()
    title_date_key = extract_title_date_yyyymmdd(raw_title)
    url_date_key = extract_url_date_yyyymmdd(url)
    resolved_key = title_date_key or url_date_key

    if resolved_key != target_key:
        return None

    title = clean_title(raw_title)
    raw_blocks = parser.get_raw_blocks()
    split_fields = split_lesson_fields(raw_blocks)
    tag_source = split_fields["bible_reference"] or (raw_blocks[0] if raw_blocks else "")
    content = split_fields["content"]

    return {
        "id": build_lesson_id(url, resolved_key),
        "title": title,
        "bible_reference": split_fields["bible_reference"],
        "memorized_verse": split_fields["memorized_verse"],
        "content": content,
        "questions": split_fields["questions"],
        "source_url": url,
        "tags": extract_tags_from_first_line(tag_source),
        "searchText": build_search_text(content),
    }


def crawl_today_lesson(target_date: date, max_pages: int = MAX_SCAN_PAGES) -> list[dict[str, Any]]:
    target_key = target_date.strftime("%Y%m%d")
    results: list[dict[str, Any]] = []
    seen_urls: set[str] = set()

    for page in range(1, max_pages + 1):
        page_url = LIST_URL if page == 1 else f"{LIST_URL}/page/{page}"
        html = fetch_html(page_url, timeout=20)

        extractor = LinkExtractor()
        extractor.feed(html)

        for raw_href, label in extractor.links:
            full_url = urljoin(page_url, raw_href).split("#", 1)[0]
            if full_url in seen_urls or not LESSON_URL_PATTERN.search(full_url):
                continue
            seen_urls.add(full_url)

            if matches_target_date(full_url, label, target_key):
                lesson = parse_lesson(full_url, target_key)
                if lesson is not None:
                    results.append(lesson)
                    break

        if results:
            break

    return results


def print_review(lessons: list[dict[str, Any]], target_date: date) -> None:
    print("=" * 72)
    print(f"REVIEW FOR {target_date.strftime('%d/%m/%Y')} ({len(lessons)} lesson(s) found)")
    print("=" * 72)
    for idx, item in enumerate(lessons, 1):
        preview = item["content"][:300].replace("\n", " ")
        print(f"[{idx}] id:              {item['id']}")
        print(f"    title:           {item['title']}")
        print(f"    bible_reference: {item['bible_reference']}")
        print(f"    memorized_verse: {item['memorized_verse']}")
        print(f"    tags:            {item['tags']}")
        print(f"    questions:       {item['questions']}")
        print(f"    source_url:      {item['source_url']}")
        print(f"    content_preview: {preview}{'...' if len(item['content']) > 300 else ''}")
        print(f"    searchText_len:  {len(item['searchText'])} chars")
        print("-" * 72)


def prompt_approval(lessons: list[dict[str, Any]]) -> bool:
    if not lessons:
        return False
    if not sys.stdin.isatty():
        print("Non-interactive terminal: pass --yes to seed without interactive prompt.", file=sys.stderr)
        return False
    answer = input(f"Approve seeding {len(lessons)} lesson(s) into public.bible_lessons? [y/N]: ").strip().lower()
    return answer in {"y", "yes"}


def required_text(record: dict[str, Any], key: str, index: int) -> str:
    value = record.get(key)
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"record {index}: {key} must be a non-empty string")
    return value.strip()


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


def make_row(
    record: dict[str, Any],
    index: int,
    default_lesson_type: str = DEFAULT_LESSON_TYPE,
) -> tuple[Any, ...]:
    lesson_id = required_text(record, "id", index)
    title = normalize_term_casing(required_text(record, "title", index))
    content = normalize_term_casing(required_text(record, "content", index))

    source_url = record.get("source_url")
    if source_url is not None and not isinstance(source_url, str):
        raise ValueError(f"record {index}: source_url must be a string or null")

    tags = record.get("tags", [])
    if not isinstance(tags, list) or not all(isinstance(tag, str) for tag in tags):
        raise ValueError(f"record {index}: tags must be an array of strings")
    tags = [normalize_term_casing(tag) for tag in tags]

    bible_reference = record.get("bible_reference")
    memorized_verse = record.get("memorized_verse")
    for key, value in (("bible_reference", bible_reference), ("memorized_verse", memorized_verse)):
        if value is not None and not isinstance(value, str):
            raise ValueError(f"record {index}: {key} must be a string or null")
    if isinstance(bible_reference, str):
        bible_reference = normalize_term_casing(bible_reference)
    if isinstance(memorized_verse, str):
        memorized_verse = normalize_term_casing(memorized_verse)

    questions = record.get("questions")
    if isinstance(questions, str):
        questions = normalize_term_casing(questions)

    raw_search = record.get("searchText") or record.get("search_text")
    if not isinstance(raw_search, str) or not raw_search.strip():
        search_text = build_search_text(content)
    else:
        search_text = normalize(raw_search)

    raw_lesson_type = record.get("lesson_type")
    if raw_lesson_type is None or (isinstance(raw_lesson_type, str) and not raw_lesson_type.strip()):
        lesson_type = default_lesson_type
    elif isinstance(raw_lesson_type, str):
        lesson_type = raw_lesson_type.strip()
    else:
        raise ValueError(f"record {index}: lesson_type must be a string or null")

    return (
        lesson_id,
        title,
        content,
        source_url,
        to_pg_text_array(tags),
        questions,
        search_text,
        lesson_type,
        bible_reference,
        memorized_verse,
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


def resolve_database_url(cli_url: str | None) -> str:
    return (
        (cli_url or "").strip()
        or DATABASE_URL.strip()
        or (
            __import__("os").environ.get("DATABASE_URL")
            or ""
        ).strip()
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Crawl today's lesson, review, and upsert to PostgreSQL")
    parser.add_argument("--date", dest="target_date", default=None, help="Target date in YYYY-MM-DD format")
    parser.add_argument("--output", dest="output_file", type=Path, default=OUTPUT_FILE)
    parser.add_argument("--batch-size", type=int, default=BATCH_SIZE)
    parser.add_argument("--lesson-type", default=DEFAULT_LESSON_TYPE)
    parser.add_argument("--database-url", default=None, help="PostgreSQL connection string")
    parser.add_argument("--yes", action="store_true", help="Seed without interactive y/N prompt")
    args = parser.parse_args()

    if args.batch_size < 1:
        parser.error("--batch-size must be at least 1")
    if not args.lesson_type.strip():
        parser.error("--lesson-type must be a non-empty string")

    target_date = get_target_date(args.target_date)
    lessons = crawl_today_lesson(target_date=target_date)

    args.output_file.write_text(
        json.dumps(lessons, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    print(f"Saved {len(lessons)} crawled lesson(s) to {args.output_file}")

    print_review(lessons, target_date)

    if not lessons:
        print("No lesson found for target date; nothing to seed.")
        return 0

    if not args.yes and not prompt_approval(lessons):
        print("Seeding cancelled by user. Crawled JSON remains saved for review.")
        return 0

    connection_string = resolve_database_url(args.database_url)
    if not connection_string or "your_database" in connection_string:
        print("Set DATABASE_URL in the script (or pass --database-url) before seeding.", file=sys.stderr)
        return 2

    psql_path = shutil.which("psql")
    if not psql_path:
        print("psql not found on PATH; install PostgreSQL client tools", file=sys.stderr)
        return 2

    try:
        rows = [
            make_row(record, index, args.lesson_type.strip())
            for index, record in enumerate(lessons, 1)
        ]
    except ValueError as error:
        print(f"Validation error: {error}", file=sys.stderr)
        return 2

    try:
        for start in range(0, len(rows), args.batch_size):
            batch = rows[start : start + args.batch_size]
            run_psql_batch(psql_path, connection_string, batch)
            print(f"Upserted {min(start + args.batch_size, len(rows))}/{len(rows)}")
    except RuntimeError as error:
        print(f"Database error: {error}", file=sys.stderr)
        return 1

    print(f"Done. Upserted {len(rows)} lesson(s) into public.bible_lessons.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())