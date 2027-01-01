CREATE TABLE progress_events (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  owner TEXT NOT NULL,
  event_id TEXT NOT NULL,
  payload TEXT NOT NULL CHECK(json_valid(payload)),
  UNIQUE(owner, event_id)
);
CREATE INDEX progress_feed ON progress_events(owner, seq);
