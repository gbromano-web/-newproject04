-- Saudi Arabia market: the country, REGA FAL-licensed brokers and a payment switch.
-- Additive only; no existing row changes. Run prisma/sql/postgis.sql afterwards for
-- the licence and listing rules that use the new enum values (Postgres cannot use a
-- new enum value in the same transaction that adds it).
--
-- Rollback (enum values cannot be dropped; unused values are harmless):
--   DELETE FROM "PaymentControl" WHERE country = 'SA';
--   ALTER TABLE "PaymentControl" DROP CONSTRAINT payment_control_country,
--     ADD CONSTRAINT payment_control_country CHECK ("country" IN ('PH', 'AE'));
--   DROP INDEX IF EXISTS "Agent_falLicenseNumber_key";
--   ALTER TABLE "Agent" DROP COLUMN IF EXISTS "falLicenseNumber";

-- AlterEnum
ALTER TYPE "Country" ADD VALUE IF NOT EXISTS 'SA';
ALTER TYPE "LicenseType" ADD VALUE IF NOT EXISTS 'SA_BROKER';

-- REGA FAL licence (brokerage and marketing), one agent per licence
ALTER TABLE "Agent" ADD COLUMN IF NOT EXISTS "falLicenseNumber" TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS "Agent_falLicenseNumber_key" ON "Agent"("falLicenseNumber");

-- New checkouts start switched off in Saudi Arabia: turn on once the business is
-- registered for Saudi VAT (15%) and Stripe Tax is set up for it.
ALTER TABLE "PaymentControl" DROP CONSTRAINT IF EXISTS payment_control_country;
ALTER TABLE "PaymentControl" ADD CONSTRAINT payment_control_country CHECK ("country" IN ('PH', 'AE', 'SA'));
INSERT INTO "PaymentControl" ("country", "checkoutEnabled", note)
VALUES ('SA', false, 'Off until Saudi VAT registration and Stripe Tax are set up')
ON CONFLICT DO NOTHING;
