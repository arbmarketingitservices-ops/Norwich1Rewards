ALTER TABLE "RepairRequest" ADD COLUMN "reportedDeviceModel" TEXT;
ALTER TABLE "RepairRequest" ADD COLUMN "diagnosticSummary" TEXT;
ALTER TABLE "RepairRequest" ADD COLUMN "diagnosticReportId" TEXT;
ALTER TABLE "RepairRequest" ADD COLUMN "targetMerchantId" TEXT REFERENCES "Merchant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
