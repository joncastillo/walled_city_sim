ALTER TABLE contributions ADD COLUMN outcome TEXT;
ALTER TABLE tasks ADD COLUMN object_key TEXT;
CREATE INDEX tasks_object ON tasks(object_key) WHERE object_key IS NOT NULL;

-- Older reviews did not credit unused token work. The ISO week belongs to its Thursday.
WITH unused AS (
  SELECT contributor,tokens,date(at) day,date(at,'-3 days','weekday 4') thursday
  FROM contributions WHERE kind='token' AND state='rejected'
), credits AS (
  SELECT contributor,tokens,'day:'||day period FROM unused
  UNION ALL SELECT contributor,tokens,'week:'||substr(thursday,1,4)||'-W'||
    printf('%02d',(cast(strftime('%j',thursday) AS integer)+6)/7) FROM unused
  UNION ALL SELECT contributor,tokens,'month:'||substr(day,1,7) FROM unused
  UNION ALL SELECT contributor,tokens,'year:'||substr(day,1,4) FROM unused
  UNION ALL SELECT contributor,tokens,'all' FROM unused
)
INSERT INTO totals(period,contributor,tokens,tasks)
SELECT period,contributor,sum(tokens),count(*) FROM credits GROUP BY period,contributor
ON CONFLICT(period,contributor) DO UPDATE SET tokens=tokens+excluded.tokens,tasks=tasks+excluded.tasks;
