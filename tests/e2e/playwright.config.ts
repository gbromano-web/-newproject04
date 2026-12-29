import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { AUTH_PORT, BASE_URL, CRM_PORT, DB_PORT, PORTAL_SECRET, SITE_PORT } from "./support/ports";

const root = path.resolve(__dirname, "../..");

/**
 * End-to-end tests: agent sign-up, invitations, password reset, sign-in,
 * sessions and security (auth), plus the public site in both countries
 * (site). Runs the real site (production build) against a local stand-in for
 * Supabase Auth and a throwaway Postgres, so no real accounts or data are
 * touched. Run: npm run test:e2e (everything) or npm run test:auth
 *
 * AUTH_TEST_SKIP_BUILD=1 reuses the last test build (faster local reruns).
 */
const crmEnv = {
  // The CRM is a stand-in that crm.spec.ts starts itself. Point these at a real one to test both together
  CRM_ADDRESS: process.env.AUTH_TEST_CRM_ADDRESS ?? `http://127.0.0.1:${CRM_PORT}/api/site/v1`,
  CRM_PHOTO_PREFIX: process.env.AUTH_TEST_CRM_PHOTOS ?? "https://crm-test.supabase.co/storage/v1/object/public/photos/",
  CRM_PORTAL_SECRET: PORTAL_SECRET,
  // AUTH_TEST_ONE_PRICE_LIST=1 runs only shared-pricing.spec.ts, with the price list shared with the CRM
  ONE_PRICE_LIST: process.env.AUTH_TEST_ONE_PRICE_LIST ?? "",
  CRM_KEY_SECRET: Buffer.alloc(32, 7).toString("base64"),
};

const siteEnv = {
  NEXT_DIST_DIR: ".next-auth-test",
  NEXT_PUBLIC_LISTINGS_SOURCE: "database",
  NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${AUTH_PORT}`,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "test-publishable-key",
  NEXT_PUBLIC_SITE_URL: BASE_URL,
  DATABASE_URL: `postgresql://postgres:postgres@127.0.0.1:${DB_PORT}/postgres`,
  DATABASE_POOL_MAX: "3",
  LEAD_IP_SALT: "auth-test-salt",
  // Breached-password lookups go to the stand-in, never to the real service
  PWNED_PASSWORDS_URL: `http://127.0.0.1:${AUTH_PORT}/pwned`,
  // Forms submitted faster than this are treated as bots (production: 3 s)
  SIGNUP_MIN_SECONDS: "2",
  // Home-page listings are cached (60 s in production); 1 s here so tests see changes quickly
  LISTINGS_REVALIDATE_SECONDS: "1",
  // Stripe calls go to the stand-in in mock-auth.mjs; webhooks are signed with this test secret
  STRIPE_SECRET_KEY: "sk_test_e2e",
  STRIPE_WEBHOOK_SECRET: "whsec_e2e_test_secret",
  STRIPE_API_BASE: `http://127.0.0.1:${AUTH_PORT}`,
  // Daily reconciliation endpoint (Vercel cron sends it as a Bearer token)
  CRON_SECRET: "e2e-cron-secret",
  // Email goes to the Resend stand-in; admin is admin@test.local
  RESEND_API_KEY: "re_test_e2e",
  RESEND_API_BASE: `http://127.0.0.1:${AUTH_PORT}`,
  EXPO_PUSH_URL: `http://127.0.0.1:${AUTH_PORT}/--/api/v2/push/send`,
  EMAIL_FROM: "Go Search Property <hello@test.local>",
  ADMIN_EMAILS: "admin@test.local",
  // Saudi Arabia is switched on in tests (production: once the portal holds its REGA FAL licence)
  NEXT_PUBLIC_SA_FAL_LICENCE: "7000000001",
  // The UK is switched on in tests (production: NEXT_PUBLIC_UK_LIVE=1 once it opens)
  NEXT_PUBLIC_UK_LIVE: "1",
  // AUTH_TEST_WITHOUT_CRM=1 tests the site as it is before the CRM is set up: no settings, no migration 10
  ...(process.env.AUTH_TEST_WITHOUT_CRM ? {} : crmEnv),
};

export default defineConfig({
  testDir: ".",
  testMatch: process.env.AUTH_TEST_ONE_PRICE_LIST ? /shared-pricing\.spec\.ts$/ : /.*\.spec\.ts$/,
  testIgnore: process.env.AUTH_TEST_ONE_PRICE_LIST ? undefined : process.env.AUTH_TEST_WITHOUT_CRM ? /(crm|shared-pricing)\.spec\.ts$/ : /shared-pricing\.spec\.ts$/,
  // One shared Auth stand-in and database: run tests one at a time
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [["list"], ["github"]] : [["list"]],
  outputDir: path.join(root, "test-results"),
  use: {
    baseURL: BASE_URL,
    // The site's CSP has upgrade-insecure-requests, which would send its own
    // scripts to https:// on this plain-http test server
    bypassCSP: true,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node tests/e2e/support/mock-auth.mjs",
      cwd: root,
      url: `http://127.0.0.1:${AUTH_PORT}/__health`,
      reuseExistingServer: false,
      env: { MOCK_AUTH_PORT: String(AUTH_PORT), MOCK_SITE_URL: BASE_URL },
    },
    {
      command: "node tests/e2e/support/test-db.mjs",
      cwd: root,
      port: DB_PORT,
      reuseExistingServer: false,
      timeout: 60_000,
      env: { TEST_DB_PORT: String(DB_PORT) },
    },
    {
      command: `${process.env.AUTH_TEST_SKIP_BUILD ? "" : "npx next build && "}npx next start -p ${SITE_PORT}`,
      cwd: root,
      url: `${BASE_URL}/api/health`,
      reuseExistingServer: false,
      timeout: 420_000,
      env: siteEnv,
      stdout: "ignore",
      stderr: "pipe",
    },
  ],
});
