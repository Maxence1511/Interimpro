-- Tâches planifiées (équivalent des deux workflows Base44).
-- Avant ou après : enregistrer l'adresse du projet dans le coffre Supabase (voir README) :
--   select vault.create_secret('https://<ref>.supabase.co', 'project_url');
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- Secret partagé entre le planificateur et les fonctions, généré dans la base.
select vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'cron_secret')
where not exists (select 1 from vault.secrets where name = 'cron_secret');

create or replace function public.check_cron_secret(secret text) returns boolean
language sql security definer set search_path = public as $$
  -- paramètre qualifié : le coffre a lui aussi une colonne « secret »
  select exists (select 1 from vault.decrypted_secrets d where d.name = 'cron_secret' and d.decrypted_secret = check_cron_secret.secret)
$$;
revoke execute on function public.check_cron_secret(text) from public, anon, authenticated;
grant execute on function public.check_cron_secret(text) to service_role;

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
