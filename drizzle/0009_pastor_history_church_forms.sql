-- The 2026 assignment import stored the generic category "church" as the
-- history location type, losing Điểm nhóm / Hội nhánh distinctions.
-- Only repair imported snapshots that match one linked church and role.
-- Preserve explicit types, older histories, dates, titles and workplaces.
WITH matched_churches AS (
  SELECT h.id, min(c.form) AS church_form
  FROM pastor_histories h
  JOIN pastoral_assignments a ON a.pastor_id = h.pastor_id
  JOIN churches c ON c.id = a.church_id
  WHERE h.location_type = 'church'
    AND h.start_year = 2026 AND h.end_year = 2026
    AND lower(trim(h.workplace)) = lower(trim(c.name))
    AND lower(trim(h.title)) = lower(trim(a.role))
    AND c.form IN ('Chi hội', 'Chi hội nội bộ', 'Hội Thánh', 'Hội nhánh', 'Điểm nhóm')
  GROUP BY h.id
  HAVING count(DISTINCT c.id) = 1
)
UPDATE pastor_histories h
SET location_type = m.church_form
FROM matched_churches m
WHERE h.id = m.id AND h.location_type IS DISTINCT FROM m.church_form;
