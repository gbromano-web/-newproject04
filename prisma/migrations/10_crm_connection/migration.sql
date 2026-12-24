-- Connection to the owner's CRM: listings come from it, inquiries go to it (playbook 3.25).
-- Additive only: no existing column or row changes.
--
-- Rollback:
--   DROP TABLE IF EXISTS "CrmLeadDelivery";
--   ALTER TABLE "Property" DROP COLUMN IF EXISTS "crmConnectionId", DROP COLUMN IF EXISTS "crmListingId",
--     DROP COLUMN IF EXISTS "crmHash", DROP COLUMN IF EXISTS "crmSeenAt";
--   DROP TABLE IF EXISTS "CrmConnection";

-- One per agent. A broker's connection also covers the salespersons they supervise.
CREATE TABLE IF NOT EXISTS "CrmConnection" (
  "id" TEXT NOT NULL,
  "agentId" TEXT NOT NULL REFERENCES "Agent"("id") ON DELETE CASCADE,
  "keyEncrypted" TEXT NOT NULL, -- AES-256-GCM with CRM_KEY_SECRET; never shown again
  "keyHash" TEXT NOT NULL, -- so that one key cannot be connected twice
  "cursor" TEXT,
  "lockedUntil" TIMESTAMPTZ(3),
  "lastSyncAt" TIMESTAMPTZ(3),
  "lastError" TEXT,
  "fullStartedAt" TIMESTAMPTZ(3), -- a full read is running since then
  "fullSyncAt" TIMESTAMPTZ(3),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CrmConnection_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "CrmConnection_agentId_key" ON "CrmConnection"("agentId");
CREATE UNIQUE INDEX IF NOT EXISTS "CrmConnection_keyHash_key" ON "CrmConnection"("keyHash");
ALTER TABLE "CrmConnection" ENABLE ROW LEVEL SECURITY;

-- A listing with a connection is managed in the CRM, and the site's own editor leaves it alone.
-- After disconnecting, crmListingId stays: connecting again finds the listing instead of copying it.
ALTER TABLE "Property"
  ADD COLUMN IF NOT EXISTS "crmConnectionId" TEXT REFERENCES "CrmConnection"("id") ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS "crmListingId" TEXT,
  ADD COLUMN IF NOT EXISTS "crmHash" TEXT,
  ADD COLUMN IF NOT EXISTS "crmSeenAt" TIMESTAMPTZ(3);
CREATE UNIQUE INDEX IF NOT EXISTS "Property_crmConnectionId_crmListingId_key" ON "Property"("crmConnectionId", "crmListingId");
CREATE INDEX IF NOT EXISTS "Property_crmListingId_idx" ON "Property"("crmListingId");

-- Which inquiries reached the CRM. The inquiry itself is always saved in "Lead" first.
CREATE TABLE IF NOT EXISTS "CrmLeadDelivery" (
  "leadId" TEXT NOT NULL REFERENCES "Lead"("id") ON DELETE CASCADE,
  "connectionId" TEXT NOT NULL REFERENCES "CrmConnection"("id") ON DELETE CASCADE,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "nextAttemptAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "sentAt" TIMESTAMPTZ(3),
  "lastError" TEXT,
  CONSTRAINT "CrmLeadDelivery_pkey" PRIMARY KEY ("leadId")
);
CREATE INDEX IF NOT EXISTS "CrmLeadDelivery_waiting_idx" ON "CrmLeadDelivery"("nextAttemptAt") WHERE "sentAt" IS NULL;
CREATE INDEX IF NOT EXISTS "CrmLeadDelivery_connectionId_idx" ON "CrmLeadDelivery"("connectionId");
ALTER TABLE "CrmLeadDelivery" ENABLE ROW LEVEL SECURITY;
