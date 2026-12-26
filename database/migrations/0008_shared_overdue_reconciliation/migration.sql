-- Overdue collection jobs of one minute now share a reconciliation. This only removes a
-- constraint, so the previous release keeps working during a deploy.
DROP INDEX "OverdueRun_preliminaryReconciliationTag_key";
CREATE INDEX "OverdueRun_preliminaryReconciliationTag_idx" ON "OverdueRun"("preliminaryReconciliationTag");
