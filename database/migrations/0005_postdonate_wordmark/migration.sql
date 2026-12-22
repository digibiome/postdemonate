-- Settle the brand on "Postdonate": drop the Verify product name and the capital D.
UPDATE "DemoJourney"
SET "title" = replace(replace("title", 'PostDonate Verify', 'Postdonate'), 'PostDonate', 'Postdonate'),
    "description" = replace(replace("description", 'PostDonate Verify', 'Postdonate'), 'PostDonate', 'Postdonate'),
    "receipt" = replace(
      replace(replace("receipt", 'PostDonate Verify', 'Postdonate'), 'PostDonate', 'Postdonate'),
      'the Verify audit trail',
      'the Postdonate audit trail'
    );
