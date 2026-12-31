-- What supplies what: power, water, sewage, rain, gas and television signal, from the street to each lamp and tap.
-- A part works when it is on and each service it needs arrives from at least one source.
CREATE TABLE IF NOT EXISTS service_parts(
 id TEXT PRIMARY KEY, kind TEXT NOT NULL, home TEXT,
 action TEXT NOT NULL CHECK(action IN ('none','cut','flip')),
 state INTEGER NOT NULL DEFAULT 1 CHECK(state IN (0,1)),
 stores INTEGER NOT NULL DEFAULT 0 CHECK(stores IN (0,1)),
 basis TEXT NOT NULL CHECK(basis IN ('drawn','estimated')));

CREATE TABLE IF NOT EXISTS service_feeds(
 part TEXT NOT NULL, service TEXT NOT NULL CHECK(service IN ('power','water','sewage','rain','gas','signal')),
 source TEXT NOT NULL, PRIMARY KEY(part,service,source));

-- A lamp with two switches changes when either one is flipped.
CREATE TABLE IF NOT EXISTS service_flips(lamp TEXT NOT NULL, switch TEXT NOT NULL, PRIMARY KEY(lamp,switch));

CREATE INDEX IF NOT EXISTS service_feeds_source ON service_feeds(source);
