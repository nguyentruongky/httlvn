CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE OR REPLACE FUNCTION search_normalize(value text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE AS $$
  SELECT translate(lower(coalesce(value, '')),
    'àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ',
    'aaaaaaaaaaaaaaaaaeeeeeeeeeeeiiiiiooooooooooooooooouuuuuuuuuuuyyyyyd')
$$;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS churches_home_search_trgm_idx ON churches USING gin (search_normalize(name) gin_trgm_ops);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS pastors_home_search_trgm_idx ON pastors USING gin (search_normalize(full_name) gin_trgm_ops);
