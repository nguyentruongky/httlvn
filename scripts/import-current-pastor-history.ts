import { db } from "../src/db";
import {
  churches,
  organizations,
  pastoralAssignments,
  pastorHistories,
} from "../src/db/schema";
import { and, eq } from "drizzle-orm";

async function main() {
  if (!db) {
    throw new Error("DATABASE_URL is required");
  }

  const [allAssignments, allChurches, allOrganizations, allHistories] =
    await Promise.all([
      db.select().from(pastoralAssignments),
      db.select().from(churches),
      db.select().from(organizations),
      db.select().from(pastorHistories),
    ]);

  const churchById = new Map(allChurches.map((church) => [church.id, church]));
  const organizationById = new Map(
    allOrganizations.map((organization) => [organization.id, organization]),
  );

  const existingKeys = new Set(
    allHistories.map(
      (history) =>
        `${history.pastorId}|${history.title}|${history.workplace}|${history.startYear ?? ""}|${history.endYear ?? ""}`,
    ),
  );

  const nextSortOrder = new Map<number, number>();
  for (const history of allHistories) {
    nextSortOrder.set(
      history.pastorId,
      Math.max(nextSortOrder.get(history.pastorId) ?? -1, history.sortOrder),
    );
  }

  let inserted = 0;
  let skipped = 0;

  await db.transaction(async (tx) => {
    for (const assignment of allAssignments) {
      let workplace: string | null = null;
      let locationType: string | null = null;

      if (assignment.assignmentType === "other") {
        workplace =
          assignment.workName?.trim() ||
          assignment.rawAssignmentText?.trim() ||
          "Công việc khác";
      } else if (assignment.organizationId) {
        workplace =
          organizationById.get(assignment.organizationId)?.name ??
          "Cơ quan khác";
        locationType = "Cơ quan";
      } else if (assignment.churchId) {
        const church = churchById.get(assignment.churchId);
        workplace = church?.name ?? null;
        if (church?.form === "Chi hội") locationType = "Hội Thánh";
        else if (church?.form) locationType = church.form;
      }

      if (!workplace) continue;

      const title = assignment.role.trim();
      if (!title) continue;

      const key = `${assignment.pastorId}|${title}|${workplace}|2026|`;
      if (existingKeys.has(key)) {
        if (locationType) {
          await tx
            .update(pastorHistories)
            .set({ locationType })
            .where(
              and(
                eq(pastorHistories.pastorId, assignment.pastorId),
                eq(pastorHistories.title, title),
                eq(pastorHistories.workplace, workplace),
              ),
            );
        }
        skipped += 1;
        continue;
      }

      const sortOrder = (nextSortOrder.get(assignment.pastorId) ?? -1) + 1;
      nextSortOrder.set(assignment.pastorId, sortOrder);

      await tx.insert(pastorHistories).values({
        pastorId: assignment.pastorId,
        title,
        workplace,
        locationType,
        startYear: 2026,
        endYear: null,
        sortOrder,
      });

      existingKeys.add(key);
      inserted += 1;
    }
  });

  console.log(`Imported ${inserted} current pastor history entries.`);
  console.log(`Skipped ${skipped} duplicate entries.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
