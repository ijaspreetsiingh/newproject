-- CreateTable
CREATE TABLE "BookingIntent" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT,
    "product" TEXT NOT NULL,
    "supplierKey" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "clientReference" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'created',
    "offerSnapshotId" TEXT,
    "recordId" TEXT,
    "amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'INR',
    "priceBreakup" TEXT NOT NULL DEFAULT '{}',
    "requestPayload" TEXT NOT NULL DEFAULT '{}',
    "supplierBookingId" TEXT NOT NULL DEFAULT '',
    "supplierPnr" TEXT NOT NULL DEFAULT '',
    "errorCode" TEXT NOT NULL DEFAULT '',
    "errorMessage" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BookingIntent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BookingIntent_organizationId_status_idx" ON "BookingIntent"("organizationId", "status");

-- CreateIndex
CREATE INDEX "BookingIntent_organizationId_createdAt_idx" ON "BookingIntent"("organizationId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "BookingIntent_organizationId_clientReference_key" ON "BookingIntent"("organizationId", "clientReference");

-- CreateIndex
CREATE UNIQUE INDEX "BookingIntent_organizationId_idempotencyKey_key" ON "BookingIntent"("organizationId", "idempotencyKey");

-- AddForeignKey
ALTER TABLE "BookingIntent" ADD CONSTRAINT "BookingIntent_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

