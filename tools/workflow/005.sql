-- Regenerable thumbnails stay in the worker cache. Only their hashes are shared.
CREATE TABLE capture_pairs(
 frame_hash TEXT, box TEXT, reference_hash TEXT, edge INTEGER,
 render TEXT REFERENCES assets, pair_hash TEXT NOT NULL,
 PRIMARY KEY(frame_hash,box,reference_hash,edge)
);
