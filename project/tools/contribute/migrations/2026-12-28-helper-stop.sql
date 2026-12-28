CREATE TABLE IF NOT EXISTS helper_stop_requests(
  contributor TEXT NOT NULL REFERENCES contributors(id), session TEXT NOT NULL,
  PRIMARY KEY(contributor, session));
