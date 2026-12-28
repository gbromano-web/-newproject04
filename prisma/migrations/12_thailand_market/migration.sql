-- Thailand market: the country, agents (no state licence in Thailand: a company
-- registration or real estate association membership instead) and a payment switch.
-- Additive only. Run prisma/sql/postgis.sql afterwards for the rules that use the
-- new enum values (Postgres cannot use a new enum value in the transaction that adds it).
--
-- Rollback (enum values cannot be dropped; unused values are harmless):
--   DELETE FROM "PaymentControl" WHERE country = 'TH';
--   ALTER TABLE "PaymentControl" DROP CONSTRAINT payment_control_country,
--     ADD CONSTRAINT payment_control_country CHECK ("country" IN ('PH', 'AE', 'SA'));
--   ALTER TABLE "Agent" DROP COLUMN IF EXISTS "thaiCompanyNumber", DROP COLUMN IF EXISTS "thaiAssociationNumber";

-- AlterEnum
ALTER TYPE "Country" ADD VALUE IF NOT EXISTS 'TH';
ALTER TYPE "LicenseType" ADD VALUE IF NOT EXISTS 'TH_AGENT';

-- Several agents can share one company, so neither is unique
ALTER TABLE "Agent" ADD COLUMN IF NOT EXISTS "thaiCompanyNumber" TEXT;      -- DBD juristic person number, 13 digits
ALTER TABLE "Agent" ADD COLUMN IF NOT EXISTS "thaiAssociationNumber" TEXT;  -- e.g. "TREBA 1234"

-- New checkouts start switched off in Thailand: turn on once the business is
-- registered for Thai VAT on e-services (7%) and Stripe Tax is set up for it.
ALTER TABLE "PaymentControl" DROP CONSTRAINT IF EXISTS payment_control_country;
ALTER TABLE "PaymentControl" ADD CONSTRAINT payment_control_country CHECK ("country" IN ('PH', 'AE', 'SA', 'TH'));
INSERT INTO "PaymentControl" ("country", "checkoutEnabled", note)
VALUES ('TH', false, 'Off until Thai VAT registration and Stripe Tax are set up')
ON CONFLICT DO NOTHING;
