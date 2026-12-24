-- Least-privilege database account for the website: gsp_app.
-- The site used to connect as "postgres" (bypasses every rule, can change the schema,
-- reads auth password hashes). gsp_app can only do what the site's code does:
--   * read/write the tables it uses, with only the operations it uses (no TRUNCATE, no DDL)
--   * read agent applications through private.applicant_accounts, a view of five columns of
--     auth.users (never password hashes or tokens); it has no access to the auth schema itself
--   * nothing in storage, cron, vault or other schemas; no unused tables
-- BYPASSRLS: every public table has RLS on with no policies, which is what keeps the
-- public API (anon/authenticated) out; the site enforces per-agent access in code.
-- Created NOLOGIN. To switch the site over (owner, playbook 7.8):
--   ALTER ROLE gsp_app WITH LOGIN PASSWORD '<long random password>';
--   then DATABASE_URL in Vercel = the pooler URL with user gsp_app.<project ref>
-- Re-run safe. Keep in step with the queries in src/ (playbook 7.8 lists how to check).
-- Rollback: point DATABASE_URL back to POSTGRES_URL's value (or delete it), redeploy,
--   then ALTER ROLE gsp_app NOLOGIN;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'gsp_app') THEN
    CREATE ROLE gsp_app NOLOGIN NOINHERIT NOCREATEDB NOCREATEROLE BYPASSRLS CONNECTION LIMIT 60;
  END IF;
END $$;
ALTER ROLE gsp_app SET statement_timeout = '10s';
ALTER ROLE gsp_app SET idle_in_transaction_session_timeout = '30s';

GRANT USAGE ON SCHEMA public, extensions TO gsp_app;
REVOKE CREATE ON SCHEMA public FROM gsp_app;

-- Start from nothing, then grant exactly what the code uses
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM gsp_app;
GRANT SELECT                         ON "Agency", "Amenity", "Location", "NearbyPlace", "PaymentControl", "PropertyAmenity" TO gsp_app;
GRANT SELECT, INSERT, UPDATE         ON "Agent", "Lead", "Property", "User" TO gsp_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON "PropertyMedia", "RateLimit" TO gsp_app;
GRANT SELECT, INSERT, DELETE         ON "StripeEvent" TO gsp_app;
GRANT SELECT, INSERT                 ON "ApplicationDecision", "LeadEvent" TO gsp_app;
GRANT SELECT, INSERT, UPDATE         ON "DataRequest" TO gsp_app; -- Leads CRM (16_leads_crm): no deletes, a request is closed
GRANT SELECT, INSERT, UPDATE, DELETE ON "DevicePushToken" TO gsp_app; -- mobile app push (19_device_push_tokens): tokens are removed on sign-out
GRANT SELECT, INSERT, UPDATE, DELETE ON "CrmConnection" TO gsp_app; -- CRM connection (10_crm_connection)
GRANT SELECT, INSERT, UPDATE         ON "CrmLeadDelivery" TO gsp_app;
GRANT INSERT                         ON "AuditLog", "PriceChange" TO gsp_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO gsp_app;

-- Admin screen: applications live in Supabase Auth. Supabase doesn't let postgres pass on
-- access to the auth schema, so the site reads a view owned by postgres in the private
-- schema (not exposed by the Data API). Live as 14_applicant_accounts_view.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon;
CREATE OR REPLACE VIEW private.applicant_accounts AS
  SELECT id, email, email_confirmed_at, created_at, raw_user_meta_data
    FROM auth.users
   WHERE raw_user_meta_data ? 'application';
REVOKE ALL ON private.applicant_accounts FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA private TO gsp_app;
GRANT SELECT ON private.applicant_accounts TO gsp_app;
REVOKE ALL ON auth.users FROM gsp_app;

-- Not the site's job: maintenance functions run from pg_cron as postgres
REVOKE ALL ON FUNCTION public.erase_user(text, text, text), public.purge_old_leads(integer), public.enforce_plan_limits(interval) FROM PUBLIC, gsp_app;
