-- The physical arrangement is a reconstruction, even when the part is drawn.
CREATE VIEW IF NOT EXISTS kowloon_service_evidence AS
SELECT f.part,f.service,f.source,p.home,p.basis AS geometry,
 'estimated' AS connection_basis,
 CASE
  WHEN p.kind='meter' THEN 'library/city-1993/047-P0'
  WHEN p.kind='pump' THEN 'library/city-1993/036-P0'
  WHEN f.service='power' THEN 'library/ho-1986/059'
  WHEN f.service='water' THEN 'library/ho-1986/059-2'
  WHEN f.service IN ('rain','sewage') THEN 'library/ho-1986/058'
  WHEN f.service='signal' THEN 'library/city-1993/206-P1'
 END AS comparison,
 'project/tools/city/connections.py' AS rule
FROM service_feeds f JOIN service_parts p ON p.id=f.part;
