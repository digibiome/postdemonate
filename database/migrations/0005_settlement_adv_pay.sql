CREATE TABLE "PaymentSchedule" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "tag" TEXT NOT NULL,
    "scheduledJobId" TEXT NOT NULL,
    "trusteeAccountId" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'MYR',
    "amount" INTEGER NOT NULL,
    "count" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PaymentSchedule_trusteeAccountId_fkey" FOREIGN KEY ("trusteeAccountId") REFERENCES "BankAccount" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

ALTER TABLE "Settlement" ADD COLUMN "paymentScheduleTag" TEXT REFERENCES "PaymentSchedule"("tag") ON DELETE SET NULL ON UPDATE CASCADE;

DELETE FROM "RemittanceSettlement"
WHERE "id" NOT IN (
  SELECT MIN("id")
  FROM "RemittanceSettlement"
  GROUP BY "remittanceTag", "settlementTag"
);

CREATE UNIQUE INDEX "PaymentSchedule_tag_key" ON "PaymentSchedule"("tag");
CREATE UNIQUE INDEX "PaymentSchedule_scheduledJobId_key" ON "PaymentSchedule"("scheduledJobId");
CREATE INDEX "Settlement_paymentScheduleTag_idx" ON "Settlement"("paymentScheduleTag");
CREATE UNIQUE INDEX "RemittanceSettlement_remittanceTag_settlementTag_key"
ON "RemittanceSettlement"("remittanceTag", "settlementTag");
