-- Only the estimated map units go here. Detailed rooms have their own scene IDs.
CREATE TABLE IF NOT EXISTS kowloon_meter_slots(
 meter TEXT PRIMARY KEY,
 board TEXT NOT NULL,
 slot INTEGER NOT NULL CHECK(slot>0),
 lot TEXT, floor INTEGER, unit INTEGER,
 UNIQUE(board,slot),
 UNIQUE(lot,floor,unit),
 CHECK ((lot IS NULL AND floor IS NULL AND unit IS NULL) OR
        (lot IS NOT NULL AND floor IS NOT NULL AND unit IS NOT NULL AND floor>=0 AND unit>0)));

DROP VIEW IF EXISTS kowloon_unit_connections;
CREATE VIEW kowloon_unit_connections AS
SELECT s.lot,s.floor,s.unit,s.board,s.slot,s.meter,
 CASE WHEN s.lot IS NULL THEN 'unassigned' ELSE 'estimated' END AS location_basis,
 b.source AS main_fuse, f.part AS fuse_box, c.part AS circuit,
 v.part AS stop_valve, v.source AS water_feed
FROM kowloon_meter_slots s
JOIN service_feeds b ON b.part=s.meter AND b.service='power'
JOIN service_feeds f ON f.source=s.meter AND f.service='power'
JOIN service_feeds c ON c.part=s.meter||'/room-circuit' AND c.source=f.part AND c.service='power'
JOIN service_feeds v ON v.part=s.meter||'/stop-valve' AND v.service='water';
