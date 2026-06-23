CREATE UNIQUE INDEX "BankAccount_tag_key" ON "BankAccount"("tag");

CREATE TABLE "DemoJourney" (
    "key" TEXT NOT NULL PRIMARY KEY,
    "position" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "receipt" TEXT NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'MYR',
    "defaultAmount" INTEGER NOT NULL,
    "partnershipId" INTEGER NOT NULL,
    "pointId" INTEGER NOT NULL,
    CONSTRAINT "DemoJourney_partnershipId_fkey" FOREIGN KEY ("partnershipId") REFERENCES "Partnership" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "DemoJourney_pointId_fkey" FOREIGN KEY ("pointId") REFERENCES "Point" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "DemoJourney_position_key" ON "DemoJourney"("position");
CREATE UNIQUE INDEX "DemoJourney_partnershipId_pointId_key" ON "DemoJourney"("partnershipId", "pointId");

INSERT INTO "DemoJourney" ("key", "position", "title", "description", "receipt", "currency", "defaultAmount", "partnershipId", "pointId")
VALUES
('mcgyver', 1, 'Over the counter', 'A straightforward OTC donation, where everything runs smoothly, as seen from the donor’s perspective', 'The till roll confirms the donation. But it also provides a link to donation tracking, and information about the Charity / CSR partnership.', 'MYR', 8,
 (SELECT p."id" FROM "Partnership" p JOIN "Merchant" m ON m."id" = p."merchantId" JOIN "Campaign" c ON c."id" = p."campaignId" JOIN "Service" s ON s."id" = p."serviceId" WHERE m."slug" = 'mcgyver' AND c."slug" = 'books' AND s."tag" = 'KUL'),
 (SELECT pt."id" FROM "Point" pt JOIN "Site" st ON st."id" = pt."siteId" JOIN "Merchant" m ON m."id" = st."merchantId" WHERE m."slug" = 'mcgyver' AND st."tag" = 'MUT' AND pt."tag" = 1)),
('besco', 2, 'Cause marketing', 'A cause-related marketing campaign works hand-in-hand with DonAid donation tracking', 'Now, as part of their receipt, the shopper has a unique donation receipt code. Which will be proof of Verdant’s CRM fulfilment Scan the code (or click the text string beneath it) to see the tracking page.', 'MYR', 100,
 (SELECT p."id" FROM "Partnership" p JOIN "Merchant" m ON m."id" = p."merchantId" JOIN "Campaign" c ON c."id" = p."campaignId" JOIN "Service" s ON s."id" = p."serviceId" WHERE m."slug" = 'verdant' AND c."slug" = 'hopewell' AND s."tag" = 'KUL'),
 (SELECT pt."id" FROM "Point" pt JOIN "Site" st ON st."id" = pt."siteId" JOIN "Merchant" m ON m."id" = st."merchantId" WHERE m."slug" = 'verdant' AND st."tag" = 'BESCOALAM' AND pt."tag" = 1)),
('melodies', 3, 'Online campaign', 'An online campaign such as a gala dinner can work with DonAid. In this example, it’s a part of the table price going to support the KL Orchestra', 'The supporter buys the table, and the donation receipt and tracking code are part of the ticket.', 'MYR', 7500,
 (SELECT p."id" FROM "Partnership" p JOIN "Merchant" m ON m."id" = p."merchantId" JOIN "Campaign" c ON c."id" = p."campaignId" JOIN "Service" s ON s."id" = p."serviceId" WHERE m."slug" = 'melodies' AND c."slug" = 'gala' AND s."tag" = 'KUL'),
 (SELECT pt."id" FROM "Point" pt JOIN "Site" st ON st."id" = pt."siteId" JOIN "Merchant" m ON m."id" = st."merchantId" WHERE m."slug" = 'melodies' AND st."tag" = 'WEB' AND pt."tag" = 1)),
('airmalaysia', 4, 'Membership points', 'Your supporters can donate more than just money. They can donate store card points, in-game currencies, and other things of value. Here we show how airmiles can be donated', 'The airmiles donation is converted to a cash equivalent by the airline, with a commitment to forward that amount to the charity. The QR code is the start of the proof of fulfilment', 'MYR', 771,
 (SELECT p."id" FROM "Partnership" p JOIN "Merchant" m ON m."id" = p."merchantId" JOIN "Campaign" c ON c."id" = p."campaignId" JOIN "Service" s ON s."id" = p."serviceId" WHERE m."slug" = 'airmalaysia' AND c."slug" = 'breakfast' AND s."tag" = 'KUL'),
 (SELECT pt."id" FROM "Point" pt JOIN "Site" st ON st."id" = pt."siteId" JOIN "Merchant" m ON m."id" = st."merchantId" WHERE m."slug" = 'airmalaysia' AND st."tag" = 'APP' AND pt."tag" = 1)),
('chris', 5, 'Casual fundraising', 'DonAid Verify allows you to partner with community and amateur fundraisers, without risking your brand reputation. Here, well-meaning Chris is organising a fun run for charity. He accepts donations, but is slow to forward them. No problem. DonAid Verify can recognise and deal with that, or any other anomaly', 'Now scan the QR, and register to “Follow” this donation, to see a simple example of the Verify audit trail in action', 'MYR', 2500,
 (SELECT p."id" FROM "Partnership" p JOIN "Merchant" m ON m."id" = p."merchantId" JOIN "Campaign" c ON c."id" = p."campaignId" JOIN "Service" s ON s."id" = p."serviceId" WHERE m."slug" = 'chris' AND c."slug" = 'funrun' AND s."tag" = 'KUL'),
 (SELECT pt."id" FROM "Point" pt JOIN "Site" st ON st."id" = pt."siteId" JOIN "Merchant" m ON m."id" = st."merchantId" WHERE m."slug" = 'chris' AND st."tag" = 'FORM' AND pt."tag" = 1));
