ALTER TABLE "Merchant" ADD COLUMN "description" TEXT;
ALTER TABLE "Merchant" ADD COLUMN "phone" TEXT;
ALTER TABLE "Merchant" ADD COLUMN "email" TEXT;
ALTER TABLE "Merchant" ADD COLUMN "website" TEXT;
ALTER TABLE "MerchantUser" ADD COLUMN "teamRole" TEXT NOT NULL DEFAULT 'STAFF';
ALTER TABLE "ShopLocation" ADD COLUMN "address" TEXT;
ALTER TABLE "ShopLocation" ADD COLUMN "postcode" TEXT;
ALTER TABLE "ShopLocation" ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true;

CREATE TABLE "MerchantApplication" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "cityId" TEXT NOT NULL,
  "shopName" TEXT NOT NULL,
  "applicantName" TEXT NOT NULL,
  "workEmail" TEXT NOT NULL,
  "phone" TEXT,
  "website" TEXT,
  "address" TEXT NOT NULL,
  "postcode" TEXT NOT NULL,
  "services" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "reviewNotes" TEXT,
  "reviewedById" TEXT,
  "reviewedAt" DATETIME,
  "merchantId" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "MerchantApplication_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "MerchantApplication_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT "MerchantApplication_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "Merchant" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
