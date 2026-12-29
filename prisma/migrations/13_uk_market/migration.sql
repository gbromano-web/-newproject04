-- United Kingdom market: the country, agents (no licence in the UK: membership of
-- an approved redress scheme instead, or the Scottish Letting Agent Register),
-- listing "material information" (tenure, council tax, EPC, deposit) and a
-- payment switch. Additive only. Run prisma/sql/postgis.sql afterwards for the
-- rules that use the new enum values.
--
-- Rollback (enum values cannot be dropped; unused values are harmless):
--   DELETE FROM "PaymentControl" WHERE country = 'GB';
--   ALTER TABLE "PaymentControl" DROP CONSTRAINT payment_control_country,
--     ADD CONSTRAINT payment_control_country CHECK ("country" IN ('PH', 'AE', 'SA', 'TH'));
--   ALTER TABLE "Agent" DROP COLUMN IF EXISTS "ukRedressScheme", DROP COLUMN IF EXISTS "ukRedressNumber",
--     DROP COLUMN IF EXISTS "ukLettingAgentNumber";
--   ALTER TABLE "Property" DROP COLUMN IF EXISTS tenure, DROP COLUMN IF EXISTS "leaseYearsRemaining",
--     DROP COLUMN IF EXISTS "serviceChargeYearly", DROP COLUMN IF EXISTS "groundRentYearly",
--     DROP COLUMN IF EXISTS "councilTaxBand", DROP COLUMN IF EXISTS "epcRating", DROP COLUMN IF EXISTS "depositAmount";

-- AlterEnum
ALTER TYPE "Country" ADD VALUE IF NOT EXISTS 'GB';
ALTER TYPE "LicenseType" ADD VALUE IF NOT EXISTS 'UK_AGENT';

ALTER TABLE "Agent" ADD COLUMN IF NOT EXISTS "ukRedressScheme" TEXT;       -- 'TPO' or 'PRS'
ALTER TABLE "Agent" ADD COLUMN IF NOT EXISTS "ukRedressNumber" TEXT;
ALTER TABLE "Agent" ADD COLUMN IF NOT EXISTS "ukLettingAgentNumber" TEXT;  -- Scotland: LARN1234567
ALTER TABLE "Agent" DROP CONSTRAINT IF EXISTS agent_uk_redress_scheme;
ALTER TABLE "Agent" ADD CONSTRAINT agent_uk_redress_scheme CHECK ("ukRedressScheme" IS NULL OR "ukRedressScheme" IN ('TPO', 'PRS'));

ALTER TABLE "Property" ADD COLUMN IF NOT EXISTS tenure TEXT;
ALTER TABLE "Property" ADD COLUMN IF NOT EXISTS "leaseYearsRemaining" INTEGER;
ALTER TABLE "Property" ADD COLUMN IF NOT EXISTS "serviceChargeYearly" DECIMAL(12, 2);
ALTER TABLE "Property" ADD COLUMN IF NOT EXISTS "groundRentYearly" DECIMAL(12, 2);
ALTER TABLE "Property" ADD COLUMN IF NOT EXISTS "councilTaxBand" TEXT;
ALTER TABLE "Property" ADD COLUMN IF NOT EXISTS "epcRating" TEXT;
ALTER TABLE "Property" ADD COLUMN IF NOT EXISTS "depositAmount" DECIMAL(12, 2);
ALTER TABLE "Property" DROP CONSTRAINT IF EXISTS property_uk_values;
ALTER TABLE "Property" ADD CONSTRAINT property_uk_values CHECK (
  (tenure IS NULL OR tenure IN ('FREEHOLD', 'LEASEHOLD', 'SHARE_OF_FREEHOLD', 'COMMONHOLD'))
  AND ("councilTaxBand" IS NULL OR "councilTaxBand" IN ('A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'RATES', 'EXEMPT'))
  AND ("epcRating" IS NULL OR "epcRating" IN ('A', 'B', 'C', 'D', 'E', 'F', 'G', 'EXEMPT'))
  AND ("leaseYearsRemaining" IS NULL OR "leaseYearsRemaining" BETWEEN 0 AND 999)
  AND ("serviceChargeYearly" IS NULL OR "serviceChargeYearly" >= 0)
  AND ("groundRentYearly" IS NULL OR "groundRentYearly" >= 0)
  AND ("depositAmount" IS NULL OR "depositAmount" >= 0));

-- New checkouts start switched off in the UK: turn on once the business is
-- registered for UK VAT on digital services (20%) and Stripe Tax is set up for it.
ALTER TABLE "PaymentControl" DROP CONSTRAINT IF EXISTS payment_control_country;
ALTER TABLE "PaymentControl" ADD CONSTRAINT payment_control_country CHECK ("country" IN ('PH', 'AE', 'SA', 'TH', 'GB'));
INSERT INTO "PaymentControl" ("country", "checkoutEnabled", note)
VALUES ('GB', false, 'Off until UK VAT registration and Stripe Tax are set up')
ON CONFLICT DO NOTHING;
