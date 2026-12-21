-- Upgrade only the previous global default. Keep custom selections and snapshots.
UPDATE settings
SET value='["setup","research","structure","layout","refine","motion","audio","lighting","playtest"]'
WHERE scope='global' AND owner='*' AND name='workflows'
 AND json(value)='["setup","research","layout","refine","motion","audio","lighting","playtest"]';
