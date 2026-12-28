-- Phase 1: canonical supplier directory, normalized rates, quote pricing,
-- immutable quote versions, quote options and atomic allotment holds.
--
-- Additive only. Legacy inventory collections stay on disk (read-only via 410
-- on writes) until the data migration script has copied them across.

-- ─── Canonical supplier directory ───────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "Supplier" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "code" TEXT NOT NULL DEFAULT '',
  "category" TEXT NOT NULL DEFAULT 'hotel',
  "contactName" TEXT NOT NULL DEFAULT '',
  "email" TEXT NOT NULL DEFAULT '',
  "phone" TEXT NOT NULL DEFAULT '',
  "gstin" TEXT NOT NULL DEFAULT '',
  "city" TEXT NOT NULL DEFAULT '',
  "country" TEXT NOT NULL DEFAULT '',
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "paymentTerms" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT 'Active',
  "notes" TEXT NOT NULL DEFAULT '',
  "legacyRecordId" TEXT,
  "createdById" TEXT,
  "deletedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "Supplier_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "Supplier_organizationId_category_idx" ON "Supplier"("organizationId", "category");
CREATE INDEX IF NOT EXISTS "Supplier_organizationId_status_idx" ON "Supplier"("organizationId", "status");
CREATE INDEX IF NOT EXISTS "Supplier_organizationId_legacyRecordId_idx" ON "Supplier"("organizationId", "legacyRecordId");

-- ─── Canonical links on existing rows ───────────────────────────────────────

ALTER TABLE "Record" ADD COLUMN IF NOT EXISTS "supplierId" TEXT;
ALTER TABLE "Record" ADD COLUMN IF NOT EXISTS "acceptedOptionId" TEXT;
ALTER TABLE "Record" ADD COLUMN IF NOT EXISTS "acceptedVersionId" TEXT;
ALTER TABLE "Record" ADD COLUMN IF NOT EXISTS "acceptedAt" TIMESTAMP(3);
ALTER TABLE "Record" ADD COLUMN IF NOT EXISTS "quoteFxRate" DECIMAL(18,6);
ALTER TABLE "Record" ADD COLUMN IF NOT EXISTS "baseCurrencyTotal" DECIMAL(14,2);
ALTER TABLE "Record" ADD COLUMN IF NOT EXISTS "customerDecisionNote" TEXT NOT NULL DEFAULT '';
CREATE INDEX IF NOT EXISTS "Record_organizationId_supplierId_idx" ON "Record"("organizationId", "supplierId");

ALTER TABLE "SupplierConnection" ADD COLUMN IF NOT EXISTS "supplierId" TEXT;
CREATE INDEX IF NOT EXISTS "SupplierConnection_organizationId_supplierId_idx" ON "SupplierConnection"("organizationId", "supplierId");

ALTER TABLE "Payable" ADD COLUMN IF NOT EXISTS "supplierId" TEXT;
CREATE INDEX IF NOT EXISTS "Payable_organizationId_supplierId_idx" ON "Payable"("organizationId", "supplierId");

-- ─── Hotel rate plan fields (meal plans, season window, occupancy) ──────────

ALTER TABLE "HotelRate" ADD COLUMN IF NOT EXISTS "supplierId" TEXT;
ALTER TABLE "HotelRate" ADD COLUMN IF NOT EXISTS "mealSupplements" TEXT NOT NULL DEFAULT '{}';
ALTER TABLE "HotelRate" ADD COLUMN IF NOT EXISTS "seasonFrom" TEXT NOT NULL DEFAULT '';
ALTER TABLE "HotelRate" ADD COLUMN IF NOT EXISTS "seasonTo" TEXT NOT NULL DEFAULT '';
ALTER TABLE "HotelRate" ADD COLUMN IF NOT EXISTS "occupancyPricing" TEXT NOT NULL DEFAULT '{}';
ALTER TABLE "HotelRate" ADD COLUMN IF NOT EXISTS "sourceMeta" TEXT NOT NULL DEFAULT '{}';
ALTER TABLE "HotelRate" ADD COLUMN IF NOT EXISTS "legacyExternalId" TEXT;
CREATE INDEX IF NOT EXISTS "HotelRate_organizationId_supplierId_idx" ON "HotelRate"("organizationId", "supplierId");
CREATE UNIQUE INDEX IF NOT EXISTS "HotelRate_organizationId_legacyExternalId_key" ON "HotelRate"("organizationId", "legacyExternalId");

-- ─── Allotment links + atomic hold ledger ───────────────────────────────────

ALTER TABLE "HotelAllotment" ADD COLUMN IF NOT EXISTS "supplierId" TEXT;
ALTER TABLE "HotelAllotment" ADD COLUMN IF NOT EXISTS "hotelRateId" TEXT;
CREATE INDEX IF NOT EXISTS "HotelAllotment_organizationId_supplierId_idx" ON "HotelAllotment"("organizationId", "supplierId");

CREATE TABLE IF NOT EXISTS "HotelAllotmentHold" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "allotmentId" TEXT NOT NULL,
  "recordId" TEXT,
  "moduleId" TEXT NOT NULL DEFAULT '',
  "rooms" INTEGER NOT NULL,
  "checkIn" TEXT NOT NULL DEFAULT '',
  "checkOut" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT 'held',
  "idempotencyKey" TEXT,
  "createdById" TEXT,
  "releasedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "HotelAllotmentHold_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "HotelAllotmentHold_organizationId_recordId_idx" ON "HotelAllotmentHold"("organizationId", "recordId");
CREATE INDEX IF NOT EXISTS "HotelAllotmentHold_allotmentId_idx" ON "HotelAllotmentHold"("allotmentId");
CREATE UNIQUE INDEX IF NOT EXISTS "HotelAllotmentHold_organizationId_idempotencyKey_key" ON "HotelAllotmentHold"("organizationId", "idempotencyKey");

-- ─── Per-line pricing on quotation / invoice line items ─────────────────────

ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "optionId" TEXT;
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "productType" TEXT NOT NULL DEFAULT 'OTHER';
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "sourceType" TEXT NOT NULL DEFAULT 'manual';
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "sourceId" TEXT;
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "supplierId" TEXT;
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "hsn" TEXT NOT NULL DEFAULT '';
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "currency" TEXT NOT NULL DEFAULT 'INR';
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "fxRate" DECIMAL(18,6) NOT NULL DEFAULT 1;
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "supplierNetCost" DECIMAL(14,2) NOT NULL DEFAULT 0;
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "markupType" TEXT NOT NULL DEFAULT 'NONE';
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "markupValue" DECIMAL(14,2) NOT NULL DEFAULT 0;
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "markupAmount" DECIMAL(14,2) NOT NULL DEFAULT 0;
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "discountPct" DECIMAL(5,2) NOT NULL DEFAULT 0;
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "taxableValue" DECIMAL(14,2) NOT NULL DEFAULT 0;
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "cgst" DECIMAL(14,2) NOT NULL DEFAULT 0;
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "sgst" DECIMAL(14,2) NOT NULL DEFAULT 0;
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "igst" DECIMAL(14,2) NOT NULL DEFAULT 0;
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "tcsRate" DECIMAL(5,2) NOT NULL DEFAULT 0;
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "tcsAmount" DECIMAL(14,2) NOT NULL DEFAULT 0;
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "totalAmount" DECIMAL(14,2) NOT NULL DEFAULT 0;
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "taxMode" TEXT NOT NULL DEFAULT 'intra';
ALTER TABLE "RecordLineItem" ADD COLUMN IF NOT EXISTS "meta" TEXT NOT NULL DEFAULT '{}';
CREATE INDEX IF NOT EXISTS "RecordLineItem_organizationId_optionId_idx" ON "RecordLineItem"("organizationId", "optionId");

-- Backfill the new tax breakdown from the pre-existing amount/rate columns so
-- historic invoices keep adding up exactly as before.
UPDATE "RecordLineItem"
SET
  "taxableValue" = ROUND("quantity" * "rate", 2),
  "cgst" = ROUND(GREATEST("amount" - ROUND("quantity" * "rate", 2), 0) / 2, 2),
  "sgst" = ROUND(GREATEST("amount" - ROUND("quantity" * "rate", 2), 0) -
    ROUND(GREATEST("amount" - ROUND("quantity" * "rate", 2), 0) / 2, 2), 2),
  "totalAmount" = "amount"
WHERE "taxableValue" = 0 AND "totalAmount" = 0 AND "quantity" > 0;

-- ─── Immutable quote versions & options ─────────────────────────────────────

CREATE TABLE IF NOT EXISTS "QuotationVersion" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "recordId" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "snapshot" TEXT NOT NULL DEFAULT '{}',
  "total" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "fxRate" DECIMAL(18,6) NOT NULL DEFAULT 1,
  "baseTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "label" TEXT NOT NULL DEFAULT '',
  "isCurrent" BOOLEAN NOT NULL DEFAULT false,
  "createdById" TEXT,
  "createdByName" TEXT NOT NULL DEFAULT 'System',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "QuotationVersion_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "QuotationVersion_organizationId_recordId_version_key" ON "QuotationVersion"("organizationId", "recordId", "version");
CREATE INDEX IF NOT EXISTS "QuotationVersion_organizationId_recordId_isCurrent_idx" ON "QuotationVersion"("organizationId", "recordId", "isCurrent");

CREATE TABLE IF NOT EXISTS "QuoteOption" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "recordId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "supplierNetTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "markupTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "taxableTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "gstTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "cgstTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "sgstTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "igstTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "tcsTotal" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "total" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "isRecommended" BOOLEAN NOT NULL DEFAULT false,
  "status" TEXT NOT NULL DEFAULT 'draft',
  "meta" TEXT NOT NULL DEFAULT '{}',
  "createdById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "QuoteOption_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "QuoteOption_organizationId_recordId_name_key" ON "QuoteOption"("organizationId", "recordId", "name");
CREATE INDEX IF NOT EXISTS "QuoteOption_organizationId_recordId_idx" ON "QuoteOption"("organizationId", "recordId");

-- ─── Normalized activity & transport rate masters ───────────────────────────

CREATE TABLE IF NOT EXISTS "ActivityRate" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "supplierId" TEXT,
  "name" TEXT NOT NULL,
  "city" TEXT NOT NULL DEFAULT '',
  "country" TEXT NOT NULL DEFAULT '',
  "category" TEXT NOT NULL DEFAULT 'Sightseeing',
  "description" TEXT NOT NULL DEFAULT '',
  "durationHours" INTEGER,
  "basis" TEXT NOT NULL DEFAULT 'Per person',
  "costPrice" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "sellingPrice" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "minPax" INTEGER NOT NULL DEFAULT 1,
  "guideIncluded" BOOLEAN NOT NULL DEFAULT false,
  "season" TEXT NOT NULL DEFAULT 'All year',
  "validFrom" TEXT,
  "validTo" TEXT,
  "cancellation" TEXT NOT NULL DEFAULT '',
  "active" BOOLEAN NOT NULL DEFAULT true,
  "notes" TEXT NOT NULL DEFAULT '',
  "sourceMeta" TEXT NOT NULL DEFAULT '{}',
  "legacyExternalId" TEXT,
  "createdById" TEXT,
  "deletedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "ActivityRate_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "ActivityRate_organizationId_city_idx" ON "ActivityRate"("organizationId", "city");
CREATE INDEX IF NOT EXISTS "ActivityRate_organizationId_active_idx" ON "ActivityRate"("organizationId", "active");
CREATE INDEX IF NOT EXISTS "ActivityRate_organizationId_supplierId_idx" ON "ActivityRate"("organizationId", "supplierId");
CREATE UNIQUE INDEX IF NOT EXISTS "ActivityRate_organizationId_legacyExternalId_key" ON "ActivityRate"("organizationId", "legacyExternalId");

CREATE TABLE IF NOT EXISTS "TransportRate" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "supplierId" TEXT,
  "city" TEXT NOT NULL DEFAULT '',
  "vehicleType" TEXT NOT NULL,
  "vehicleCode" TEXT NOT NULL DEFAULT '',
  "capacity" INTEGER NOT NULL DEFAULT 4,
  "ac" BOOLEAN NOT NULL DEFAULT true,
  "basis" TEXT NOT NULL DEFAULT 'Per km',
  "costPrice" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "sellingPrice" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "minKmPerDay" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "driverAllowance" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "nightHalt" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "tollParking" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL DEFAULT 'INR',
  "season" TEXT NOT NULL DEFAULT 'All year',
  "validFrom" TEXT,
  "validTo" TEXT,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "notes" TEXT NOT NULL DEFAULT '',
  "sourceMeta" TEXT NOT NULL DEFAULT '{}',
  "legacyExternalId" TEXT,
  "createdById" TEXT,
  "deletedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "TransportRate_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "TransportRate_organizationId_city_idx" ON "TransportRate"("organizationId", "city");
CREATE INDEX IF NOT EXISTS "TransportRate_organizationId_active_idx" ON "TransportRate"("organizationId", "active");
CREATE INDEX IF NOT EXISTS "TransportRate_organizationId_supplierId_idx" ON "TransportRate"("organizationId", "supplierId");
CREATE UNIQUE INDEX IF NOT EXISTS "TransportRate_organizationId_legacyExternalId_key" ON "TransportRate"("organizationId", "legacyExternalId");

-- ─── Foreign keys (guarded so re-running is safe) ───────────────────────────

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Supplier_organizationId_fkey') THEN
    ALTER TABLE "Supplier" ADD CONSTRAINT "Supplier_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Record_supplierId_fkey') THEN
    ALTER TABLE "Record" ADD CONSTRAINT "Record_supplierId_fkey"
      FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'SupplierConnection_supplierId_fkey') THEN
    ALTER TABLE "SupplierConnection" ADD CONSTRAINT "SupplierConnection_supplierId_fkey"
      FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Payable_supplierId_fkey') THEN
    ALTER TABLE "Payable" ADD CONSTRAINT "Payable_supplierId_fkey"
      FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'HotelRate_supplierId_fkey') THEN
    ALTER TABLE "HotelRate" ADD CONSTRAINT "HotelRate_supplierId_fkey"
      FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'HotelAllotment_organizationId_fkey') THEN
    ALTER TABLE "HotelAllotment" ADD CONSTRAINT "HotelAllotment_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'HotelAllotment_supplierId_fkey') THEN
    ALTER TABLE "HotelAllotment" ADD CONSTRAINT "HotelAllotment_supplierId_fkey"
      FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'HotelAllotment_hotelRateId_fkey') THEN
    ALTER TABLE "HotelAllotment" ADD CONSTRAINT "HotelAllotment_hotelRateId_fkey"
      FOREIGN KEY ("hotelRateId") REFERENCES "HotelRate"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'HotelAllotmentHold_organizationId_fkey') THEN
    ALTER TABLE "HotelAllotmentHold" ADD CONSTRAINT "HotelAllotmentHold_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'HotelAllotmentHold_allotmentId_fkey') THEN
    ALTER TABLE "HotelAllotmentHold" ADD CONSTRAINT "HotelAllotmentHold_allotmentId_fkey"
      FOREIGN KEY ("allotmentId") REFERENCES "HotelAllotment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RecordLineItem_optionId_fkey') THEN
    ALTER TABLE "RecordLineItem" ADD CONSTRAINT "RecordLineItem_optionId_fkey"
      FOREIGN KEY ("optionId") REFERENCES "QuoteOption"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'QuotationVersion_organizationId_fkey') THEN
    ALTER TABLE "QuotationVersion" ADD CONSTRAINT "QuotationVersion_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'QuotationVersion_recordId_fkey') THEN
    ALTER TABLE "QuotationVersion" ADD CONSTRAINT "QuotationVersion_recordId_fkey"
      FOREIGN KEY ("recordId") REFERENCES "Record"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'QuoteOption_organizationId_fkey') THEN
    ALTER TABLE "QuoteOption" ADD CONSTRAINT "QuoteOption_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'QuoteOption_recordId_fkey') THEN
    ALTER TABLE "QuoteOption" ADD CONSTRAINT "QuoteOption_recordId_fkey"
      FOREIGN KEY ("recordId") REFERENCES "Record"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ActivityRate_organizationId_fkey') THEN
    ALTER TABLE "ActivityRate" ADD CONSTRAINT "ActivityRate_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ActivityRate_supplierId_fkey') THEN
    ALTER TABLE "ActivityRate" ADD CONSTRAINT "ActivityRate_supplierId_fkey"
      FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TransportRate_organizationId_fkey') THEN
    ALTER TABLE "TransportRate" ADD CONSTRAINT "TransportRate_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'TransportRate_supplierId_fkey') THEN
    ALTER TABLE "TransportRate" ADD CONSTRAINT "TransportRate_supplierId_fkey"
      FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;
