import { readFile } from "node:fs/promises";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { inArray, sql } from "drizzle-orm";
import { lessons } from "../src/db/schema";
import { removeVietnameseDiacritics } from "../src/lib/vietnamese";

type ExportedLesson = {
  id: string;
  title: string;
  content: string;
  sourceUrl: string;
  tags: string[];
  questions: string;
  contact: string;
  lessonType: string;
};

function isExportedLesson(value: unknown): value is ExportedLesson {
  if (typeof value !== "object" || value === null) return false;
  const lesson = value as Record<string, unknown>;
  return (
    typeof lesson.id === "string" &&
    typeof lesson.title === "string" &&
    typeof lesson.content === "string" &&
    typeof lesson.sourceUrl === "string" &&
    Array.isArray(lesson.tags) &&
    lesson.tags.every((tag) => typeof tag === "string") &&
    typeof lesson.questions === "string" &&
    typeof lesson.contact === "string" &&
    typeof lesson.lessonType === "string"
  );
}

const connectionString =
  process.env.LOCAL_DATABASE_URL ||
  process.env.DIRECT_URL ||
  process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("Missing LOCAL_DATABASE_URL, DIRECT_URL, or DATABASE_URL");
}

const databaseHost = new URL(connectionString).hostname;
if (!["localhost", "127.0.0.1", "[::1]"].includes(databaseHost)) {
  throw new Error(
    `Refusing to seed a non-local database host: ${databaseHost}`,
  );
}

const parsedExport: unknown = JSON.parse(
  await readFile(
    new URL("../bible_lessons_export.json", import.meta.url),
    "utf8",
  ),
);

if (!Array.isArray(parsedExport) || !parsedExport.every(isExportedLesson)) {
  throw new Error("Export must be an array of complete lesson records");
}

const exportedLessons = parsedExport;
const ids = exportedLessons.map((lesson) => lesson.id);
if (new Set(ids).size !== ids.length) {
  throw new Error("Export contains duplicate lesson IDs");
}

const client = postgres(connectionString, {
  prepare: false,
  max: 1,
  connect_timeout: 15,
});
const db = drizzle(client);

try {
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`ALTER TABLE "lessons" ADD COLUMN IF NOT EXISTS "lesson_type" text`,
    );

    for (let offset = 0; offset < exportedLessons.length; offset += 100) {
      const batch = exportedLessons
        .slice(offset, offset + 100)
        .map((lesson) => ({
          id: lesson.id,
          title: lesson.title,
          content: lesson.content,
          sourceUrl: lesson.sourceUrl,
          tags: lesson.tags,
          questions: lesson.questions,
          contact: lesson.contact,
          lessonType: lesson.lessonType,
          searchText: removeVietnameseDiacritics(
            `${lesson.title} ${lesson.questions} ${lesson.tags.join(" ")}`,
          ).toLowerCase(),
        }));

      await tx
        .insert(lessons)
        .values(batch)
        .onConflictDoUpdate({
          target: lessons.id,
          set: {
            title: sql`excluded.title`,
            content: sql`excluded.content`,
            sourceUrl: sql`excluded.source_url`,
            tags: sql`excluded.tags`,
            questions: sql`excluded.questions`,
            contact: sql`excluded.contact`,
            lessonType: sql`excluded.lesson_type`,
            searchText: sql`excluded.search_text`,
          },
        });
    }
  });

  const importedRows = await db
    .select({ id: lessons.id, lessonType: lessons.lessonType })
    .from(lessons)
    .where(inArray(lessons.id, ids));

  if (importedRows.length !== exportedLessons.length) {
    throw new Error(
      `Expected ${exportedLessons.length} imported lessons, found ${importedRows.length}`,
    );
  }

  console.log(`Seeded and verified ${importedRows.length} lessons.`);
  console.log(
    `Lesson types: ${[...new Set(importedRows.map((lesson) => lesson.lessonType))].join(", ")}`,
  );
} finally {
  await client.end();
}
