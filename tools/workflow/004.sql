-- Each cutout may need a different game camera or crop from its source photo.
CREATE TABLE capture_views(
 cutout TEXT PRIMARY KEY REFERENCES cutouts,
 camera TEXT NOT NULL, box TEXT NOT NULL, updated DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE captures(
 cutout TEXT REFERENCES cutouts, render TEXT REFERENCES assets,
 camera TEXT NOT NULL, box TEXT NOT NULL, revision TEXT NOT NULL,
 created DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(cutout,render,revision,camera,box)
);
