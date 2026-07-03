ALTER TABLE "BankAccount" ADD COLUMN "overdueSettlementFrequency" TEXT NOT NULL DEFAULT '0 3 * * *';
ALTER TABLE "Merchant" ADD COLUMN "overdueRemittanceFrequency" TEXT NOT NULL DEFAULT '0 12 * * *';

UPDATE "BankAccount" SET "reconciliationFrequency" = '0 0 * * *'
WHERE "reconciliationFrequency" = '0 0,3,12 * * *';

CREATE TABLE "SettlementSupplementary" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "tag" TEXT NOT NULL,
    "settlementTag" TEXT NOT NULL,
    "balance" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SettlementSupplementary_settlementTag_fkey" FOREIGN KEY ("settlementTag") REFERENCES "Settlement" ("tag") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "SettlementSupplementary_tag_key" ON "SettlementSupplementary"("tag");

CREATE TABLE "OverdueRun" (
    "jobId" TEXT NOT NULL PRIMARY KEY,
    "preliminaryReconciliationTag" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PREPARED',
    "planJson" TEXT NOT NULL,
    "expectedOverdueCount" INTEGER NOT NULL,
    "verifiedAt" DATETIME,
    "completedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "OverdueRun_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "ScheduledJobRun" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "OverdueRun_preliminaryReconciliationTag_fkey" FOREIGN KEY ("preliminaryReconciliationTag") REFERENCES "Reconciliation" ("tag") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "OverdueRun_preliminaryReconciliationTag_key" ON "OverdueRun"("preliminaryReconciliationTag");
