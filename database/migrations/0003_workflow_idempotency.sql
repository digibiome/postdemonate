ALTER TABLE "Credit" ADD COLUMN "simulationKey" TEXT;
ALTER TABLE "Debit" ADD COLUMN "simulationKey" TEXT;

DELETE FROM "CreditReconciliation"
WHERE "id" NOT IN (
  SELECT MIN("id")
  FROM "CreditReconciliation"
  GROUP BY "creditId"
);

DELETE FROM "DebitReconciliation"
WHERE "id" NOT IN (
  SELECT MIN("id")
  FROM "DebitReconciliation"
  GROUP BY "debitId"
);

DELETE FROM "RemittanceSupersession"
WHERE "id" NOT IN (
  SELECT MIN("id")
  FROM "RemittanceSupersession"
  GROUP BY "fromRemittanceTag"
);

CREATE UNIQUE INDEX "Credit_simulationKey_key" ON "Credit"("simulationKey");
CREATE UNIQUE INDEX "Debit_simulationKey_key" ON "Debit"("simulationKey");
CREATE UNIQUE INDEX "CreditReconciliation_creditId_key" ON "CreditReconciliation"("creditId");
CREATE UNIQUE INDEX "DebitReconciliation_debitId_key" ON "DebitReconciliation"("debitId");
CREATE UNIQUE INDEX "RemittanceSupersession_fromRemittanceTag_key"
ON "RemittanceSupersession"("fromRemittanceTag");
