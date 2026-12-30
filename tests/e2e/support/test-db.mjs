// Throwaway Postgres for the auth test suite: the site's real schema and
// database rules (PostGIS columns stored as text, since PGlite has no PostGIS),
// plus the test accounts. Served over the Postgres protocol so the site
// connects exactly as it does to Supabase. In memory: every run starts clean.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const PORT = Number(process.env.TEST_DB_PORT || 54330);
const prisma = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../prisma");

const withoutPostgis = (sql) =>
  sql
    .replace(/CREATE EXTENSION[^;]*;/g, "")
    .replace(/CREATE SCHEMA IF NOT EXISTS extensions;/g, "")
    .replace(/geography\(Point, 4326\)|geometry\(MultiPolygon, 4326\)/g, "text")
    .replace(/CREATE INDEX[^;]*USING GIST[^;]*;/g, "")
    // The lat/lng → geography trigger needs PostGIS functions
    .replace(/-- ─── Geo sync[\s\S]*?(?=-- ─── Price per sqm)/, "");

const db = await PGlite.create();
for (const dir of fs.readdirSync(path.join(prisma, "migrations")).filter((d) => /^\d+_/.test(d) && !(process.env.AUTH_TEST_WITHOUT_CRM && d === "10_crm_connection")).sort((a, b) => parseInt(a) - parseInt(b))) {
  await db.exec(withoutPostgis(fs.readFileSync(path.join(prisma, "migrations", dir, "migration.sql"), "utf8")));
}
await db.exec(withoutPostgis(fs.readFileSync(path.join(prisma, "sql", "postgis.sql"), "utf8")));

// Supabase Auth's users table, as far as the site reads it (agent applications for /admin)
await db.exec(`
CREATE SCHEMA IF NOT EXISTS auth;
CREATE TABLE IF NOT EXISTS auth.users (
  id uuid PRIMARY KEY, email text NOT NULL, email_confirmed_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
  raw_user_meta_data jsonb NOT NULL DEFAULT '{}'
);
-- What the site reads (prisma/sql/app-role.sql)
CREATE SCHEMA IF NOT EXISTS private;
CREATE OR REPLACE VIEW private.applicant_accounts AS
  SELECT id, email, email_confirmed_at, created_at, raw_user_meta_data FROM auth.users WHERE raw_user_meta_data ? 'application';`);

// Test accounts. User.id = the auth user id in tests/e2e/support/mock-auth.mjs
await db.exec(`
INSERT INTO "User"(id, email, role, "updatedAt") VALUES
  ('u_agent', 'agent@test.local', 'AGENT', now()),
  ('u_new', 'newagent@test.local', 'AGENT', now()),
  ('u_short', 'shortlived@test.local', 'AGENT', now()),
  ('u_unlinked', 'unlinked@test.local', 'BUYER', now()),
  ('u_uae', 'uae@test.local', 'AGENT', now()),
  ('u_saudi', 'saudi@test.local', 'AGENT', now()),
  ('u_thai', 'thai@test.local', 'AGENT', now()),
  ('u_uk', 'uk@test.local', 'AGENT', now()),
  ('u_my', 'my@test.local', 'AGENT', now());
INSERT INTO "Agency"(id, name, slug, "updatedAt") VALUES ('ag_test', 'Test Realty', 'test-realty', now());
INSERT INTO "Agent"(id, "userId", "agencyId", "licenseType", "prcLicenseNumber", "uaeRegulator", "uaeBrokerNumber", "uaeOfficeNumber", "displayName", mobile, verification, "updatedAt") VALUES
  ('a_agent', 'u_agent', 'ag_test', 'REAL_ESTATE_BROKER', '0099999', NULL, NULL, NULL, 'Maria Santos', '+639990000001', 'VERIFIED', now()),
  ('a_new', 'u_new', 'ag_test', 'UAE_BROKER', NULL, 'RERA BRN', '12345', '6789', 'Nadia Rahman', '+971500000001', 'VERIFIED', now()),
  ('a_short', 'u_short', 'ag_test', 'REAL_ESTATE_BROKER', '0088888', NULL, NULL, NULL, 'Sam Cruz', '+639990000002', 'VERIFIED', now()),
  ('a_uae', 'u_uae', NULL, 'UAE_BROKER', NULL, 'RERA BRN', '54321', '9876', 'Omar Saeed', '+971500000009', 'VERIFIED', now());
INSERT INTO "Agent"(id, "userId", "licenseType", "falLicenseNumber", "displayName", mobile, "whatsappNumber", verification, "updatedAt") VALUES
  ('a_saudi', 'u_saudi', 'SA_BROKER', '1100012345', 'Faisal Alharbi', '+966500000001', '966500000001', 'VERIFIED', now());
INSERT INTO "Agent"(id, "userId", "licenseType", "thaiCompanyNumber", "thaiAssociationNumber", "displayName", mobile, "whatsappNumber", verification, "updatedAt") VALUES
  ('a_thai', 'u_thai', 'TH_AGENT', '0105561234567', 'TREBA 1234', 'Somchai Rattanakorn', '+66812345678', '66812345678', 'VERIFIED', now());
INSERT INTO "Agent"(id, "userId", "licenseType", "ukRedressScheme", "ukRedressNumber", "displayName", mobile, languages, verification, "updatedAt") VALUES
  ('a_uk', 'u_uk', 'UK_AGENT', 'TPO', 'T01234', 'Emma Clarke', '+447700900123', ARRAY['English'], 'VERIFIED', now());
INSERT INTO "Agent"(id, "userId", "licenseType", "myAgentNumber", "myFirmNumber", "displayName", mobile, "whatsappNumber", languages, verification, "updatedAt") VALUES
  ('a_my', 'u_my', 'MY_AGENT', 'REN 12345', 'E (1) 1234', 'Aisyah Rahman', '+60123456789', '60123456789', ARRAY['English', 'Malay'], 'VERIFIED', now());
INSERT INTO "Lead"(id, "agentId", channel, name, email, message, "updatedAt") VALUES
  ('l_agent', 'a_agent', 'INQUIRY', 'Ana Reyes', 'ana@example.com', 'Is parking included?', now()),
  ('l_new', 'a_new', 'INQUIRY', 'Omar Haddad', 'omar@example.com', 'Is the unit vacant?', now());
`);

// Reference data (locations, amenities) generated from prisma/seed.ts, as on Supabase
const root = path.resolve(prisma, "..");
const seedSql = execFileSync(process.execPath, [path.join(root, "node_modules/tsx/dist/cli.mjs"), "scripts/seed-sql.mts"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 });
await db.exec(seedSql);

// One live listing in each country, for the site checks
await db.exec(`
INSERT INTO "Property"(id, reference, slug, title, description, "listingType", "propertyType", status, price, "floorAreaSqm", bedrooms, bathrooms,
  "locationId", lat, lng, "agentId", "publishedAt", "foreignOwnershipEligible", "adPermitNumber", "updatedAt")
SELECT 'p_ph', 'GSP-PH1', 'test-bgc-2br-condo', 'Test 2BR condo in BGC', 'Bright corner unit near High Street.', 'SALE', 'CONDOMINIUM', 'ACTIVE', 12500000, 68, 2, 2,
  id, 14.5509, 121.0509, 'a_agent', now() - interval '1 day', true, NULL, now()
FROM "Location" WHERE slug = 'national-capital-region/metro-manila/taguig/bonifacio-global-city';
INSERT INTO "Property"(id, reference, slug, title, description, "listingType", "propertyType", status, price, "floorAreaSqm", bedrooms, bathrooms,
  "locationId", lat, lng, "agentId", "publishedAt", "foreignOwnershipEligible", "adPermitNumber", "updatedAt")
SELECT 'p_ae', 'GSP-AE1', 'test-dubai-marina-2br', 'Test 2BR marina apartment', 'Full marina views, walk to JBR.', 'SALE', 'CONDOMINIUM', 'ACTIVE', 2450000, 116, 2, 3,
  id, 25.0805, 55.1403, 'a_new', now() - interval '2 day', true, '7100001234', now()
FROM "Location" WHERE slug = 'uae/dubai/dubai-marina';
INSERT INTO "Property"(id, reference, slug, title, description, "listingType", "propertyType", status, price, "floorAreaSqm", "lotAreaSqm", bedrooms, bathrooms,
  "locationId", lat, lng, "agentId", "publishedAt", "foreignOwnershipEligible", "adPermitNumber", "updatedAt")
SELECT 'p_sa', 'GSP-SA1', 'test-riyadh-malqa-villa', 'Test 5BR villa in Al Malqa', 'Corner villa with a garden and a private pool.', 'SALE', 'HOUSE_AND_LOT', 'ACTIVE', 3200000, 420, 375, 5, 6,
  id, 24.808, 46.61, 'a_saudi', now() - interval '3 day', true, '7200012345', now()
FROM "Location" WHERE slug = 'saudi/riyadh/al-malqa';
INSERT INTO "Property"(id, reference, slug, title, description, "listingType", "propertyType", status, price, "floorAreaSqm", bedrooms, bathrooms,
  "locationId", lat, lng, "agentId", "publishedAt", "foreignOwnershipEligible", "updatedAt")
SELECT 'p_th', 'GSP-TH1', 'test-thonglor-1br-condo', 'Test 1BR condo near BTS Thong Lo', 'High floor, city view, pool and gym, five minutes to the BTS.', 'SALE', 'CONDOMINIUM', 'ACTIVE', 6500000, 45, 1, 1,
  id, 13.7246, 100.5786, 'a_thai', now() - interval '4 day', true, now()
FROM "Location" WHERE slug = 'thailand/bangkok/thong-lo';
INSERT INTO "Property"(id, reference, slug, title, description, "listingType", "propertyType", status, price, "floorAreaSqm", bedrooms, bathrooms,
  "locationId", lat, lng, "agentId", "publishedAt", tenure, "leaseYearsRemaining", "serviceChargeYearly", "groundRentYearly", "councilTaxBand", "epcRating", "updatedAt")
SELECT 'p_uk', 'GSP-GB1', 'test-islington-2bed-flat', 'Test two-bedroom flat in Islington', 'Second-floor flat with a balcony, five minutes to Angel station.', 'SALE', 'CONDOMINIUM', 'ACTIVE', 650000, 70, 2, 1,
  id, 51.5362, -0.1033, 'a_uk', now() - interval '5 day', 'LEASEHOLD', 118, 1800, 250, 'D', 'C', now()
FROM "Location" WHERE slug = 'uk/london/islington';
INSERT INTO "Property"(id, reference, slug, title, description, "listingType", "propertyType", status, price, "floorAreaSqm", bedrooms, bathrooms,
  "locationId", lat, lng, "agentId", "publishedAt", tenure, "foreignOwnershipEligible", "updatedAt")
SELECT 'p_my', 'GSP-MY1', 'test-mont-kiara-3br-condo', 'Test 3-bedroom condo in Mont Kiara', 'High-floor condo with a pool, near the international schools.', 'SALE', 'CONDOMINIUM', 'ACTIVE', 1200000, 130, 3, 2,
  id, 3.1717, 101.6503, 'a_my', now() - interval '6 day', 'FREEHOLD', true, now()
FROM "Location" WHERE slug = 'malaysia/kuala-lumpur/mont-kiara';
`);

const server = new PGLiteSocketServer({ db, port: PORT, host: "127.0.0.1", maxConnections: 20 });
await server.start();
console.log(`test db on ${PORT}`);
