CREATE OR REPLACE FUNCTION refresh_church_search_document(target_id integer)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  church_row churches%ROWTYPE;
  related_names text;
BEGIN
  SELECT * INTO church_row FROM churches WHERE id = target_id;
  IF NOT FOUND THEN
    DELETE FROM search_documents WHERE entity_type = 'church' AND entity_id = target_id;
    RETURN;
  END IF;

  SELECT concat_ws(' ',
    (SELECT string_agg(p.full_name, ' ') FROM pastoral_assignments pa JOIN pastors p ON p.id = pa.pastor_id WHERE pa.church_id = target_id),
    (SELECT string_agg(parent.name, ' ') FROM church_branches cb JOIN churches parent ON parent.id = cb.parent_church_id WHERE cb.child_church_id = target_id),
    (SELECT string_agg(child.name, ' ') FROM church_branches cb JOIN churches child ON child.id = cb.child_church_id WHERE cb.parent_church_id = target_id)
  ) INTO related_names;

  INSERT INTO search_documents(entity_type, entity_id, name, detail, search_text)
  VALUES ('church', target_id, church_row.name, church_row.form,
    search_normalize(concat_ws(' ', church_row.name, related_names)))
  ON CONFLICT (entity_type, entity_id) DO UPDATE
    SET name = EXCLUDED.name, detail = EXCLUDED.detail, search_text = EXCLUDED.search_text;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION refresh_pastor_search_document(target_id integer)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  pastor_row pastors%ROWTYPE;
  church_names text;
BEGIN
  SELECT * INTO pastor_row FROM pastors WHERE id = target_id;
  IF NOT FOUND THEN
    DELETE FROM search_documents WHERE entity_type = 'pastor' AND entity_id = target_id;
    RETURN;
  END IF;

  SELECT string_agg(c.name, ' ')
    INTO church_names
    FROM pastoral_assignments pa JOIN churches c ON c.id = pa.church_id
    WHERE pa.pastor_id = target_id;

  INSERT INTO search_documents(entity_type, entity_id, name, detail, search_text)
  VALUES ('pastor', target_id, pastor_row.full_name, pastor_row.title,
    search_normalize(concat_ws(' ', pastor_row.full_name, church_names)))
  ON CONFLICT (entity_type, entity_id) DO UPDATE
    SET name = EXCLUDED.name, detail = EXCLUDED.detail, search_text = EXCLUDED.search_text;
END;
$$;
--> statement-breakpoint
DELETE FROM search_documents;
--> statement-breakpoint
DO $$
DECLARE item record;
BEGIN
  FOR item IN SELECT id FROM churches LOOP
    PERFORM refresh_church_search_document(item.id);
  END LOOP;
  FOR item IN SELECT id FROM pastors LOOP
    PERFORM refresh_pastor_search_document(item.id);
  END LOOP;
END;
$$;
