ALTER TABLE "Acknowledgement" ADD COLUMN "scheduledJobId" TEXT;
ALTER TABLE "Remittance" ADD COLUMN "scheduledJobId" TEXT;
ALTER TABLE "BankAccount" ADD COLUMN "lastReconciliationTag" TEXT;
ALTER TABLE "BankAccount" ADD COLUMN "lastReconciliationAt" DATETIME;
ALTER TABLE "Remittance" ADD COLUMN "lastReconciliationTag" TEXT;
ALTER TABLE "Settlement" ADD COLUMN "lastReconciliationTag" TEXT;
ALTER TABLE "Donation" ADD COLUMN "lastReconciliationTag" TEXT;

CREATE TABLE "ScheduledJobRun" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "entityKey" TEXT NOT NULL,
    "scheduledAt" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DISCOVERED',
    "inputJson" TEXT NOT NULL,
    "planJson" TEXT,
    "resultKey" TEXT,
    "failureCount" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "startedAt" DATETIME,
    "verifiedAt" DATETIME,
    "completedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "ReconciliationRun" (
    "jobId" TEXT NOT NULL PRIMARY KEY,
    "reconciliationTag" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PREPARED',
    "planJson" TEXT NOT NULL,
    "expectedMatchedCredits" INTEGER NOT NULL,
    "expectedUnmatchedCredits" INTEGER NOT NULL,
    "expectedMatchedDebits" INTEGER NOT NULL,
    "expectedUnmatchedDebits" INTEGER NOT NULL,
    "verifiedAt" DATETIME,
    "completedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ReconciliationRun_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "ScheduledJobRun" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ReconciliationRun_reconciliationTag_fkey" FOREIGN KEY ("reconciliationTag") REFERENCES "Reconciliation" ("tag") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "Acknowledgement_scheduledJobId_key" ON "Acknowledgement"("scheduledJobId");
CREATE UNIQUE INDEX "Remittance_scheduledJobId_key" ON "Remittance"("scheduledJobId");
CREATE UNIQUE INDEX "ScheduledJobRun_type_entityKey_scheduledAt_key"
ON "ScheduledJobRun"("type", "entityKey", "scheduledAt");
CREATE INDEX "ScheduledJobRun_status_updatedAt_idx"
ON "ScheduledJobRun"("status", "updatedAt");
CREATE UNIQUE INDEX "ReconciliationRun_reconciliationTag_key"
ON "ReconciliationRun"("reconciliationTag");
CREATE INDEX "BankAccount_lastReconciliationTag_idx" ON "BankAccount"("lastReconciliationTag");
CREATE INDEX "Remittance_lastReconciliationTag_idx" ON "Remittance"("lastReconciliationTag");
CREATE INDEX "Settlement_lastReconciliationTag_idx" ON "Settlement"("lastReconciliationTag");
CREATE INDEX "Donation_lastReconciliationTag_idx" ON "Donation"("lastReconciliationTag");
