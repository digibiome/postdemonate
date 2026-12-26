-- Journeys now list every amount they offer, and how busy their reports should look.
-- "defaultAmount" stays, unused, so that the previous release keeps working during a deploy.
ALTER TABLE "DemoJourney"
  ALTER COLUMN "defaultAmount" DROP NOT NULL,
  ADD COLUMN "amounts" INTEGER[],
  ADD COLUMN "generationMinCount" INTEGER,
  ADD COLUMN "generationMaxCount" INTEGER;

UPDATE "DemoJourney" SET
  "amounts" = CASE "key"
    WHEN 'mcgyver' THEN ARRAY["defaultAmount", 100, 500]
    ELSE ARRAY["defaultAmount"]
  END,
  "generationMinCount" = CASE "key"
    WHEN 'mcgyver' THEN 175
    WHEN 'besco' THEN 10
    WHEN 'airmalaysia' THEN 0
    ELSE 3
  END,
  "generationMaxCount" = CASE "key"
    WHEN 'mcgyver' THEN 230
    WHEN 'besco' THEN 300
    WHEN 'airmalaysia' THEN 230
    ELSE 10
  END;

ALTER TABLE "DemoJourney"
  ALTER COLUMN "generationMinCount" SET NOT NULL,
  ALTER COLUMN "generationMaxCount" SET NOT NULL;

-- Tells generated donations apart from donations people made.
CREATE TYPE "DonationSource" AS ENUM ('LIVE', 'GENERATED');
ALTER TABLE "Donation" ADD COLUMN "source" "DonationSource" NOT NULL DEFAULT 'LIVE';
CREATE INDEX "Donation_acknowledgementTag_idx" ON "Donation"("acknowledgementTag");

-- The number of donations each acknowledgement should reach, drawn once when it opens.
ALTER TABLE "Acknowledgement" ADD COLUMN "generationTargetCount" INTEGER;
UPDATE "Acknowledgement" AS a
SET "generationTargetCount" = j."generationMinCount"
  + floor(random() * (j."generationMaxCount" - j."generationMinCount" + 1))::INTEGER
FROM "DemoJourney" AS j
WHERE j."partnershipId" = a."partnershipId" AND a."status" = 'OPEN';
