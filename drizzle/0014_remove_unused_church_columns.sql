-- These church attributes are derived from churches.id/name or normalized in
-- church_branches. The legacy address editor/display was removed with this migration.
ALTER TABLE churches
  DROP COLUMN IF EXISTS stt,
  DROP COLUMN IF EXISTS code,
  DROP COLUMN IF EXISTS short_name,
  DROP COLUMN IF EXISTS parent_church_name,
  DROP COLUMN IF EXISTS parent_church_id,
  DROP COLUMN IF EXISTS ward_id,
  DROP COLUMN IF EXISTS old_district,
  DROP COLUMN IF EXISTS old_address;
