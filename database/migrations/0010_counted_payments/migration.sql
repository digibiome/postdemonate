-- Marks when the account balance first included a payment. The columns are nullable, so the
-- previous release keeps working during a deploy.
ALTER TABLE "Credit" ADD COLUMN "countedAt" TIMESTAMP(3);
ALTER TABLE "Debit" ADD COLUMN "countedAt" TIMESTAMP(3);

-- Every payment that has been matched, retried or given up on is already in the balance.
UPDATE "Credit" SET "countedAt" = "updatedAt" WHERE "status" <> 'UNRECONCILED' OR "matchAttemptCount" > 0;
UPDATE "Debit" SET "countedAt" = "updatedAt" WHERE "status" <> 'UNRECONCILED' OR "matchAttemptCount" > 0;
