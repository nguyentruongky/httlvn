CREATE TABLE directory_search_version (
  id integer PRIMARY KEY CHECK (id = 1),
  version bigint NOT NULL DEFAULT 1
);
INSERT INTO directory_search_version (id, version) VALUES (1, 1);
--> statement-breakpoint
CREATE FUNCTION bump_directory_search_version() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  UPDATE directory_search_version SET version = version + 1 WHERE id = 1;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER churches_directory_search_version
AFTER INSERT OR UPDATE OR DELETE ON churches
FOR EACH STATEMENT EXECUTE FUNCTION bump_directory_search_version();
--> statement-breakpoint
CREATE TRIGGER pastors_directory_search_version
AFTER INSERT OR UPDATE OR DELETE ON pastors
FOR EACH STATEMENT EXECUTE FUNCTION bump_directory_search_version();
--> statement-breakpoint
CREATE TRIGGER pastoral_assignments_directory_search_version
AFTER INSERT OR UPDATE OR DELETE ON pastoral_assignments
FOR EACH STATEMENT EXECUTE FUNCTION bump_directory_search_version();
--> statement-breakpoint
CREATE TRIGGER church_branches_directory_search_version
AFTER INSERT OR UPDATE OR DELETE ON church_branches
FOR EACH STATEMENT EXECUTE FUNCTION bump_directory_search_version();
