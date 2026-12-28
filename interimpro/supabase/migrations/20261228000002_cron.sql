-- Tâches planifiées (équivalent des deux workflows Base44).
-- Avant : enregistrer les deux secrets dans le coffre Supabase (voir README) :
--   select vault.create_secret('https://<ref>.supabase.co', 'project_url');
--   select vault.create_secret('<valeur de CRON_SECRET>', 'cron_secret');
create extension if not exists pg_cron;
create extension if not exists pg_net;

create or replace function public.call_scheduled_function(fn text) returns bigint
language sql security definer set search_path = public as $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/' || fn,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret',
      (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    body := '{}'::jsonb
  )
$$;
revoke execute on function public.call_scheduled_function(text) from public, anon, authenticated;

select cron.schedule('gcal-auto-sync', '*/30 * * * *', $$select public.call_scheduled_function('gcalAutoSync')$$);
select cron.schedule('inactivity-check', '0 6 1 * *', $$select public.call_scheduled_function('inactivityCheck')$$);
