-- The physical arrangement is a reconstruction, even when the part is drawn.
DROP VIEW IF EXISTS kowloon_service_evidence;
CREATE VIEW kowloon_service_evidence AS
SELECT f.part,f.service,f.source,p.home,p.basis AS geometry,
 'estimated' AS connection_basis,
 CASE
  WHEN p.kind='meter' THEN 'library/city-1993/047-P0'
  WHEN p.kind='window unit' THEN 'library/city-1993/013-P0'
  WHEN p.kind IN ('pump','unlocated delivery') THEN 'library/city-1993/topic-36'
  WHEN p.kind='roof tank' THEN 'library/city-1993/topic-36'
  WHEN p.kind='main cable' THEN 'library/ho-1986/059'
  WHEN p.kind IN ('building cable','main fuse','fuse box','room circuit') THEN 'library/city-1993/047-P1'
  WHEN p.kind='main pipe' THEN 'library/ho-1986/059-2'
  WHEN p.kind='lane drain' THEN 'library/ho-1986/058-1'
  WHEN p.kind='sewage pipe' THEN 'library/ho-1986/058-2'
  WHEN p.kind='water pipe' THEN 'library/city-1993/037-P0/wall-pipes'
  WHEN f.service='signal' THEN 'library/city-1993/206-P1'
 END AS comparison,
 'project/tools/city/connections.py' AS rule,
 CASE
  WHEN p.kind IN ('pump','unlocated delivery') THEN 'private well supply and storage, pp. 37-38'
  WHEN p.kind='roof tank' THEN 'roof storage p. 37, shape and downfeed estimated'
  WHEN p.kind='meter' THEN 'ground floor bank, pp. 46-47'
  WHEN p.kind='window unit' THEN 'appearance comparison, estimated circuit on this floor'
  WHEN p.kind IN ('main fuse','building cable') THEN 'wall wiring, protection inferred'
  WHEN p.kind IN ('room circuit','fuse box') THEN 'private circuit inferred, no recorded room trace'
  WHEN p.kind='sewage pipe' THEN 'some open connections in 1986, exact outlet unknown'
  WHEN p.kind='surface runoff' THEN 'no unique channel below pipe mouth'
  WHEN p.kind='lane drain' THEN 'outfall unverified'
  WHEN p.kind='main cable' THEN 'street supply, station unknown'
  WHEN p.kind='main pipe' THEN 'overhead pipe, supplier unknown'
  ELSE 'route unverified'
 END AS context
FROM service_feeds f JOIN service_parts p ON p.id=f.part;
