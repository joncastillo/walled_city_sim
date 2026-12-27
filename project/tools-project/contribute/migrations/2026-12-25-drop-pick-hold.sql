-- The half-hour hold on a picked task gave way to the picks table. Run this after the new service is live:
-- the service before it still reads these two columns.
ALTER TABLE tasks DROP COLUMN wanted;
ALTER TABLE tasks DROP COLUMN wanted_at;
