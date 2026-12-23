CREATE TABLE search_documents (
  entity_type text NOT NULL CHECK (entity_type IN ('church', 'pastor')),
  entity_id integer NOT NULL,
  name text NOT NULL,
  detail text,
  search_text text NOT NULL,
  CONSTRAINT search_documents_entity_pk PRIMARY KEY (entity_type, entity_id)
);
--> statement-breakpoint
CREATE INDEX search_documents_search_text_trgm_idx
  ON search_documents USING gin (search_text gin_trgm_ops);
--> statement-breakpoint
CREATE OR REPLACE FUNCTION refresh_church_search_document(target_id integer)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  church_row churches%ROWTYPE;
  related_text text;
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
  ) INTO related_text;

  INSERT INTO search_documents(entity_type, entity_id, name, detail, search_text)
  VALUES ('church', target_id, church_row.name, church_row.form,
    search_normalize(concat_ws(' ', church_row.name, church_row.new_address, church_row.new_ward, church_row.province, related_text)))
  ON CONFLICT (entity_type, entity_id) DO UPDATE
    SET name = EXCLUDED.name, detail = EXCLUDED.detail, search_text = EXCLUDED.search_text;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION refresh_pastor_search_document(target_id integer)
RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  pastor_row pastors%ROWTYPE;
  related_text text;
BEGIN
  SELECT * INTO pastor_row FROM pastors WHERE id = target_id;
  IF NOT FOUND THEN
    DELETE FROM search_documents WHERE entity_type = 'pastor' AND entity_id = target_id;
    RETURN;
  END IF;

  SELECT string_agg(concat_ws(' ', c.name, c.new_address, c.new_ward, c.province), ' ')
    INTO related_text
    FROM pastoral_assignments pa JOIN churches c ON c.id = pa.church_id
    WHERE pa.pastor_id = target_id;

  INSERT INTO search_documents(entity_type, entity_id, name, detail, search_text)
  VALUES ('pastor', target_id, pastor_row.full_name, pastor_row.title,
    search_normalize(concat_ws(' ', pastor_row.full_name, pastor_row.title, related_text)))
  ON CONFLICT (entity_type, entity_id) DO UPDATE
    SET name = EXCLUDED.name, detail = EXCLUDED.detail, search_text = EXCLUDED.search_text;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION search_documents_after_church_change()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM search_documents WHERE entity_type = 'church' AND entity_id = OLD.id;
    RETURN OLD;
  END IF;

  PERFORM refresh_church_search_document(NEW.id);
  PERFORM refresh_pastor_search_document(pa.pastor_id)
    FROM pastoral_assignments pa WHERE pa.church_id = NEW.id;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION search_documents_after_assignment_change()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.church_id IS NOT NULL THEN PERFORM refresh_church_search_document(OLD.church_id); END IF;
    PERFORM refresh_pastor_search_document(OLD.pastor_id);
    RETURN OLD;
  END IF;
  IF TG_OP = 'UPDATE' THEN
    IF OLD.church_id IS NOT NULL THEN PERFORM refresh_church_search_document(OLD.church_id); END IF;
    PERFORM refresh_pastor_search_document(OLD.pastor_id);
  END IF;
  IF TG_OP IN ('UPDATE', 'INSERT') THEN
    IF NEW.church_id IS NOT NULL THEN PERFORM refresh_church_search_document(NEW.church_id); END IF;
    PERFORM refresh_pastor_search_document(NEW.pastor_id);
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION search_documents_after_pastor_change()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM search_documents WHERE entity_type = 'pastor' AND entity_id = OLD.id;
    PERFORM refresh_church_search_document(pa.church_id)
      FROM pastoral_assignments pa WHERE pa.pastor_id = OLD.id AND pa.church_id IS NOT NULL;
    RETURN OLD;
  END IF;

  PERFORM refresh_pastor_search_document(NEW.id);
  PERFORM refresh_church_search_document(pa.church_id)
    FROM pastoral_assignments pa WHERE pa.pastor_id = NEW.id AND pa.church_id IS NOT NULL;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER search_documents_church_sync
AFTER INSERT OR UPDATE ON churches
FOR EACH ROW EXECUTE FUNCTION search_documents_after_church_change();
--> statement-breakpoint
CREATE TRIGGER search_documents_church_delete_sync
AFTER DELETE ON churches
FOR EACH ROW EXECUTE FUNCTION search_documents_after_church_change();
--> statement-breakpoint
CREATE TRIGGER search_documents_assignment_sync
AFTER INSERT OR UPDATE OR DELETE ON pastoral_assignments
FOR EACH ROW EXECUTE FUNCTION search_documents_after_assignment_change();
--> statement-breakpoint
CREATE TRIGGER search_documents_pastor_sync
AFTER INSERT OR UPDATE ON pastors
FOR EACH ROW EXECUTE FUNCTION search_documents_after_pastor_change();
--> statement-breakpoint
CREATE TRIGGER search_documents_pastor_delete_sync
AFTER DELETE ON pastors
FOR EACH ROW EXECUTE FUNCTION search_documents_after_pastor_change();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION search_documents_after_branch_change()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    PERFORM refresh_church_search_document(OLD.parent_church_id);
    PERFORM refresh_church_search_document(OLD.child_church_id);
  END IF;
  IF TG_OP IN ('UPDATE', 'INSERT') THEN
    PERFORM refresh_church_search_document(NEW.parent_church_id);
    PERFORM refresh_church_search_document(NEW.child_church_id);
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER search_documents_branch_sync
AFTER INSERT OR UPDATE OR DELETE ON church_branches
FOR EACH ROW EXECUTE FUNCTION search_documents_after_branch_change();
--> statement-breakpoint
INSERT INTO search_documents(entity_type, entity_id, name, detail, search_text)
SELECT 'church', c.id, c.name, c.form,
  search_normalize(concat_ws(' ', c.name, c.new_address, c.new_ward, c.province,
    (SELECT string_agg(p.full_name, ' ') FROM pastoral_assignments pa JOIN pastors p ON p.id = pa.pastor_id WHERE pa.church_id = c.id),
    (SELECT string_agg(parent.name, ' ') FROM church_branches cb JOIN churches parent ON parent.id = cb.parent_church_id WHERE cb.child_church_id = c.id),
    (SELECT string_agg(child.name, ' ') FROM church_branches cb JOIN churches child ON child.id = cb.child_church_id WHERE cb.parent_church_id = c.id)))
FROM churches c;
--> statement-breakpoint
INSERT INTO search_documents(entity_type, entity_id, name, detail, search_text)
SELECT 'pastor', p.id, p.full_name, p.title,
  search_normalize(concat_ws(' ', p.full_name, p.title,
    (SELECT string_agg(concat_ws(' ', c.name, c.new_address, c.new_ward, c.province), ' ')
     FROM pastoral_assignments pa JOIN churches c ON c.id = pa.church_id WHERE pa.pastor_id = p.id)))
FROM pastors p;
