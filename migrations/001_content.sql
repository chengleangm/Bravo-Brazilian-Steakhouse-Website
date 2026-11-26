BEGIN;
CREATE TABLE IF NOT EXISTS content_documents (
  name text PRIMARY KEY,
  body jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS content_revisions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL,
  body jsonb NOT NULL,
  saved_at timestamptz NOT NULL DEFAULT now()
);
CREATE OR REPLACE FUNCTION archive_content_revision() RETURNS trigger AS $$
BEGIN
  INSERT INTO content_revisions (name, body) VALUES (NEW.name, NEW.body);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'content_revision' AND tgrelid = 'content_documents'::regclass) THEN
    CREATE TRIGGER content_revision AFTER INSERT OR UPDATE ON content_documents
    FOR EACH ROW EXECUTE FUNCTION archive_content_revision();
  END IF;
END $$;
CREATE TABLE IF NOT EXISTS admin_login_attempts (
  bucket text PRIMARY KEY,
  attempts integer NOT NULL,
  expires_at timestamptz NOT NULL
);
COMMIT;
