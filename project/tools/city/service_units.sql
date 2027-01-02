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

-- Use an explicit, reviewed room-to-unit link. Several rooms can share a unit.
DROP VIEW IF EXISTS kowloon_room_connections;
CREATE VIEW kowloon_room_connections AS
WITH rooms AS (
  SELECT scene,area,parent AS lot,json_extract(record,'$.scope.floor') AS floor,
         json_extract(record,'$.scope.plan.connection') AS saved
  FROM area_progress WHERE kind='room'
)
SELECT r.scene,r.area,r.lot,r.floor,u.unit,u.meter,u.board,u.slot,u.main_fuse,
       u.fuse_box,u.circuit,u.stop_valve,u.water_feed,
       CASE WHEN r.saved IS NULL THEN 'unresolved'
            WHEN u.meter IS NULL OR
                 u.board IS NOT json_extract(r.saved,'$.board') OR
                 u.slot IS NOT json_extract(r.saved,'$.slot') OR
                 u.main_fuse IS NOT json_extract(r.saved,'$.main_fuse') OR
                 u.fuse_box IS NOT json_extract(r.saved,'$.fuse_box') OR
                 u.circuit IS NOT json_extract(r.saved,'$.circuit') OR
                 u.stop_valve IS NOT json_extract(r.saved,'$.stop_valve') OR
                 u.water_feed IS NOT json_extract(r.saved,'$.water_feed') THEN 'changed'
            ELSE u.location_basis END AS location_basis
FROM rooms r LEFT JOIN kowloon_unit_connections u
ON u.lot=r.lot AND u.floor=r.floor AND u.unit=json_extract(r.saved,'$.unit')
   AND u.meter=json_extract(r.saved,'$.meter');
