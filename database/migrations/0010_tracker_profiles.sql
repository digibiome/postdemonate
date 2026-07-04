PRAGMA defer_foreign_keys=ON;

CREATE TABLE "TrackerProfile" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" TEXT NOT NULL,
    "serviceId" INTEGER NOT NULL,
    "whatsappNotificationsEnabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "TrackerProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "TrackerProfile_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Service" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "TrackerProfile_userId_serviceId_key" ON "TrackerProfile"("userId", "serviceId");

INSERT INTO "TrackerProfile" (
    "userId",
    "serviceId",
    "whatsappNotificationsEnabled",
    "createdAt",
    "updatedAt"
)
SELECT
    u."id",
    s."id",
    true,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "User" u
JOIN "Service" s ON s."tag" = 'KUL'
WHERE u."isAnonymous" = false;

CREATE TABLE "new_Tracking" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" TEXT NOT NULL,
    "donationTag" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'TRACKING',
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Kuala_Lumpur',
    CONSTRAINT "Tracking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Tracking_donationTag_fkey" FOREIGN KEY ("donationTag") REFERENCES "Donation" ("tag") ON DELETE RESTRICT ON UPDATE CASCADE
);

INSERT INTO "new_Tracking" ("createdAt", "donationTag", "id", "status", "timezone", "userId")
SELECT "createdAt", "donationTag", "id", "status", "timezone", "userId" FROM "Tracking";

DROP TABLE "Tracking";
ALTER TABLE "new_Tracking" RENAME TO "Tracking";
CREATE UNIQUE INDEX "Tracking_userId_donationTag_key" ON "Tracking"("userId", "donationTag");

CREATE TABLE "new_Profile" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" TEXT NOT NULL,
    "orgId" INTEGER NOT NULL,
    CONSTRAINT "Profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Profile_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Org" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

INSERT INTO "new_Profile" ("id", "orgId", "userId")
SELECT "id", "orgId", "userId" FROM "Profile";

DROP TABLE "Profile";
ALTER TABLE "new_Profile" RENAME TO "Profile";

PRAGMA defer_foreign_keys=OFF;
