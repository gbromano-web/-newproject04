-- Leads CRM (/dashboard/leads): pipeline stages, assignment, reply deadline, rating,
-- complaints, change history and customer data requests. Additive only.
-- Rollback:
--   DROP TABLE IF EXISTS "DataRequest";
--   ALTER TABLE "LeadEvent" DROP COLUMN IF EXISTS "actor";
--   ALTER TABLE "Lead" DROP COLUMN IF EXISTS "assignedAgentId", DROP COLUMN IF EXISTS "lastActivityAt",
--     DROP COLUMN IF EXISTS "rating", DROP COLUMN IF EXISTS "ratedAt", DROP COLUMN IF EXISTS "complaintAt",
--     DROP COLUMN IF EXISTS "complaintNote", DROP COLUMN IF EXISTS "complaintResolvedAt", DROP COLUMN IF EXISTS "complaintResolution";
--   (Enum values can't be dropped; unused ones are harmless.)

-- Pipeline stages. SITE_VIEWING_SCHEDULED and RESERVED stay for old rows and are shown
-- as Meeting / viewing and Offer / contract (src/lib/crm.ts).
ALTER TYPE "LeadStatus" ADD VALUE IF NOT EXISTS 'ASSIGNED';
ALTER TYPE "LeadStatus" ADD VALUE IF NOT EXISTS 'UNREACHABLE';
ALTER TYPE "LeadStatus" ADD VALUE IF NOT EXISTS 'QUALIFIED';
ALTER TYPE "LeadStatus" ADD VALUE IF NOT EXISTS 'MEETING';
ALTER TYPE "LeadStatus" ADD VALUE IF NOT EXISTS 'BRIEFING_DONE';
ALTER TYPE "LeadStatus" ADD VALUE IF NOT EXISTS 'OFFER';

ALTER TABLE "Lead"
  ADD COLUMN IF NOT EXISTS "assignedAgentId" TEXT REFERENCES "Agent"(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN IF NOT EXISTS "rating" INTEGER,
  ADD COLUMN IF NOT EXISTS "ratedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "complaintAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "complaintNote" TEXT,
  ADD COLUMN IF NOT EXISTS "complaintResolvedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "complaintResolution" TEXT;
ALTER TABLE "Lead" DROP CONSTRAINT IF EXISTS lead_rating_range;
ALTER TABLE "Lead" ADD CONSTRAINT lead_rating_range CHECK ("rating" IS NULL OR "rating" BETWEEN 1 AND 5);
CREATE INDEX IF NOT EXISTS "Lead_assignedAgentId_idx" ON "Lead"("assignedAgentId");
CREATE INDEX IF NOT EXISTS "Lead_lastActivityAt_idx" ON "Lead"("lastActivityAt");

-- Who did it: an agent id, "admin:<email>" or "system"
ALTER TABLE "LeadEvent" ADD COLUMN IF NOT EXISTS "actor" TEXT;

-- Customer data requests (Data Privacy Act / PDPL): access, correction, erasure, objection
CREATE TABLE IF NOT EXISTS "DataRequest" (
  "id" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "note" TEXT,
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "dueAt" TIMESTAMP(3) NOT NULL,
  "closedAt" TIMESTAMP(3),
  "closedBy" TEXT,
  "resolution" TEXT,
  CONSTRAINT "DataRequest_pkey" PRIMARY KEY ("id"),
  CONSTRAINT data_request_kind CHECK ("kind" IN ('ACCESS', 'CORRECTION', 'ERASURE', 'OBJECTION')),
  CONSTRAINT data_request_status CHECK ("status" IN ('OPEN', 'DONE', 'REFUSED'))
);
CREATE INDEX IF NOT EXISTS "DataRequest_status_idx" ON "DataRequest"("status", "dueAt");
ALTER TABLE "DataRequest" ENABLE ROW LEVEL SECURITY;
