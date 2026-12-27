-- Lets people tell their browsers apart. Earlier subscriptions are named when that browser next visits.
ALTER TABLE "PushSubscription" ADD COLUMN "browser" TEXT;
