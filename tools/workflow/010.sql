-- Catalog rows are durable queue inputs. Reuse results by content, model and version.
CREATE TABLE IF NOT EXISTS index_versions(
 kind TEXT, model TEXT, version TEXT NOT NULL, PRIMARY KEY(kind,model));
CREATE TABLE IF NOT EXISTS image_descriptions(
 digest TEXT, model TEXT, version TEXT, caption TEXT NOT NULL, author TEXT,
 created TEXT DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(digest,model,version));
CREATE TABLE IF NOT EXISTS index_jobs(
 kind TEXT, digest TEXT, model TEXT, version TEXT,
 token TEXT, author TEXT, until INTEGER DEFAULT 0, attempts INTEGER DEFAULT 0, error TEXT,
 PRIMARY KEY(kind,digest,model,version));
CREATE INDEX IF NOT EXISTS live_index_jobs ON index_jobs(token,until);
INSERT OR IGNORE INTO index_versions VALUES('vision','agent','agent-caption-v1');
