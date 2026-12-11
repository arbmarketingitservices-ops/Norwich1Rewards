ALTER TABLE "RepairQuote" ADD COLUMN "collection" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "RepairQuote" ADD COLUMN "collectionFeePence" INTEGER NOT NULL DEFAULT 0;
DROP INDEX "RepairQuote_requestId_merchantId_key";
CREATE UNIQUE INDEX "RepairQuote_requestId_merchantId_partQuality_key" ON "RepairQuote"("requestId", "merchantId", "partQuality");
ALTER TABLE "RepairReview" ADD COLUMN "isPublic" BOOLEAN NOT NULL DEFAULT false;
