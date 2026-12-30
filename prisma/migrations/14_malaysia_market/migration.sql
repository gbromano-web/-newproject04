-- Malaysia market: the country, agents (BOVAEA registration: the agent's REN,
-- REA or PEA number and the firm's registration number, both shown on every
-- advert) and a payment switch. Additive only. Run prisma/sql/postgis.sql
-- afterwards for the rules that use the new enum values. Listings reuse
-- "adPermitNumber" (the developer's KPKT advertising and sales permit, new
-- launches only) and "tenure"/"leaseYearsRemaining" from 13_uk_market.
--
-- Rollback (enum values cannot be dropped; unused values are harmless):
--   DELETE FROM "PaymentControl" WHERE country = 'MY';
--   ALTER TABLE "PaymentControl" DROP CONSTRAINT payment_control_country,
--     ADD CONSTRAINT payment_control_country CHECK ("country" IN ('PH', 'AE', 'SA', 'TH', 'GB'));
--   DROP INDEX IF EXISTS "Agent_myAgentNumber_key";
--   ALTER TABLE "Agent" DROP COLUMN IF EXISTS "myAgentNumber", DROP COLUMN IF EXISTS "myFirmNumber";

-- AlterEnum
ALTER TYPE "Country" ADD VALUE IF NOT EXISTS 'MY';
ALTER TYPE "LicenseType" ADD VALUE IF NOT EXISTS 'MY_AGENT';

ALTER TABLE "Agent" ADD COLUMN IF NOT EXISTS "myAgentNumber" TEXT;  -- e.g. 'REN 12345', 'E 1234', 'PEA 1234'
ALTER TABLE "Agent" ADD COLUMN IF NOT EXISTS "myFirmNumber" TEXT;   -- e.g. 'E (1) 1234'
-- A BOVAEA number belongs to one person
CREATE UNIQUE INDEX IF NOT EXISTS "Agent_myAgentNumber_key" ON "Agent" ("myAgentNumber");

-- New checkouts start switched off in Malaysia: turn on once the business is
-- registered for service tax on digital services (8%, registration above
-- RM500,000 a year) and Stripe Tax is set up for it.
ALTER TABLE "PaymentControl" DROP CONSTRAINT IF EXISTS payment_control_country;
ALTER TABLE "PaymentControl" ADD CONSTRAINT payment_control_country CHECK ("country" IN ('PH', 'AE', 'SA', 'TH', 'GB', 'MY'));
INSERT INTO "PaymentControl" ("country", "checkoutEnabled", note)
VALUES ('MY', false, 'Off until Malaysian service tax registration and Stripe Tax are set up')
ON CONFLICT DO NOTHING;
