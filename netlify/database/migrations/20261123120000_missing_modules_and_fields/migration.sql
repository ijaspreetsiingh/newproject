-- Fields that were missing on existing tables
ALTER TABLE "Record" ADD COLUMN IF NOT EXISTS "stage" TEXT;
ALTER TABLE "Record" ADD COLUMN IF NOT EXISTS "pax" INTEGER;

ALTER TABLE "Task" ADD COLUMN IF NOT EXISTS "outcome" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Task" ADD COLUMN IF NOT EXISTS "notes" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Task" ADD COLUMN IF NOT EXISTS "contactPhone" TEXT NOT NULL DEFAULT '';

ALTER TABLE "Membership" ADD COLUMN IF NOT EXISTS "managerId" TEXT;

ALTER TABLE "MessageTemplate" ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'draft';
ALTER TABLE "MessageTemplate" ADD COLUMN IF NOT EXISTS "category" TEXT NOT NULL DEFAULT 'marketing';
ALTER TABLE "MessageTemplate" ADD COLUMN IF NOT EXISTS "language" TEXT NOT NULL DEFAULT 'en';
ALTER TABLE "MessageTemplate" ADD COLUMN IF NOT EXISTS "headerText" TEXT NOT NULL DEFAULT '';
ALTER TABLE "MessageTemplate" ADD COLUMN IF NOT EXISTS "footerText" TEXT NOT NULL DEFAULT '';
ALTER TABLE "MessageTemplate" ADD COLUMN IF NOT EXISTS "buttons" TEXT NOT NULL DEFAULT '[]';
ALTER TABLE "MessageTemplate" ADD COLUMN IF NOT EXISTS "variables" TEXT NOT NULL DEFAULT '[]';

ALTER TABLE "Campaign" ADD COLUMN IF NOT EXISTS "opens" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Campaign" ADD COLUMN IF NOT EXISTS "clicks" INTEGER NOT NULL DEFAULT 0;

-- Reporting line for the staff flow chart
CREATE INDEX IF NOT EXISTS "Membership_organizationId_managerId_idx" ON "Membership"("organizationId", "managerId");
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Membership_managerId_fkey') THEN
    ALTER TABLE "Membership"
      ADD CONSTRAINT "Membership_managerId_fkey"
      FOREIGN KEY ("managerId") REFERENCES "Membership"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

-- Quotation / invoice line items
CREATE TABLE IF NOT EXISTS "RecordLineItem" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "recordId" TEXT NOT NULL,
  "kind" TEXT NOT NULL DEFAULT 'item',
  "description" TEXT NOT NULL,
  "quantity" DECIMAL(12,2) NOT NULL DEFAULT 1,
  "rate" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "taxRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
  "amount" DECIMAL(14,2) NOT NULL DEFAULT 0,
  "order" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "RecordLineItem_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "RecordLineItem_organizationId_recordId_idx" ON "RecordLineItem"("organizationId", "recordId");

-- Auto dialer
CREATE TABLE IF NOT EXISTS "DialerCampaign" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "sourceModule" TEXT NOT NULL DEFAULT 'leads',
  "filter" TEXT NOT NULL DEFAULT '{}',
  "status" TEXT NOT NULL DEFAULT 'Draft',
  "total" INTEGER NOT NULL DEFAULT 0,
  "done" INTEGER NOT NULL DEFAULT 0,
  "connected" INTEGER NOT NULL DEFAULT 0,
  "assignedTo" TEXT NOT NULL DEFAULT '',
  "createdById" TEXT,
  "createdByName" TEXT NOT NULL DEFAULT '',
  "startedAt" TIMESTAMP(3),
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DialerCampaign_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "DialerCampaign_organizationId_status_idx" ON "DialerCampaign"("organizationId", "status");
CREATE INDEX IF NOT EXISTS "DialerCampaign_organizationId_createdAt_idx" ON "DialerCampaign"("organizationId", "createdAt");

CREATE TABLE IF NOT EXISTS "DialerContact" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "campaignId" TEXT NOT NULL,
  "recordId" TEXT,
  "name" TEXT NOT NULL,
  "phone" TEXT NOT NULL DEFAULT '',
  "destination" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT 'pending',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "lastOutcome" TEXT NOT NULL DEFAULT '',
  "notes" TEXT NOT NULL DEFAULT '',
  "assignedTo" TEXT NOT NULL DEFAULT '',
  "order" INTEGER NOT NULL DEFAULT 0,
  "lastCalledAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DialerContact_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "DialerContact_organizationId_campaignId_status_idx" ON "DialerContact"("organizationId", "campaignId", "status");
CREATE INDEX IF NOT EXISTS "DialerContact_organizationId_assignedTo_status_idx" ON "DialerContact"("organizationId", "assignedTo", "status");

-- Leave management
CREATE TABLE IF NOT EXISTS "LeaveRequest" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "userName" TEXT NOT NULL DEFAULT '',
  "type" TEXT NOT NULL DEFAULT 'Casual',
  "fromDate" TEXT NOT NULL,
  "toDate" TEXT NOT NULL,
  "days" INTEGER NOT NULL DEFAULT 1,
  "reason" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT 'Pending',
  "appliedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "decidedById" TEXT,
  "decidedByName" TEXT NOT NULL DEFAULT '',
  "decidedAt" TIMESTAMP(3),
  "decisionNote" TEXT NOT NULL DEFAULT '',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "LeaveRequest_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "LeaveRequest_organizationId_status_idx" ON "LeaveRequest"("organizationId", "status");
CREATE INDEX IF NOT EXISTS "LeaveRequest_organizationId_userId_fromDate_idx" ON "LeaveRequest"("organizationId", "userId", "fromDate");
CREATE INDEX IF NOT EXISTS "LeaveRequest_organizationId_fromDate_toDate_idx" ON "LeaveRequest"("organizationId", "fromDate", "toDate");

-- Field staff location pings
CREATE TABLE IF NOT EXISTS "StaffLocation" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "userName" TEXT NOT NULL DEFAULT '',
  "latitude" DOUBLE PRECISION NOT NULL,
  "longitude" DOUBLE PRECISION NOT NULL,
  "accuracyM" DOUBLE PRECISION,
  "battery" INTEGER,
  "status" TEXT NOT NULL DEFAULT 'On field',
  "address" TEXT NOT NULL DEFAULT '',
  "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "StaffLocation_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "StaffLocation_organizationId_recordedAt_idx" ON "StaffLocation"("organizationId", "recordedAt");
CREATE INDEX IF NOT EXISTS "StaffLocation_organizationId_userId_recordedAt_idx" ON "StaffLocation"("organizationId", "userId", "recordedAt");

-- Academy
CREATE TABLE IF NOT EXISTS "AcademyCourse" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "category" TEXT NOT NULL DEFAULT 'General',
  "durationMinutes" INTEGER NOT NULL DEFAULT 5,
  "videoUrl" TEXT NOT NULL DEFAULT '',
  "thumbnailUrl" TEXT NOT NULL DEFAULT '',
  "chapters" TEXT NOT NULL DEFAULT '[]',
  "order" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AcademyCourse_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "AcademyCourse_organizationId_isActive_idx" ON "AcademyCourse"("organizationId", "isActive");
CREATE INDEX IF NOT EXISTS "AcademyCourse_category_isActive_idx" ON "AcademyCourse"("category", "isActive");

CREATE TABLE IF NOT EXISTS "AcademyProgress" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "courseId" TEXT NOT NULL,
  "percent" INTEGER NOT NULL DEFAULT 0,
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "AcademyProgress_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "AcademyProgress_userId_courseId_key" ON "AcademyProgress"("userId", "courseId");
CREATE INDEX IF NOT EXISTS "AcademyProgress_organizationId_userId_idx" ON "AcademyProgress"("organizationId", "userId");

-- WhatsApp chatbot flows
CREATE TABLE IF NOT EXISTS "BotFlow" (
  "id" TEXT NOT NULL,
  "organizationId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "channel" TEXT NOT NULL DEFAULT 'whatsapp',
  "trigger" TEXT NOT NULL DEFAULT '',
  "steps" TEXT NOT NULL DEFAULT '[]',
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "runs" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BotFlow_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "BotFlow_organizationId_isActive_idx" ON "BotFlow"("organizationId", "isActive");

-- Foreign keys (guarded so the migration is re-runnable on a partially applied DB)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RecordLineItem_organizationId_fkey') THEN
    ALTER TABLE "RecordLineItem" ADD CONSTRAINT "RecordLineItem_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'RecordLineItem_recordId_fkey') THEN
    ALTER TABLE "RecordLineItem" ADD CONSTRAINT "RecordLineItem_recordId_fkey"
      FOREIGN KEY ("recordId") REFERENCES "Record"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DialerCampaign_organizationId_fkey') THEN
    ALTER TABLE "DialerCampaign" ADD CONSTRAINT "DialerCampaign_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DialerContact_organizationId_fkey') THEN
    ALTER TABLE "DialerContact" ADD CONSTRAINT "DialerContact_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DialerContact_campaignId_fkey') THEN
    ALTER TABLE "DialerContact" ADD CONSTRAINT "DialerContact_campaignId_fkey"
      FOREIGN KEY ("campaignId") REFERENCES "DialerCampaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'LeaveRequest_organizationId_fkey') THEN
    ALTER TABLE "LeaveRequest" ADD CONSTRAINT "LeaveRequest_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'LeaveRequest_userId_fkey') THEN
    ALTER TABLE "LeaveRequest" ADD CONSTRAINT "LeaveRequest_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'LeaveRequest_decidedById_fkey') THEN
    ALTER TABLE "LeaveRequest" ADD CONSTRAINT "LeaveRequest_decidedById_fkey"
      FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StaffLocation_organizationId_fkey') THEN
    ALTER TABLE "StaffLocation" ADD CONSTRAINT "StaffLocation_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'StaffLocation_userId_fkey') THEN
    ALTER TABLE "StaffLocation" ADD CONSTRAINT "StaffLocation_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AcademyCourse_organizationId_fkey') THEN
    ALTER TABLE "AcademyCourse" ADD CONSTRAINT "AcademyCourse_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AcademyProgress_organizationId_fkey') THEN
    ALTER TABLE "AcademyProgress" ADD CONSTRAINT "AcademyProgress_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AcademyProgress_userId_fkey') THEN
    ALTER TABLE "AcademyProgress" ADD CONSTRAINT "AcademyProgress_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'AcademyProgress_courseId_fkey') THEN
    ALTER TABLE "AcademyProgress" ADD CONSTRAINT "AcademyProgress_courseId_fkey"
      FOREIGN KEY ("courseId") REFERENCES "AcademyCourse"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'BotFlow_organizationId_fkey') THEN
    ALTER TABLE "BotFlow" ADD CONSTRAINT "BotFlow_organizationId_fkey"
      FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "logoUrl" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Organization" ADD COLUMN IF NOT EXISTS "brandColor" TEXT NOT NULL DEFAULT '';
