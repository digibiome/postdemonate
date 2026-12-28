-- Whether scheduled jobs run, as staff last chose on /ground. Null until someone chooses: then
-- they run on the live demo and not on previews.
ALTER TABLE "SchedulerState" ADD COLUMN "jobsOn" BOOLEAN;
ALTER TABLE "SchedulerState" ADD COLUMN "jobsSwitchedAt" TIMESTAMP(3);
