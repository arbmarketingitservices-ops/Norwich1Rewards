CREATE TABLE "CatalogItem" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "merchantId" TEXT NOT NULL,
  "locationId" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "pricePence" INTEGER,
  "conditionLabel" TEXT,
  "warrantyMonths" INTEGER,
  "tradeOnly" BOOLEAN NOT NULL DEFAULT false,
  "stockQuantity" INTEGER NOT NULL DEFAULT 0,
  "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "CatalogItem_merchantId_fkey" FOREIGN KEY ("merchantId") REFERENCES "Merchant" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "CatalogItem_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "ShopLocation" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE TABLE "CatalogCompatibility" (
  "itemId" TEXT NOT NULL,
  "deviceId" TEXT NOT NULL,
  PRIMARY KEY ("itemId", "deviceId"),
  CONSTRAINT "CatalogCompatibility_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "CatalogItem" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "CatalogCompatibility_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE TABLE "CatalogReservation" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "reference" TEXT NOT NULL,
  "itemId" TEXT NOT NULL,
  "customerId" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL DEFAULT 1,
  "status" TEXT NOT NULL DEFAULT 'RESERVED',
  "expiresAt" DATETIME NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "CatalogReservation_itemId_fkey" FOREIGN KEY ("itemId") REFERENCES "CatalogItem" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "CatalogReservation_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "CustomerProfile" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "CatalogItem_slug_key" ON "CatalogItem"("slug");
CREATE INDEX "CatalogItem_type_status_idx" ON "CatalogItem"("type", "status");
CREATE INDEX "CatalogItem_merchantId_status_idx" ON "CatalogItem"("merchantId", "status");
CREATE UNIQUE INDEX "CatalogReservation_reference_key" ON "CatalogReservation"("reference");
CREATE INDEX "CatalogReservation_customerId_status_idx" ON "CatalogReservation"("customerId", "status");
CREATE INDEX "CatalogReservation_itemId_status_idx" ON "CatalogReservation"("itemId", "status");
