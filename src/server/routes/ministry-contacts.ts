import { Hono } from "hono";
import { asc, eq } from "drizzle-orm";
import { db } from "../../db";
import { churches, ministryContacts, pastors } from "../../db/schema";

export const ministryContactsRoute = new Hono().get("/", async (c) => {
  if (!db) return c.json({ error: "Database not available" }, 503);

  const contacts = await db
    .select({
      id: ministryContacts.id,
      period: ministryContacts.period,
      department: ministryContacts.department,
      name: ministryContacts.name,
      note: ministryContacts.note,
      email: pastors.email,
      phone: pastors.phone,
      church: churches.name,
    })
    .from(ministryContacts)
    .leftJoin(pastors, eq(ministryContacts.pastorId, pastors.id))
    .leftJoin(churches, eq(ministryContacts.churchId, churches.id))
    .where(eq(ministryContacts.period, "2027-2028"))
    .orderBy(asc(ministryContacts.sortOrder), asc(ministryContacts.id));

  return c.json({ contacts });
});
