-- Every shop's acknowledgement period now ends on the hour. The five shops used to
-- end theirs 12 minutes apart, which woke the database five times an hour and kept
-- it awake for about half of every day.
UPDATE "Merchant"
SET "acknowledgementFrequency" = '0 * * * *'
WHERE ("tag", "acknowledgementFrequency") IN (
  ('CHRIS', '12 * * * *'),
  ('VERDANT', '24 * * * *'),
  ('MELODIES', '36 * * * *'),
  ('AIRMY', '48 * * * *')
);

-- Periods open during the change end on the first hour after they opened, as new ones
-- will, so the next hourly run closes them. Otherwise they would stay open an extra hour.
UPDATE "Acknowledgement"
SET "closedBy" = date_trunc('hour', "createdAt") + INTERVAL '1 hour'
WHERE "status" = 'OPEN';
