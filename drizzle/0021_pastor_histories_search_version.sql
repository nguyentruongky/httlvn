CREATE TRIGGER pastor_histories_directory_search_version
AFTER INSERT OR UPDATE OR DELETE ON pastor_histories
FOR EACH STATEMENT EXECUTE FUNCTION bump_directory_search_version();
