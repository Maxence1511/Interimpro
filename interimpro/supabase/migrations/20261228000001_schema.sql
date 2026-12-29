-- InterimPro : reprise du modèle de données Base44.
-- Comme sur Base44, chaque ligne appartient à l'adresse e-mail qui l'a créée (created_by),
-- ce qui permet de réimporter les données existantes avant même que les comptes soient recréés.
-- Les dates saisies dans l'application restent en texte ISO, au même format que Base44.

-- Repart de zéro si les tables du premier essai de migration existent : elles sont conservées à part.
create schema if not exists legacy;
do $$
declare t text;
begin
  foreach t in array array['missions','etablissements','user_profiles','user_preferences','google_calendar_sync'] loop
    if to_regclass('public.' || t) is not null then
      execute format('alter table public.%I set schema legacy', t);
    end if;
  end loop;
end $$;
drop trigger if exists on_auth_user_created on auth.users;

create table public.app_users (
  email text primary key,
  full_name text,
  role text not null default 'user' check (role in ('admin','user')),
  created_date timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  inactivity_reminds_sent int not null default 0
);

create table public.missions (
  titre text not null,
  etablissement_id text not null,
  date_debut text, date_fin text,
  pause_heures double precision default 1,
  heures double precision,
  statut text not null default 'a_venir' check (statut in ('en_attente','a_venir','passee','archive')),
  contrat_signe boolean default false,
  fiche_paie_recue boolean default false,
  salaire_recu boolean default false,
  date_contrat_signe text, date_fiche_paie_recue text, date_salaire_recu text,
  majoration_nuit boolean default false,
  majoration_dimanche boolean default false,
  majoration_ferie boolean default false,
  maj_j2_dimanche boolean default false,
  maj_j2_ferie boolean default false,
  taux_majoration double precision default 0,
  salaire_estime double precision,
  salaire_reel double precision,
  notes text,
  date_archive text,
  fiche_paie_url text, fiche_paie_nom text,
  source text default 'manual' check (source in ('manual','google_calendar')),
  google_calendar_event_id text, google_calendar_synced_at text
);

create table public.etablissements (
  nom text not null,
  groupe text,
  type text check (type in ('EHPAD','Clinique','Hôpital','Laboratoire','Rééducation','Psychiatrie','Maison de Santé','Autre','')),
  type_personnalise text,
  ville text, code_postal_ville text,
  taux_horaire double precision not null,
  telephone text, email text, notes text,
  creneaux jsonb default '[]',
  archived boolean default false,
  date_archive text
);

create table public.user_preferences (
  objectif_heures_mensuel double precision default 151.67,
  couleur_theme text default 'teal',
  mode_sombre boolean default true,
  langue text default 'fr',
  domiciliations jsonb default '[]',
  description text
);

create table public.user_profiles (
  first_name text, last_name text, nom_complet text, telephone text,
  date_naissance text, statut text, specialite text, photo_url text,
  subscription_status text check (subscription_status in ('active','inactive','trialing')),
  subscription_plan text check (subscription_plan in ('monthly','annual')),
  subscription_end_date text,
  stripe_customer_id text, stripe_subscription_id text,
  legal_accepted_at text,
  description text
);

create table public.google_calendar_sync (
  calendar_id text, calendar_name text, google_account_email text,
  last_sync_at text,
  auto_sync_enabled boolean default false,
  events_processed double precision default 0,
  sync_from_date text,
  sync_history jsonb default '[]',
  description text
);

create table public.sync_state (
  key text not null,
  sync_token text, calendar_id text, description text
);

create function public.current_email() returns text language sql stable as
  $$ select lower(auth.jwt() ->> 'email') $$;

-- Renseigne le propriétaire et les dates ; un utilisateur ne peut pas les falsifier.
create function public.set_owner_columns() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    if auth.role() = 'authenticated' then
      new.created_by := public.current_email();
      new.created_date := now();
    end if;
  else
    new.id := old.id;
    new.created_by := old.created_by;
    new.created_date := old.created_date;
  end if;
  new.updated_date := now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['missions','etablissements','user_preferences','user_profiles','google_calendar_sync','sync_state'] loop
    execute format($f$
      alter table public.%1$I
        add column id text primary key default gen_random_uuid()::text,
        add column created_by text not null,
        add column created_date timestamptz not null default now(),
        add column updated_date timestamptz not null default now();
      create index on public.%1$I (created_by);
      create trigger set_owner before insert or update on public.%1$I
        for each row execute function public.set_owner_columns();
      alter table public.%1$I enable row level security;
      create policy owner_all on public.%1$I for all to authenticated
        using (created_by = public.current_email())
        with check (created_by = public.current_email());
    $f$, t);
  end loop;
end $$;

-- L'abonnement n'est modifiable que par le serveur (webhook Stripe).
create function public.protect_subscription() returns trigger language plpgsql as $$
begin
  if auth.role() = 'authenticated' then
    if tg_op = 'INSERT' then
      new.subscription_status := null; new.subscription_plan := null; new.subscription_end_date := null;
      new.stripe_customer_id := null; new.stripe_subscription_id := null;
    else
      new.subscription_status := old.subscription_status; new.subscription_plan := old.subscription_plan;
      new.subscription_end_date := old.subscription_end_date;
      new.stripe_customer_id := old.stripe_customer_id; new.stripe_subscription_id := old.stripe_subscription_id;
    end if;
  end if;
  return new;
end $$;
create trigger protect_subscription before insert or update on public.user_profiles
  for each row execute function public.protect_subscription();

alter table public.app_users enable row level security;
create policy read_own on public.app_users for select to authenticated using (email = public.current_email());

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into app_users (email, full_name)
  values (lower(new.email), coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'))
  on conflict (email) do update set full_name = coalesce(app_users.full_name, excluded.full_name);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Comptes déjà créés avant cette migration
insert into public.app_users (email, full_name)
select lower(email), coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name')
from auth.users where email is not null
on conflict (email) do nothing;

create function public.touch_last_seen() returns void language sql security definer set search_path = public as $$
  update app_users set last_seen = now(), inactivity_reminds_sent = 0 where email = lower(auth.jwt() ->> 'email')
$$;
revoke execute on function public.touch_last_seen() from public, anon;
grant execute on function public.touch_last_seen() to authenticated;

-- Jetons Google et journal des e-mails : réservés au serveur (aucune règle d'accès client).
create table public.gcal_tokens (
  email text primary key,
  google_email text,
  refresh_token text not null,
  updated_at timestamptz not null default now()
);
alter table public.gcal_tokens enable row level security;

create table public.email_log (
  id bigint generated always as identity primary key,
  sender text not null,
  recipient text not null,
  sent_at timestamptz not null default now()
);
alter table public.email_log enable row level security;

-- Fiches de paie et photos : espace privé, un dossier par utilisateur.
insert into storage.buckets (id, name, public, file_size_limit)
values ('documents', 'documents', false, 10485760) on conflict (id) do nothing;
create policy "documents: dossier personnel" on storage.objects for all to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);
