-- Rename the DonAid brand to PostDonate in the seeded demo journey copy.
UPDATE "DemoJourney"
SET "title" = replace("title", 'DonAid', 'PostDonate'),
    "description" = replace("description", 'DonAid', 'PostDonate'),
    "receipt" = replace("receipt", 'DonAid', 'PostDonate')
WHERE "title" LIKE '%DonAid%'
   OR "description" LIKE '%DonAid%'
   OR "receipt" LIKE '%DonAid%';
