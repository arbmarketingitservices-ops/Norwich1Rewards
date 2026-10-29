ALTER TABLE "RepairRequest" ADD COLUMN "completedAt" DATETIME;
CREATE TABLE "RepairMessage" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "requestId" TEXT NOT NULL,
  "senderId" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RepairMessage_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "RepairRequest" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "RepairMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE "RepairReview" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "requestId" TEXT NOT NULL,
  "merchantId" TEXT NOT NULL,
  "rating" INTEGER NOT NULL,
  "comment" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "RepairReview_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "RepairRequest" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "RepairReview_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "Merchant" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "RepairReview_requestId_key" ON "RepairReview"("requestId");
