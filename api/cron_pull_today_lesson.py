"""Vercel Cron adapter for the existing daily lesson crawler."""

import hmac
import importlib.util
import json
import logging
import os
from http.server import BaseHTTPRequestHandler
from pathlib import Path

import psycopg


def load_crawler():
    path = Path(__file__).resolve().parents[1] / "scripts" / "pull-today-lesson.py"
    spec = importlib.util.spec_from_file_location("daily_lesson_crawler", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class handler(BaseHTTPRequestHandler):
    def respond(self, status, body):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(json.dumps(body).encode("utf-8"))

    def do_GET(self):
        secret = os.environ.get("CRON_SECRET", "")
        if not secret:
            return self.respond(503, {"error": "CRON_SECRET is not configured"})
        expected = f"Bearer {secret}".encode("utf-8")
        actual = self.headers.get("Authorization", "").encode("utf-8")
        if not hmac.compare_digest(actual, expected):
            return self.respond(401, {"error": "Unauthorized"})

        # Use the same database configured for the deployed application.
        database_url = os.environ.get("DATABASE_URL", "").strip()
        if not database_url:
            return self.respond(503, {"error": "DATABASE_URL is not configured"})

        try:
            crawler = load_crawler()
            target_date = crawler.get_target_date()
            lessons = crawler.crawl_today_lesson(target_date)
            if not lessons:
                logging.warning("No Bible lesson found for %s", target_date)
                return self.respond(404, {"error": "No lesson found", "date": target_date.isoformat()})

            rows = [crawler.make_row(record, index) for index, record in enumerate(lessons, 1)]
            with psycopg.connect(database_url, connect_timeout=15) as connection:
                with connection.cursor() as cursor:
                    cursor.execute("SET LOCAL statement_timeout = '30s'")
                    cursor.executemany(
                        """
                        INSERT INTO public.bible_lessons (
                            id, title, content, source_url, tags, questions,
                            search_text, lesson_type, bible_reference, memorized_verse
                        ) VALUES (%s, %s, %s, %s, %s::text[], %s, %s, %s, %s, %s)
                        ON CONFLICT (id) DO UPDATE SET
                            title = EXCLUDED.title,
                            content = EXCLUDED.content,
                            source_url = EXCLUDED.source_url,
                            tags = EXCLUDED.tags,
                            questions = EXCLUDED.questions,
                            search_text = EXCLUDED.search_text,
                            lesson_type = EXCLUDED.lesson_type,
                            bible_reference = EXCLUDED.bible_reference,
                            memorized_verse = EXCLUDED.memorized_verse
                        """,
                        rows,
                    )
            logging.info("Committed %d Bible lesson(s) for %s", len(rows), target_date)
            return self.respond(200, {"saved": len(rows), "date": target_date.isoformat()})
        except Exception:
            # Do not return database errors or connection details to callers.
            logging.exception("Daily Bible lesson import failed")
            return self.respond(500, {"error": "Daily lesson import failed"})
