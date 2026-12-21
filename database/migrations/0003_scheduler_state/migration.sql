-- CreateTable
CREATE TABLE "SchedulerState" (
    "id" TEXT NOT NULL,
    "logicalScheduledAt" TIMESTAMP(3) NOT NULL,
    "reason" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SchedulerState_pkey" PRIMARY KEY ("id")
);

