-- Calls the site every 5 minutes, so that changes in the CRM appear and waiting inquiries are sent.
-- Vercel's free plan runs its own schedules only once a day (vercel.json has that nightly run too).
-- Needs pg_cron and pg_net (Supabase: Database > Extensions). Safe to re-run.
-- First, once, with the value of CRON_SECRET in Vercel:
--   SELECT vault.create_secret('<CRON_SECRET>', 'site_cron_secret');
-- To stop it: SELECT cron.unschedule('crm-sync');
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;
SELECT cron.schedule('crm-sync', '*/5 * * * *', $$
  SELECT net.http_get(
    url := 'https://gosearchproperty.com/api/cron/crm-sync',
    headers := jsonb_build_object('Authorization', 'Bearer ' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'site_cron_secret')),
    timeout_milliseconds := 60000
  )
  WHERE EXISTS (SELECT 1 FROM public."CrmConnection")
$$);
