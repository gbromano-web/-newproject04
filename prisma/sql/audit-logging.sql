-- Database audit trail (pgaudit): who changed what, including people and AI tools
-- using the "postgres" account (Supabase dashboard SQL editor, connected AI assistants).
-- The website itself uses gsp_app (prisma/sql/app-role.sql) and records its own actions
-- in "AuditLog", so its routine queries are not logged here.
-- Logs: Supabase → Logs → Postgres (kept 1 day on Free, 7 days on Pro); search "AUDIT:".
-- Re-run safe. Rollback: ALTER ROLE postgres RESET pgaudit.log; DROP EXTENSION pgaudit;
-- In the extensions schema, not public: its event-trigger functions must not be callable over the Data API (live: 18_pgaudit_to_extensions_schema)
CREATE EXTENSION IF NOT EXISTS pgaudit WITH SCHEMA extensions;
-- While the site still connects as postgres: schema and permission changes, and every write
ALTER ROLE postgres SET pgaudit.log TO 'ddl, role, write';
ALTER ROLE gsp_app SET pgaudit.log TO 'none';
-- After the site has moved to gsp_app (playbook 7.8), log reads by people and AI tools too:
--   ALTER ROLE postgres SET pgaudit.log TO 'all';
