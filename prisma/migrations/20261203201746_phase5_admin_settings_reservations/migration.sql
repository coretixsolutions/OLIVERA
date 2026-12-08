-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ReservationRequest" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "requestedDate" DATETIME NOT NULL,
    "requestedTime" TEXT NOT NULL,
    "partySize" INTEGER NOT NULL,
    "specialRequests" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "internalNotes" TEXT,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_ReservationRequest" ("createdAt", "email", "id", "name", "partySize", "phone", "requestedDate", "requestedTime", "specialRequests", "status") SELECT "createdAt", "email", "id", "name", "partySize", "phone", "requestedDate", "requestedTime", "specialRequests", "status" FROM "ReservationRequest";
DROP TABLE "ReservationRequest";
ALTER TABLE "new_ReservationRequest" RENAME TO "ReservationRequest";
CREATE INDEX "ReservationRequest_status_idx" ON "ReservationRequest"("status");
CREATE INDEX "ReservationRequest_requestedDate_idx" ON "ReservationRequest"("requestedDate");
CREATE TABLE "new_Restaurant" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "taxRate" REAL NOT NULL DEFAULT 0.08,
    "deliveryFee" REAL NOT NULL DEFAULT 3.0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "openingHours" TEXT NOT NULL DEFAULT '{}',
    "pickupEnabled" BOOLEAN NOT NULL DEFAULT true,
    "deliveryEnabled" BOOLEAN NOT NULL DEFAULT true,
    "prepTimeMinutes" INTEGER NOT NULL DEFAULT 20,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Restaurant" ("address", "createdAt", "currency", "deliveryFee", "email", "id", "name", "phone", "slug", "taxRate", "timezone", "updatedAt") SELECT "address", "createdAt", "currency", "deliveryFee", "email", "id", "name", "phone", "slug", "taxRate", "timezone", "updatedAt" FROM "Restaurant";
DROP TABLE "Restaurant";
ALTER TABLE "new_Restaurant" RENAME TO "Restaurant";
CREATE UNIQUE INDEX "Restaurant_slug_key" ON "Restaurant"("slug");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
