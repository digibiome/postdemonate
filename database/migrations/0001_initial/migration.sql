-- CreateEnum
CREATE TYPE "AcknowledgementStatus" AS ENUM ('OPEN', 'CLOSED');

-- CreateEnum
CREATE TYPE "AcknowledgementOpenReason" AS ENUM ('BOOTSTRAP', 'SCHEDULED_ROTATION', 'SYSTEM_RECOVERY', 'MANUAL_INTERVENTION');

-- CreateEnum
CREATE TYPE "AcknowledgementCloseReason" AS ENUM ('SCHEDULED_ROTATION', 'SYSTEM_RECOVERY', 'MANUAL_INTERVENTION', 'SUPERSEDED');

-- CreateEnum
CREATE TYPE "ReconciliationType" AS ENUM ('AUTO', 'MANUAL');

-- CreateEnum
CREATE TYPE "BankRecordStatus" AS ENUM ('UNRECONCILED', 'RECONCILED', 'UNMATCHED');

-- CreateEnum
CREATE TYPE "FeaturedCampaignStatus" AS ENUM ('ACTIVE', 'ENDED');

-- CreateEnum
CREATE TYPE "FeaturedCharityStatus" AS ENUM ('ACTIVE', 'ENDED');

-- CreateEnum
CREATE TYPE "DonationStatus" AS ENUM ('ACKNOWLEDGED', 'ISSUED', 'REMITTED', 'DELAYED', 'SCHEDULED', 'PENDING', 'RELEASED');

-- CreateEnum
CREATE TYPE "Currency" AS ENUM ('BTC', 'MYR', 'USD', 'GBP');

-- CreateEnum
CREATE TYPE "FeaturedMerchantStatus" AS ENUM ('ACTIVE', 'ENDED');

-- CreateEnum
CREATE TYPE "OrgType" AS ENUM ('Contractor', 'Charity', 'Trustee', 'Merchant', 'Platform', 'Vendor', 'Distributor', 'Headquarters');

-- CreateEnum
CREATE TYPE "RemittanceOpenReason" AS ENUM ('BOOTSTRAP', 'SCHEDULED_ROTATION', 'SYSTEM_RECOVERY', 'MANUAL_INTERVENTION');

-- CreateEnum
CREATE TYPE "RemittanceCloseReason" AS ENUM ('SCHEDULED_ROTATION', 'SYSTEM_RECOVERY', 'MANUAL_INTERVENTION', 'SUPERSEDED');

-- CreateEnum
CREATE TYPE "RemittanceStatus" AS ENUM ('OPEN', 'CLOSED', 'SUPERSEDED', 'ISSUED', 'INCOMPLETE', 'PARTIAL', 'DELAYED', 'RECEIVED');

-- CreateEnum
CREATE TYPE "RemittanceSupersessionReason" AS ENUM ('SYSTEM_RECOVERY', 'RECALCULATION', 'LATE_DATA', 'SOURCE_CORRECTION', 'SCOPE_CHANGE', 'DUPLICATE_ISSUANCE', 'COMPLIANCE_ADJUSTMENT', 'MANUAL_OVERRIDE');

-- CreateEnum
CREATE TYPE "ScheduledJobType" AS ENUM ('ACKNOWLEDGEMENT_ROTATION', 'REMITTANCE_ISSUANCE', 'REMITTANCE_SIMULATION', 'RECONCILIATION', 'REMITTANCE_OVERDUE_COLLECTION', 'SETTLEMENT_ISSUANCE', 'SETTLEMENT_SIMULATION', 'SETTLEMENT_OVERDUE_SETTLEMENT');

-- CreateEnum
CREATE TYPE "ScheduledJobStatus" AS ENUM ('DISCOVERED', 'PREPARED', 'RUNNING', 'VERIFYING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "ReconciliationRunStatus" AS ENUM ('PREPARED', 'RECORDING_CREDITS', 'RECORDING_DEBITS', 'UPDATING_ADVICES', 'VERIFYING', 'COMPLETED');

-- CreateEnum
CREATE TYPE "OverdueRunStatus" AS ENUM ('PREPARED', 'PRELIMINARY_RECONCILIATION', 'MARKING_OVERDUE', 'VERIFYING', 'COMPLETED');

-- CreateEnum
CREATE TYPE "SettlementStatus" AS ENUM ('SCHEDULED', 'INCOMPLETE', 'PARTIAL', 'PENDING', 'RELEASED');

-- CreateEnum
CREATE TYPE "TrackingStatus" AS ENUM ('TRACKING', 'REMITTED', 'DELAYED', 'RELEASED', 'PENDING');

-- CreateTable
CREATE TABLE "Acknowledgement" (
    "id" SERIAL NOT NULL,
    "tag" TEXT NOT NULL,
    "scheduledJobId" TEXT,
    "partnershipId" INTEGER NOT NULL,
    "remittanceTag" TEXT NOT NULL,
    "amount" INTEGER NOT NULL DEFAULT 0,
    "count" INTEGER NOT NULL DEFAULT 0,
    "closedBy" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "closedAt" TIMESTAMP(3),
    "status" "AcknowledgementStatus" NOT NULL DEFAULT 'OPEN',
    "openReason" "AcknowledgementOpenReason" NOT NULL DEFAULT 'SCHEDULED_ROTATION',
    "closeReason" "AcknowledgementCloseReason" NOT NULL DEFAULT 'SCHEDULED_ROTATION',

    CONSTRAINT "Acknowledgement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "userId" TEXT NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMP(3),
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "scope" TEXT,
    "password" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Verification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3),

    CONSTRAINT "Verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BankAccount" (
    "id" SERIAL NOT NULL,
    "orgId" INTEGER NOT NULL,
    "reconciliationType" "ReconciliationType" NOT NULL DEFAULT 'AUTO',
    "reconciliationFrequency" TEXT NOT NULL DEFAULT '0 0 * * *',
    "settlementAdviceFrequency" TEXT NOT NULL DEFAULT '0 1 * * *',
    "overdueSettlementFrequency" TEXT NOT NULL DEFAULT '0 3 * * *',
    "tag" TEXT NOT NULL,
    "balance" INTEGER NOT NULL DEFAULT 0,
    "lastReconciledAt" TIMESTAMP(3) NOT NULL,
    "lastReconciliationTag" TEXT,
    "lastReconciliationAt" TIMESTAMP(3),

    CONSTRAINT "BankAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Credit" (
    "id" SERIAL NOT NULL,
    "bankAccountId" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "status" "BankRecordStatus" NOT NULL DEFAULT 'UNRECONCILED',
    "matchAttemptCount" INTEGER NOT NULL DEFAULT 0,
    "detailOne" TEXT,
    "detailTwo" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "simulationKey" TEXT,

    CONSTRAINT "Credit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Debit" (
    "id" SERIAL NOT NULL,
    "bankAccountId" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "status" "BankRecordStatus" NOT NULL DEFAULT 'UNRECONCILED',
    "matchAttemptCount" INTEGER NOT NULL DEFAULT 0,
    "detailOne" TEXT,
    "detailTwo" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "simulationKey" TEXT,

    CONSTRAINT "Debit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reconciliation" (
    "id" SERIAL NOT NULL,
    "tag" TEXT NOT NULL,
    "bankAccountId" INTEGER NOT NULL,
    "reconciledRecords" INTEGER NOT NULL,
    "unreconciledRecords" INTEGER NOT NULL,
    "openingBalance" INTEGER NOT NULL,
    "closingBalance" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Reconciliation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CreditReconciliation" (
    "id" SERIAL NOT NULL,
    "creditId" INTEGER NOT NULL,
    "reconciliationTag" TEXT NOT NULL,
    "remittanceTag" TEXT NOT NULL,
    "note" TEXT,

    CONSTRAINT "CreditReconciliation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DebitReconciliation" (
    "id" SERIAL NOT NULL,
    "debitId" INTEGER NOT NULL,
    "reconciliationTag" TEXT NOT NULL,
    "settlementTag" TEXT NOT NULL,
    "note" TEXT,

    CONSTRAINT "DebitReconciliation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Campaign" (
    "id" SERIAL NOT NULL,
    "charityId" INTEGER NOT NULL,
    "tag" TEXT,
    "name" TEXT,
    "slug" TEXT,
    "summary" TEXT,
    "about" TEXT,
    "message" TEXT,
    "url" TEXT,
    "cta" TEXT,
    "progress" INTEGER NOT NULL DEFAULT 0,
    "target" INTEGER,
    "count" INTEGER NOT NULL DEFAULT 0,
    "launchedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeaturedCampaign" (
    "id" SERIAL NOT NULL,
    "serviceId" INTEGER NOT NULL,
    "campaignId" INTEGER NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3) NOT NULL,
    "status" "FeaturedCampaignStatus" NOT NULL DEFAULT 'ACTIVE',

    CONSTRAINT "FeaturedCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Charity" (
    "id" INTEGER NOT NULL,
    "distributorId" INTEGER NOT NULL,
    "tag" TEXT,
    "name" TEXT,
    "slug" TEXT,
    "summary" TEXT,
    "about" TEXT,
    "url" TEXT,
    "donationReceived" INTEGER NOT NULL DEFAULT 0,
    "donationCount" INTEGER NOT NULL DEFAULT 0,
    "settlementBalance" INTEGER NOT NULL DEFAULT 0,
    "settlementDue" TEXT NOT NULL DEFAULT '0 2 * * *',
    "settlementAdviceCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Charity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeaturedCharity" (
    "id" SERIAL NOT NULL,
    "serviceId" INTEGER NOT NULL,
    "charityId" INTEGER NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3) NOT NULL,
    "status" "FeaturedCharityStatus" NOT NULL DEFAULT 'ACTIVE',

    CONSTRAINT "FeaturedCharity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Contractor" (
    "id" INTEGER NOT NULL,

    CONSTRAINT "Contractor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Contract" (
    "id" SERIAL NOT NULL,
    "contractorId" INTEGER NOT NULL,
    "orgId" INTEGER NOT NULL,

    CONSTRAINT "Contract_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DemoJourney" (
    "key" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "receipt" TEXT NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'MYR',
    "defaultAmount" INTEGER NOT NULL,
    "partnershipId" INTEGER NOT NULL,
    "pointId" INTEGER NOT NULL,

    CONSTRAINT "DemoJourney_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "Distributor" (
    "id" INTEGER NOT NULL,
    "headquartersId" INTEGER NOT NULL,

    CONSTRAINT "Distributor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Donation" (
    "id" SERIAL NOT NULL,
    "tag" TEXT NOT NULL,
    "partnershipId" INTEGER NOT NULL,
    "pointId" INTEGER NOT NULL,
    "acknowledgementTag" TEXT NOT NULL,
    "settlementTag" TEXT,
    "currency" "Currency" NOT NULL DEFAULT 'MYR',
    "amount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "issuedAt" TIMESTAMP(3),
    "dueRemit" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "remittedAt" TIMESTAMP(3),
    "dueRelease" TIMESTAMP(3) NOT NULL,
    "releasedAt" TIMESTAMP(3),
    "status" "DonationStatus" NOT NULL DEFAULT 'ACKNOWLEDGED',
    "lastReconciliationTag" TEXT,

    CONSTRAINT "Donation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Headquarters" (
    "id" INTEGER NOT NULL,

    CONSTRAINT "Headquarters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Integration" (
    "id" SERIAL NOT NULL,
    "serviceId" INTEGER NOT NULL,
    "platformId" INTEGER NOT NULL,
    "merchantId" INTEGER NOT NULL,

    CONSTRAINT "Integration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Merchant" (
    "id" INTEGER NOT NULL,
    "distributorId" INTEGER NOT NULL,
    "tag" TEXT NOT NULL,
    "acknowledgementFrequency" TEXT NOT NULL DEFAULT '0 * * * *',
    "remittanceAdviceFrequency" TEXT NOT NULL DEFAULT '0 11 * * *',
    "overdueRemittanceFrequency" TEXT NOT NULL DEFAULT '0 12 * * *',
    "remittanceDue" TEXT NOT NULL DEFAULT '30 11 * * *',
    "name" TEXT,
    "slug" TEXT,
    "summary" TEXT,
    "about" TEXT,
    "url" TEXT,
    "donationCollected" INTEGER NOT NULL DEFAULT 0,
    "donationCount" INTEGER NOT NULL DEFAULT 0,
    "acknowledgementCount" INTEGER NOT NULL DEFAULT 0,
    "remittanceBalance" INTEGER NOT NULL DEFAULT 0,
    "remittanceAdviceCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Merchant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Site" (
    "id" SERIAL NOT NULL,
    "merchantId" INTEGER NOT NULL,
    "tag" TEXT,
    "name" TEXT,

    CONSTRAINT "Site_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Point" (
    "id" SERIAL NOT NULL,
    "siteId" INTEGER NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'MYR',
    "tag" INTEGER,

    CONSTRAINT "Point_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FeaturedMerchant" (
    "id" SERIAL NOT NULL,
    "serviceId" INTEGER NOT NULL,
    "merchantId" INTEGER NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3) NOT NULL,
    "status" "FeaturedMerchantStatus" NOT NULL DEFAULT 'ACTIVE',

    CONSTRAINT "FeaturedMerchant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Org" (
    "id" SERIAL NOT NULL,
    "type" "OrgType" NOT NULL DEFAULT 'Contractor',

    CONSTRAINT "Org_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Partnership" (
    "id" SERIAL NOT NULL,
    "serviceId" INTEGER NOT NULL,
    "campaignId" INTEGER NOT NULL,
    "merchantId" INTEGER NOT NULL,
    "message" TEXT,
    "url" TEXT,
    "cta" TEXT,

    CONSTRAINT "Partnership_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Platform" (
    "id" INTEGER NOT NULL,
    "distributorId" INTEGER NOT NULL,

    CONSTRAINT "Platform_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Remittance" (
    "id" SERIAL NOT NULL,
    "tag" TEXT NOT NULL,
    "scheduledJobId" TEXT,
    "merchantId" INTEGER NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'MYR',
    "amount" INTEGER NOT NULL DEFAULT 0,
    "balance" INTEGER NOT NULL DEFAULT 0,
    "count" INTEGER NOT NULL DEFAULT 0,
    "closedBy" TIMESTAMP(3) NOT NULL,
    "dueBy" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "closedAt" TIMESTAMP(3),
    "issuedAt" TIMESTAMP(3),
    "receivedAt" TIMESTAMP(3),
    "status" "RemittanceStatus" NOT NULL DEFAULT 'OPEN',
    "openReason" "RemittanceOpenReason" NOT NULL DEFAULT 'SCHEDULED_ROTATION',
    "closeReason" "RemittanceCloseReason",
    "lastReconciliationTag" TEXT,

    CONSTRAINT "Remittance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RemittanceSettlement" (
    "id" SERIAL NOT NULL,
    "remittanceTag" TEXT NOT NULL,
    "settlementTag" TEXT NOT NULL,

    CONSTRAINT "RemittanceSettlement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RemittanceSimulation" (
    "id" INTEGER NOT NULL,
    "remittanceFrequency" TEXT NOT NULL DEFAULT '30 11 * * *',

    CONSTRAINT "RemittanceSimulation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RemittanceSupersession" (
    "id" SERIAL NOT NULL,
    "fromRemittanceTag" TEXT NOT NULL,
    "toRemittanceTag" TEXT NOT NULL,
    "reason" "RemittanceSupersessionReason" NOT NULL DEFAULT 'SYSTEM_RECOVERY',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RemittanceSupersession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RemittanceSupplementary" (
    "id" SERIAL NOT NULL,
    "tag" TEXT NOT NULL,
    "remittanceTag" TEXT NOT NULL,
    "balance" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RemittanceSupplementary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduledJobRun" (
    "id" TEXT NOT NULL,
    "type" "ScheduledJobType" NOT NULL,
    "entityKey" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "status" "ScheduledJobStatus" NOT NULL DEFAULT 'DISCOVERED',
    "inputJson" TEXT NOT NULL,
    "planJson" TEXT,
    "resultKey" TEXT,
    "failureCount" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "startedAt" TIMESTAMP(3),
    "verifiedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScheduledJobRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReconciliationRun" (
    "jobId" TEXT NOT NULL,
    "reconciliationTag" TEXT NOT NULL,
    "status" "ReconciliationRunStatus" NOT NULL DEFAULT 'PREPARED',
    "planJson" TEXT NOT NULL,
    "expectedMatchedCredits" INTEGER NOT NULL,
    "expectedUnmatchedCredits" INTEGER NOT NULL,
    "expectedMatchedDebits" INTEGER NOT NULL,
    "expectedUnmatchedDebits" INTEGER NOT NULL,
    "verifiedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReconciliationRun_pkey" PRIMARY KEY ("jobId")
);

-- CreateTable
CREATE TABLE "OverdueRun" (
    "jobId" TEXT NOT NULL,
    "preliminaryReconciliationTag" TEXT NOT NULL,
    "status" "OverdueRunStatus" NOT NULL DEFAULT 'PREPARED',
    "planJson" TEXT NOT NULL,
    "expectedOverdueCount" INTEGER NOT NULL,
    "verifiedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "OverdueRun_pkey" PRIMARY KEY ("jobId")
);

-- CreateTable
CREATE TABLE "Service" (
    "id" SERIAL NOT NULL,
    "distributorId" INTEGER NOT NULL,
    "vendorId" INTEGER NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'MYR',
    "tag" TEXT NOT NULL,
    "tagVersion" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Service_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentSchedule" (
    "id" SERIAL NOT NULL,
    "tag" TEXT NOT NULL,
    "scheduledJobId" TEXT NOT NULL,
    "trusteeAccountId" INTEGER NOT NULL,
    "currency" "Currency" NOT NULL DEFAULT 'MYR',
    "amount" INTEGER NOT NULL,
    "count" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PaymentSchedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Settlement" (
    "id" SERIAL NOT NULL,
    "tag" TEXT NOT NULL,
    "trusteeAccountId" INTEGER NOT NULL,
    "charityId" INTEGER NOT NULL,
    "paymentScheduleTag" TEXT,
    "currency" "Currency" NOT NULL DEFAULT 'MYR',
    "amount" INTEGER NOT NULL,
    "balance" INTEGER NOT NULL,
    "count" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dueBy" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "releasedAt" TIMESTAMP(3),
    "status" "SettlementStatus" NOT NULL DEFAULT 'SCHEDULED',
    "lastReconciliationTag" TEXT,

    CONSTRAINT "Settlement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SettlementSupplementary" (
    "id" SERIAL NOT NULL,
    "tag" TEXT NOT NULL,
    "settlementTag" TEXT NOT NULL,
    "balance" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SettlementSupplementary_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SettlementSimulation" (
    "id" INTEGER NOT NULL,
    "settlementFrequency" TEXT NOT NULL DEFAULT '0 2 * * *',

    CONSTRAINT "SettlementSimulation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrackerProfile" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "serviceId" INTEGER NOT NULL,
    "whatsappNotificationsEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrackerProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tracking" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "donationTag" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "TrackingStatus" NOT NULL DEFAULT 'TRACKING',
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Kuala_Lumpur',

    CONSTRAINT "Tracking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Trustee" (
    "id" INTEGER NOT NULL,
    "distributorId" INTEGER NOT NULL,

    CONSTRAINT "Trustee_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Trusteeship" (
    "id" SERIAL NOT NULL,
    "serviceId" INTEGER NOT NULL,
    "trusteeId" INTEGER NOT NULL,
    "bankAccountId" INTEGER,

    CONSTRAINT "Trusteeship_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL,
    "image" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "phoneCallingCode" TEXT,
    "phoneNumber" TEXT,
    "phoneNumberVerified" BOOLEAN,
    "isAnonymous" BOOLEAN DEFAULT false,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Profile" (
    "id" SERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "orgId" INTEGER NOT NULL,

    CONSTRAINT "Profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vendor" (
    "id" INTEGER NOT NULL,
    "distributorId" INTEGER NOT NULL,

    CONSTRAINT "Vendor_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Acknowledgement_tag_key" ON "Acknowledgement"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "Acknowledgement_scheduledJobId_key" ON "Acknowledgement"("scheduledJobId");

-- CreateIndex
CREATE UNIQUE INDEX "Session_token_key" ON "Session"("token");

-- CreateIndex
CREATE UNIQUE INDEX "BankAccount_tag_key" ON "BankAccount"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "Credit_simulationKey_key" ON "Credit"("simulationKey");

-- CreateIndex
CREATE UNIQUE INDEX "Debit_simulationKey_key" ON "Debit"("simulationKey");

-- CreateIndex
CREATE UNIQUE INDEX "Reconciliation_tag_key" ON "Reconciliation"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "CreditReconciliation_creditId_key" ON "CreditReconciliation"("creditId");

-- CreateIndex
CREATE UNIQUE INDEX "DebitReconciliation_debitId_key" ON "DebitReconciliation"("debitId");

-- CreateIndex
CREATE UNIQUE INDEX "Campaign_slug_key" ON "Campaign"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Charity_slug_key" ON "Charity"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "DemoJourney_position_key" ON "DemoJourney"("position");

-- CreateIndex
CREATE UNIQUE INDEX "DemoJourney_partnershipId_pointId_key" ON "DemoJourney"("partnershipId", "pointId");

-- CreateIndex
CREATE UNIQUE INDEX "Donation_tag_key" ON "Donation"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "Merchant_slug_key" ON "Merchant"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Remittance_tag_key" ON "Remittance"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "Remittance_scheduledJobId_key" ON "Remittance"("scheduledJobId");

-- CreateIndex
CREATE UNIQUE INDEX "RemittanceSettlement_remittanceTag_settlementTag_key" ON "RemittanceSettlement"("remittanceTag", "settlementTag");

-- CreateIndex
CREATE UNIQUE INDEX "RemittanceSupersession_fromRemittanceTag_key" ON "RemittanceSupersession"("fromRemittanceTag");

-- CreateIndex
CREATE UNIQUE INDEX "RemittanceSupplementary_tag_key" ON "RemittanceSupplementary"("tag");

-- CreateIndex
CREATE INDEX "ScheduledJobRun_status_updatedAt_idx" ON "ScheduledJobRun"("status", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "ScheduledJobRun_type_entityKey_scheduledAt_key" ON "ScheduledJobRun"("type", "entityKey", "scheduledAt");

-- CreateIndex
CREATE UNIQUE INDEX "ReconciliationRun_reconciliationTag_key" ON "ReconciliationRun"("reconciliationTag");

-- CreateIndex
CREATE UNIQUE INDEX "OverdueRun_preliminaryReconciliationTag_key" ON "OverdueRun"("preliminaryReconciliationTag");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentSchedule_tag_key" ON "PaymentSchedule"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "PaymentSchedule_scheduledJobId_key" ON "PaymentSchedule"("scheduledJobId");

-- CreateIndex
CREATE UNIQUE INDEX "Settlement_tag_key" ON "Settlement"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "SettlementSupplementary_tag_key" ON "SettlementSupplementary"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "TrackerProfile_userId_serviceId_key" ON "TrackerProfile"("userId", "serviceId");

-- CreateIndex
CREATE UNIQUE INDEX "Tracking_userId_donationTag_key" ON "Tracking"("userId", "donationTag");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_phoneNumber_isAnonymous_key" ON "User"("phoneNumber", "isAnonymous");

-- AddForeignKey
ALTER TABLE "Acknowledgement" ADD CONSTRAINT "Acknowledgement_partnershipId_fkey" FOREIGN KEY ("partnershipId") REFERENCES "Partnership"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Acknowledgement" ADD CONSTRAINT "Acknowledgement_remittanceTag_fkey" FOREIGN KEY ("remittanceTag") REFERENCES "Remittance"("tag") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Account" ADD CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankAccount" ADD CONSTRAINT "BankAccount_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Org"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Credit" ADD CONSTRAINT "Credit_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Debit" ADD CONSTRAINT "Debit_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reconciliation" ADD CONSTRAINT "Reconciliation_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditReconciliation" ADD CONSTRAINT "CreditReconciliation_creditId_fkey" FOREIGN KEY ("creditId") REFERENCES "Credit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditReconciliation" ADD CONSTRAINT "CreditReconciliation_reconciliationTag_fkey" FOREIGN KEY ("reconciliationTag") REFERENCES "Reconciliation"("tag") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CreditReconciliation" ADD CONSTRAINT "CreditReconciliation_remittanceTag_fkey" FOREIGN KEY ("remittanceTag") REFERENCES "Remittance"("tag") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DebitReconciliation" ADD CONSTRAINT "DebitReconciliation_debitId_fkey" FOREIGN KEY ("debitId") REFERENCES "Debit"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DebitReconciliation" ADD CONSTRAINT "DebitReconciliation_reconciliationTag_fkey" FOREIGN KEY ("reconciliationTag") REFERENCES "Reconciliation"("tag") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DebitReconciliation" ADD CONSTRAINT "DebitReconciliation_settlementTag_fkey" FOREIGN KEY ("settlementTag") REFERENCES "Settlement"("tag") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_charityId_fkey" FOREIGN KEY ("charityId") REFERENCES "Charity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeaturedCampaign" ADD CONSTRAINT "FeaturedCampaign_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeaturedCampaign" ADD CONSTRAINT "FeaturedCampaign_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Charity" ADD CONSTRAINT "Charity_id_fkey" FOREIGN KEY ("id") REFERENCES "Org"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Charity" ADD CONSTRAINT "Charity_distributorId_fkey" FOREIGN KEY ("distributorId") REFERENCES "Distributor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeaturedCharity" ADD CONSTRAINT "FeaturedCharity_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeaturedCharity" ADD CONSTRAINT "FeaturedCharity_charityId_fkey" FOREIGN KEY ("charityId") REFERENCES "Charity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contractor" ADD CONSTRAINT "Contractor_id_fkey" FOREIGN KEY ("id") REFERENCES "Org"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_contractorId_fkey" FOREIGN KEY ("contractorId") REFERENCES "Contractor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Org"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DemoJourney" ADD CONSTRAINT "DemoJourney_partnershipId_fkey" FOREIGN KEY ("partnershipId") REFERENCES "Partnership"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DemoJourney" ADD CONSTRAINT "DemoJourney_pointId_fkey" FOREIGN KEY ("pointId") REFERENCES "Point"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Distributor" ADD CONSTRAINT "Distributor_id_fkey" FOREIGN KEY ("id") REFERENCES "Org"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Distributor" ADD CONSTRAINT "Distributor_headquartersId_fkey" FOREIGN KEY ("headquartersId") REFERENCES "Headquarters"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Donation" ADD CONSTRAINT "Donation_partnershipId_fkey" FOREIGN KEY ("partnershipId") REFERENCES "Partnership"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Donation" ADD CONSTRAINT "Donation_pointId_fkey" FOREIGN KEY ("pointId") REFERENCES "Point"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Donation" ADD CONSTRAINT "Donation_acknowledgementTag_fkey" FOREIGN KEY ("acknowledgementTag") REFERENCES "Acknowledgement"("tag") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Donation" ADD CONSTRAINT "Donation_settlementTag_fkey" FOREIGN KEY ("settlementTag") REFERENCES "Settlement"("tag") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Headquarters" ADD CONSTRAINT "Headquarters_id_fkey" FOREIGN KEY ("id") REFERENCES "Org"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Integration" ADD CONSTRAINT "Integration_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Integration" ADD CONSTRAINT "Integration_platformId_fkey" FOREIGN KEY ("platformId") REFERENCES "Platform"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Integration" ADD CONSTRAINT "Integration_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "Merchant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Merchant" ADD CONSTRAINT "Merchant_id_fkey" FOREIGN KEY ("id") REFERENCES "Org"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Merchant" ADD CONSTRAINT "Merchant_distributorId_fkey" FOREIGN KEY ("distributorId") REFERENCES "Distributor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Site" ADD CONSTRAINT "Site_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "Merchant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Point" ADD CONSTRAINT "Point_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeaturedMerchant" ADD CONSTRAINT "FeaturedMerchant_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FeaturedMerchant" ADD CONSTRAINT "FeaturedMerchant_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "Merchant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Partnership" ADD CONSTRAINT "Partnership_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Partnership" ADD CONSTRAINT "Partnership_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Partnership" ADD CONSTRAINT "Partnership_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "Merchant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Platform" ADD CONSTRAINT "Platform_id_fkey" FOREIGN KEY ("id") REFERENCES "Org"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Platform" ADD CONSTRAINT "Platform_distributorId_fkey" FOREIGN KEY ("distributorId") REFERENCES "Distributor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Remittance" ADD CONSTRAINT "Remittance_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "Merchant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RemittanceSettlement" ADD CONSTRAINT "RemittanceSettlement_remittanceTag_fkey" FOREIGN KEY ("remittanceTag") REFERENCES "Remittance"("tag") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RemittanceSettlement" ADD CONSTRAINT "RemittanceSettlement_settlementTag_fkey" FOREIGN KEY ("settlementTag") REFERENCES "Settlement"("tag") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RemittanceSimulation" ADD CONSTRAINT "RemittanceSimulation_id_fkey" FOREIGN KEY ("id") REFERENCES "Merchant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RemittanceSupersession" ADD CONSTRAINT "RemittanceSupersession_fromRemittanceTag_fkey" FOREIGN KEY ("fromRemittanceTag") REFERENCES "Remittance"("tag") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RemittanceSupersession" ADD CONSTRAINT "RemittanceSupersession_toRemittanceTag_fkey" FOREIGN KEY ("toRemittanceTag") REFERENCES "Remittance"("tag") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RemittanceSupplementary" ADD CONSTRAINT "RemittanceSupplementary_remittanceTag_fkey" FOREIGN KEY ("remittanceTag") REFERENCES "Remittance"("tag") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReconciliationRun" ADD CONSTRAINT "ReconciliationRun_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "ScheduledJobRun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReconciliationRun" ADD CONSTRAINT "ReconciliationRun_reconciliationTag_fkey" FOREIGN KEY ("reconciliationTag") REFERENCES "Reconciliation"("tag") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OverdueRun" ADD CONSTRAINT "OverdueRun_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "ScheduledJobRun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OverdueRun" ADD CONSTRAINT "OverdueRun_preliminaryReconciliationTag_fkey" FOREIGN KEY ("preliminaryReconciliationTag") REFERENCES "Reconciliation"("tag") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Service" ADD CONSTRAINT "Service_distributorId_fkey" FOREIGN KEY ("distributorId") REFERENCES "Distributor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Service" ADD CONSTRAINT "Service_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentSchedule" ADD CONSTRAINT "PaymentSchedule_trusteeAccountId_fkey" FOREIGN KEY ("trusteeAccountId") REFERENCES "BankAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Settlement" ADD CONSTRAINT "Settlement_trusteeAccountId_fkey" FOREIGN KEY ("trusteeAccountId") REFERENCES "BankAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Settlement" ADD CONSTRAINT "Settlement_charityId_fkey" FOREIGN KEY ("charityId") REFERENCES "Charity"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Settlement" ADD CONSTRAINT "Settlement_paymentScheduleTag_fkey" FOREIGN KEY ("paymentScheduleTag") REFERENCES "PaymentSchedule"("tag") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SettlementSupplementary" ADD CONSTRAINT "SettlementSupplementary_settlementTag_fkey" FOREIGN KEY ("settlementTag") REFERENCES "Settlement"("tag") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SettlementSimulation" ADD CONSTRAINT "SettlementSimulation_id_fkey" FOREIGN KEY ("id") REFERENCES "BankAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackerProfile" ADD CONSTRAINT "TrackerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrackerProfile" ADD CONSTRAINT "TrackerProfile_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tracking" ADD CONSTRAINT "Tracking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Tracking" ADD CONSTRAINT "Tracking_donationTag_fkey" FOREIGN KEY ("donationTag") REFERENCES "Donation"("tag") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trustee" ADD CONSTRAINT "Trustee_id_fkey" FOREIGN KEY ("id") REFERENCES "Org"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trustee" ADD CONSTRAINT "Trustee_distributorId_fkey" FOREIGN KEY ("distributorId") REFERENCES "Distributor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trusteeship" ADD CONSTRAINT "Trusteeship_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trusteeship" ADD CONSTRAINT "Trusteeship_trusteeId_fkey" FOREIGN KEY ("trusteeId") REFERENCES "Trustee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Trusteeship" ADD CONSTRAINT "Trusteeship_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Profile" ADD CONSTRAINT "Profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Profile" ADD CONSTRAINT "Profile_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Org"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vendor" ADD CONSTRAINT "Vendor_id_fkey" FOREIGN KEY ("id") REFERENCES "Org"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Vendor" ADD CONSTRAINT "Vendor_distributorId_fkey" FOREIGN KEY ("distributorId") REFERENCES "Distributor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

