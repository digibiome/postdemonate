-- CreateTable
CREATE TABLE "Acknowledgement" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "tag" TEXT NOT NULL,
    "partnershipId" INTEGER NOT NULL,
    "remittanceTag" TEXT NOT NULL,
    "amount" INTEGER NOT NULL DEFAULT 0,
    "count" INTEGER NOT NULL DEFAULT 0,
    "closedBy" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "closedAt" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "openReason" TEXT NOT NULL DEFAULT 'SCHEDULED_ROTATION',
    "closeReason" TEXT NOT NULL DEFAULT 'SCHEDULED_ROTATION',
    CONSTRAINT "Acknowledgement_partnershipId_fkey" FOREIGN KEY ("partnershipId") REFERENCES "Partnership" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Acknowledgement_remittanceTag_fkey" FOREIGN KEY ("remittanceTag") REFERENCES "Remittance" ("tag") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "expiresAt" DATETIME NOT NULL,
    "token" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "userId" TEXT NOT NULL,
    CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Account" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" DATETIME,
    "refreshTokenExpiresAt" DATETIME,
    "scope" TEXT,
    "password" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Verification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME,
    "updatedAt" DATETIME
);

-- CreateTable
CREATE TABLE "BankAccount" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "orgId" INTEGER NOT NULL,
    "reconciliationType" TEXT NOT NULL DEFAULT 'AUTO',
    "reconciliationFrequency" TEXT NOT NULL DEFAULT '0 0,3,12 * * *',
    "settlementAdviceFrequency" TEXT NOT NULL DEFAULT '0 1 * * *',
    "tag" TEXT NOT NULL,
    "balance" INTEGER NOT NULL DEFAULT 0,
    "lastReconciledAt" DATETIME NOT NULL,
    CONSTRAINT "BankAccount_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Org" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Credit" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "bankAccountId" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'UNRECONCILED',
    "detailOne" TEXT,
    "detailTwo" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "note" TEXT,
    CONSTRAINT "Credit_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Debit" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "bankAccountId" INTEGER NOT NULL,
    "amount" INTEGER NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'UNRECONCILED',
    "detailOne" TEXT,
    "detailTwo" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "note" TEXT,
    CONSTRAINT "Debit_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Reconciliation" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "tag" TEXT NOT NULL,
    "bankAccountId" INTEGER NOT NULL,
    "reconciledRecords" INTEGER NOT NULL,
    "unreconciledRecords" INTEGER NOT NULL,
    "openingBalance" INTEGER NOT NULL,
    "closingBalance" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Reconciliation_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CreditReconciliation" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "creditId" INTEGER NOT NULL,
    "reconciliationTag" TEXT NOT NULL,
    "remittanceTag" TEXT NOT NULL,
    "note" TEXT,
    CONSTRAINT "CreditReconciliation_creditId_fkey" FOREIGN KEY ("creditId") REFERENCES "Credit" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "CreditReconciliation_reconciliationTag_fkey" FOREIGN KEY ("reconciliationTag") REFERENCES "Reconciliation" ("tag") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "CreditReconciliation_remittanceTag_fkey" FOREIGN KEY ("remittanceTag") REFERENCES "Remittance" ("tag") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DebitReconciliation" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "debitId" INTEGER NOT NULL,
    "reconciliationTag" TEXT NOT NULL,
    "settlementTag" TEXT NOT NULL,
    "note" TEXT,
    CONSTRAINT "DebitReconciliation_debitId_fkey" FOREIGN KEY ("debitId") REFERENCES "Debit" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "DebitReconciliation_reconciliationTag_fkey" FOREIGN KEY ("reconciliationTag") REFERENCES "Reconciliation" ("tag") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "DebitReconciliation_settlementTag_fkey" FOREIGN KEY ("settlementTag") REFERENCES "Settlement" ("tag") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Campaign" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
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
    "launchedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" DATETIME NOT NULL,
    CONSTRAINT "Campaign_charityId_fkey" FOREIGN KEY ("charityId") REFERENCES "Charity" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FeaturedCampaign" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "serviceId" INTEGER NOT NULL,
    "campaignId" INTEGER NOT NULL,
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    CONSTRAINT "FeaturedCampaign_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "FeaturedCampaign_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Charity" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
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
    CONSTRAINT "Charity_id_fkey" FOREIGN KEY ("id") REFERENCES "Org" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Charity_distributorId_fkey" FOREIGN KEY ("distributorId") REFERENCES "Distributor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FeaturedCharity" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "serviceId" INTEGER NOT NULL,
    "charityId" INTEGER NOT NULL,
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    CONSTRAINT "FeaturedCharity_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "FeaturedCharity_charityId_fkey" FOREIGN KEY ("charityId") REFERENCES "Charity" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Contractor" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    CONSTRAINT "Contractor_id_fkey" FOREIGN KEY ("id") REFERENCES "Org" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Contract" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "contractorId" INTEGER NOT NULL,
    "orgId" INTEGER NOT NULL,
    CONSTRAINT "Contract_contractorId_fkey" FOREIGN KEY ("contractorId") REFERENCES "Contractor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Contract_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Org" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Distributor" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "headquartersId" INTEGER NOT NULL,
    CONSTRAINT "Distributor_id_fkey" FOREIGN KEY ("id") REFERENCES "Org" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Distributor_headquartersId_fkey" FOREIGN KEY ("headquartersId") REFERENCES "Headquarters" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Donation" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "tag" TEXT NOT NULL,
    "partnershipId" INTEGER NOT NULL,
    "pointId" INTEGER NOT NULL,
    "acknowledgementTag" TEXT NOT NULL,
    "settlementTag" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'MYR',
    "amount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "issuedAt" DATETIME,
    "dueRemit" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "remittedAt" DATETIME,
    "dueRelease" DATETIME NOT NULL,
    "releasedAt" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'ACKNOWLEDGED',
    CONSTRAINT "Donation_partnershipId_fkey" FOREIGN KEY ("partnershipId") REFERENCES "Partnership" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Donation_pointId_fkey" FOREIGN KEY ("pointId") REFERENCES "Point" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Donation_acknowledgementTag_fkey" FOREIGN KEY ("acknowledgementTag") REFERENCES "Acknowledgement" ("tag") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Donation_settlementTag_fkey" FOREIGN KEY ("settlementTag") REFERENCES "Settlement" ("tag") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Headquarters" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    CONSTRAINT "Headquarters_id_fkey" FOREIGN KEY ("id") REFERENCES "Org" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Integration" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "serviceId" INTEGER NOT NULL,
    "platformId" INTEGER NOT NULL,
    "merchantId" INTEGER NOT NULL,
    CONSTRAINT "Integration_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Integration_platformId_fkey" FOREIGN KEY ("platformId") REFERENCES "Platform" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Integration_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "Merchant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Merchant" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "distributorId" INTEGER NOT NULL,
    "tag" TEXT NOT NULL,
    "acknowledgementFrequency" TEXT NOT NULL DEFAULT '0 * * * *',
    "remittanceAdviceFrequency" TEXT NOT NULL DEFAULT '0 11 * * *',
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
    CONSTRAINT "Merchant_id_fkey" FOREIGN KEY ("id") REFERENCES "Org" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Merchant_distributorId_fkey" FOREIGN KEY ("distributorId") REFERENCES "Distributor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Site" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "merchantId" INTEGER NOT NULL,
    "tag" TEXT,
    "name" TEXT,
    CONSTRAINT "Site_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "Merchant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Point" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "siteId" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'MYR',
    "tag" INTEGER,
    CONSTRAINT "Point_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FeaturedMerchant" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "serviceId" INTEGER NOT NULL,
    "merchantId" INTEGER NOT NULL,
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    CONSTRAINT "FeaturedMerchant_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "FeaturedMerchant_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "Merchant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Org" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "type" TEXT NOT NULL DEFAULT 'Contractor'
);

-- CreateTable
CREATE TABLE "Partnership" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "serviceId" INTEGER NOT NULL,
    "campaignId" INTEGER NOT NULL,
    "merchantId" INTEGER NOT NULL,
    "message" TEXT,
    "url" TEXT,
    "cta" TEXT,
    CONSTRAINT "Partnership_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Partnership_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Partnership_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "Merchant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Platform" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "distributorId" INTEGER NOT NULL,
    CONSTRAINT "Platform_id_fkey" FOREIGN KEY ("id") REFERENCES "Org" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Platform_distributorId_fkey" FOREIGN KEY ("distributorId") REFERENCES "Distributor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Remittance" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "tag" TEXT NOT NULL,
    "merchantId" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'MYR',
    "amount" INTEGER NOT NULL DEFAULT 0,
    "balance" INTEGER NOT NULL DEFAULT 0,
    "count" INTEGER NOT NULL DEFAULT 0,
    "closedBy" DATETIME NOT NULL,
    "dueBy" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "closedAt" DATETIME,
    "issuedAt" DATETIME,
    "receivedAt" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "openReason" TEXT NOT NULL DEFAULT 'SCHEDULED_ROTATION',
    "closeReason" TEXT,
    CONSTRAINT "Remittance_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "Merchant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RemittanceSettlement" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "remittanceTag" TEXT NOT NULL,
    "settlementTag" TEXT NOT NULL,
    CONSTRAINT "RemittanceSettlement_remittanceTag_fkey" FOREIGN KEY ("remittanceTag") REFERENCES "Remittance" ("tag") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "RemittanceSettlement_settlementTag_fkey" FOREIGN KEY ("settlementTag") REFERENCES "Settlement" ("tag") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RemittanceSimulation" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "remittanceFrequency" TEXT NOT NULL DEFAULT '30 11 * * *',
    CONSTRAINT "RemittanceSimulation_id_fkey" FOREIGN KEY ("id") REFERENCES "Merchant" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RemittanceSupersession" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "fromRemittanceTag" TEXT NOT NULL,
    "toRemittanceTag" TEXT NOT NULL,
    "reason" TEXT NOT NULL DEFAULT 'SYSTEM_RECOVERY',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RemittanceSupersession_fromRemittanceTag_fkey" FOREIGN KEY ("fromRemittanceTag") REFERENCES "Remittance" ("tag") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "RemittanceSupersession_toRemittanceTag_fkey" FOREIGN KEY ("toRemittanceTag") REFERENCES "Remittance" ("tag") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RemittanceSupplementary" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "tag" TEXT NOT NULL,
    "remittanceTag" TEXT NOT NULL,
    "balance" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "RemittanceSupplementary_remittanceTag_fkey" FOREIGN KEY ("remittanceTag") REFERENCES "Remittance" ("tag") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Service" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "distributorId" INTEGER NOT NULL,
    "vendorId" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'MYR',
    "tag" TEXT NOT NULL,
    "tagVersion" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "Service_distributorId_fkey" FOREIGN KEY ("distributorId") REFERENCES "Distributor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Service_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Settlement" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "tag" TEXT NOT NULL,
    "trusteeAccountId" INTEGER NOT NULL,
    "charityId" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'MYR',
    "amount" INTEGER NOT NULL,
    "balance" INTEGER NOT NULL,
    "count" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dueBy" DATETIME NOT NULL,
    "updatedAt" DATETIME NOT NULL,
    "releasedAt" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
    CONSTRAINT "Settlement_trusteeAccountId_fkey" FOREIGN KEY ("trusteeAccountId") REFERENCES "BankAccount" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Settlement_charityId_fkey" FOREIGN KEY ("charityId") REFERENCES "Charity" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "SettlementSimulation" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "settlementFrequency" TEXT NOT NULL DEFAULT '0 2 * * *',
    CONSTRAINT "SettlementSimulation_id_fkey" FOREIGN KEY ("id") REFERENCES "BankAccount" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Tracking" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" TEXT NOT NULL,
    "donationTag" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'TRACKING',
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Kuala_Lumpur',
    CONSTRAINT "Tracking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Tracking_donationTag_fkey" FOREIGN KEY ("donationTag") REFERENCES "Donation" ("tag") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Trustee" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "distributorId" INTEGER NOT NULL,
    CONSTRAINT "Trustee_id_fkey" FOREIGN KEY ("id") REFERENCES "Org" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Trustee_distributorId_fkey" FOREIGN KEY ("distributorId") REFERENCES "Distributor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Trusteeship" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "serviceId" INTEGER NOT NULL,
    "trusteeId" INTEGER NOT NULL,
    "bankAccountId" INTEGER,
    CONSTRAINT "Trusteeship_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Trusteeship_trusteeId_fkey" FOREIGN KEY ("trusteeId") REFERENCES "Trustee" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Trusteeship_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL,
    "image" TEXT,
    "createdAt" DATETIME NOT NULL,
    "updatedAt" DATETIME NOT NULL,
    "phoneCallingCode" TEXT,
    "phoneNumber" TEXT,
    "phoneNumberVerified" BOOLEAN,
    "isAnonymous" BOOLEAN DEFAULT false
);

-- CreateTable
CREATE TABLE "Profile" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" TEXT NOT NULL,
    "orgId" INTEGER NOT NULL,
    CONSTRAINT "Profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Profile_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Org" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Vendor" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "distributorId" INTEGER NOT NULL,
    CONSTRAINT "Vendor_id_fkey" FOREIGN KEY ("id") REFERENCES "Org" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Vendor_distributorId_fkey" FOREIGN KEY ("distributorId") REFERENCES "Distributor" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Acknowledgement_tag_key" ON "Acknowledgement"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "Session_token_key" ON "Session"("token");

-- CreateIndex
CREATE UNIQUE INDEX "Reconciliation_tag_key" ON "Reconciliation"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "Campaign_slug_key" ON "Campaign"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Charity_slug_key" ON "Charity"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Donation_tag_key" ON "Donation"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "Merchant_slug_key" ON "Merchant"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Remittance_tag_key" ON "Remittance"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "RemittanceSupplementary_tag_key" ON "RemittanceSupplementary"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "Settlement_tag_key" ON "Settlement"("tag");

-- CreateIndex
CREATE UNIQUE INDEX "Tracking_userId_donationTag_key" ON "Tracking"("userId", "donationTag");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_phoneNumber_isAnonymous_key" ON "User"("phoneNumber", "isAnonymous");
