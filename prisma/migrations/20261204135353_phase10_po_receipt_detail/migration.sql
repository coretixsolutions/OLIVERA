-- AlterTable
ALTER TABLE "PurchaseOrder" ADD COLUMN "expectedDeliveryDate" DATETIME;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_PurchaseOrderReceiptItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "receiptId" TEXT NOT NULL,
    "poItemId" TEXT NOT NULL,
    "receivedQty" REAL NOT NULL,
    "damagedQty" REAL NOT NULL DEFAULT 0,
    "rejectedQty" REAL NOT NULL DEFAULT 0,
    "notes" TEXT,
    CONSTRAINT "PurchaseOrderReceiptItem_receiptId_fkey" FOREIGN KEY ("receiptId") REFERENCES "PurchaseOrderReceipt" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PurchaseOrderReceiptItem_poItemId_fkey" FOREIGN KEY ("poItemId") REFERENCES "PurchaseOrderItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_PurchaseOrderReceiptItem" ("damagedQty", "id", "notes", "poItemId", "receiptId", "receivedQty") SELECT "damagedQty", "id", "notes", "poItemId", "receiptId", "receivedQty" FROM "PurchaseOrderReceiptItem";
DROP TABLE "PurchaseOrderReceiptItem";
ALTER TABLE "new_PurchaseOrderReceiptItem" RENAME TO "PurchaseOrderReceiptItem";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
