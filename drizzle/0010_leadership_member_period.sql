-- Existing historical records retain an unknown period until explicitly assigned.
ALTER TABLE "leadership_members" ADD COLUMN "period" text;
