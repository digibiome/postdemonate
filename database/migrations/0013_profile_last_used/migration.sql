-- When a profile was last used, so that unused ones can be deleted.
ALTER TABLE "User" ADD COLUMN "lastUsedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Existing profiles start from their latest known activity. GREATEST ignores nulls.
UPDATE "User" SET "lastUsedAt" = GREATEST(
  "createdAt",
  "updatedAt",
  (SELECT MAX("updatedAt") FROM "Session" WHERE "userId" = "User"."id"),
  (SELECT MAX("createdAt") FROM "Tracking" WHERE "userId" = "User"."id"),
  (SELECT MAX("createdAt") FROM "PushSubscription" WHERE "userId" = "User"."id")
);

CREATE INDEX "User_lastUsedAt_idx" ON "User"("lastUsedAt");
