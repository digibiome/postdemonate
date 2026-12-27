-- Donations are removed a year after their campaign period ends. These keep what they came to,
-- so that merchant and charity totals stay the same. Nothing is removed by this migration.
ALTER TABLE "Partnership" ADD COLUMN "removedDonationCount" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Partnership" ADD COLUMN "removedDonationAmount" INTEGER NOT NULL DEFAULT 0;
