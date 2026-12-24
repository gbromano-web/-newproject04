-- Connection to the owner's CRM: listings come from it, inquiries go to it (playbook 3.25).
-- Additive only: no existing column or row changes.
--
-- Rollback:
--   DROP TABLE IF EXISTS "CrmLeadDelivery";
--   ALTER TABLE "Property" DROP COLUMN IF EXISTS "crmConnectionId", DROP COLUMN IF EXISTS "crmListingId",
--     DROP COLUMN IF EXISTS "crmHash", DROP COLUMN IF EXISTS "crmSeenAt";
--   DROP TABLE IF EXISTS "CrmConnection";
--   then run enforce_plan_limits() from migration 5_plan_limits again.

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
  "planName" TEXT, -- the CRM subscription, and how many live listings it includes here
  "listingLimit" INTEGER,
  "overLimitSince" TIMESTAMPTZ(3),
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

-- The daily limit job (migration 5_plan_limits) leaves listings from the CRM alone: their limit comes with
-- the CRM subscription, and the sync applies it. The two "crmConnectionId" conditions are the only change.
CREATE OR REPLACE FUNCTION public.enforce_plan_limits(p_grace interval DEFAULT interval '14 days')
RETURNS integer LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE
  paused integer := 0;
BEGIN
  CREATE TEMP TABLE IF NOT EXISTS _plan_usage (agent_id text PRIMARY KEY, lim integer, live integer, over_since timestamp) ON COMMIT DROP;
  TRUNCATE _plan_usage;
  INSERT INTO _plan_usage
  SELECT a.id,
         public.plan_listing_limit(a.plan, a."subscriptionStatus", a.verification = 'VERIFIED'),
         (SELECT count(*) FROM public."Property" p
           WHERE p."agentId" = a.id AND p.status = 'ACTIVE' AND p."crmConnectionId" IS NULL AND p."publishedAt" IS NOT NULL
             AND (p."expiresAt" IS NULL OR p."expiresAt" > now())),
         a."overLimitSince"
    FROM public."Agent" a;

  -- Newly over the limit: start the grace period (the dashboard shows the date)
  UPDATE public."Agent" a SET "overLimitSince" = now(), "updatedAt" = now()
    FROM _plan_usage u WHERE u.agent_id = a.id AND u.live > u.lim AND u.over_since IS NULL;
  -- Back within it (paused, closed or upgraded): clear
  UPDATE public."Agent" a SET "overLimitSince" = NULL, "updatedAt" = now()
    FROM _plan_usage u WHERE u.agent_id = a.id AND u.live <= u.lim AND u.over_since IS NOT NULL;

  -- Grace over: keep the oldest `lim` live listings, pause the rest
  WITH ranked AS (
    SELECT p.id, p."agentId", u.lim,
           row_number() OVER (PARTITION BY p."agentId" ORDER BY p."publishedAt", p.id) AS rn
      FROM public."Property" p
      JOIN _plan_usage u ON u.agent_id = p."agentId"
     WHERE u.live > u.lim AND u.over_since IS NOT NULL AND u.over_since <= now() - p_grace
       AND p.status = 'ACTIVE' AND p."crmConnectionId" IS NULL AND p."publishedAt" IS NOT NULL AND (p."expiresAt" IS NULL OR p."expiresAt" > now())
  ), done AS (
    UPDATE public."Property" p SET status = 'PAUSED', "updatedAt" = now()
      FROM ranked r WHERE r.id = p.id AND r.rn > r.lim
    RETURNING p.id, p."agentId", r.lim
  ), logged AS (
    INSERT INTO public."AuditLog" (id, action, "entityType", "entityId", before, after, "createdAt")
    SELECT gen_random_uuid()::text, 'listing.paused_over_plan_limit', 'Property', d.id,
           jsonb_build_object('status', 'ACTIVE'), jsonb_build_object('status', 'PAUSED', 'agentId', d."agentId", 'limit', d.lim), now()
      FROM done d
    RETURNING 1
  )
  SELECT count(*) INTO paused FROM logged;

  UPDATE public."Agent" a SET "overLimitSince" = NULL, "updatedAt" = now()
    FROM _plan_usage u
   WHERE u.agent_id = a.id AND u.over_since IS NOT NULL AND u.over_since <= now() - p_grace;
  RETURN paused;
END
$$;
REVOKE ALL ON FUNCTION public.enforce_plan_limits(interval) FROM PUBLIC;
