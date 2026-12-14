-- Feedback voor Petit Planet Gids — plak dit in Supabase → SQL Editor → New query → Run.
-- Zie docs/supabase-setup.md (stap 6). Het beheerderswachtwoord staat hier NIET in:
-- dat stel je apart in met het commando onderaan (stap 6b).

create extension if not exists pgcrypto with schema extensions;

-- Openbare feedback. owner_hash = sha256 van een geheim toestel-token: zo kan alleen het
-- toestel dat de feedback plaatste hem verwijderen, zonder account.
create table if not exists petit_planet_feedback (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  name text not null default '' check (char_length(name) <= 40),
  message text not null check (char_length(message) between 3 and 1000),
  app_version text not null default '' check (char_length(app_version) <= 20),
  platform text not null default '' check (char_length(platform) <= 10),
  owner_hash text not null,
  reports int not null default 0
);
create index if not exists petit_planet_feedback_created on petit_planet_feedback (created_at desc);

alter table petit_planet_feedback enable row level security;
drop policy if exists "Iedereen kan feedback lezen" on petit_planet_feedback;
-- Feedback die 3x of vaker gemeld is, verdwijnt automatisch uit de app.
create policy "Iedereen kan feedback lezen" on petit_planet_feedback for select using (reports < 3);
-- Alleen lezen, en alleen de openbare kolommen (owner_hash en reports blijven verborgen).
-- Schrijven gaat uitsluitend via de functies hieronder.
revoke all on petit_planet_feedback from anon, authenticated;
grant select (id, created_at, name, message, app_version, platform) on petit_planet_feedback to anon, authenticated;

-- Wie heeft wat gemeld (één melding per toestel per bericht).
create table if not exists petit_planet_feedback_reports (
  feedback_id bigint references petit_planet_feedback(id) on delete cascade,
  reporter_hash text not null,
  primary key (feedback_id, reporter_hash)
);
alter table petit_planet_feedback_reports enable row level security;
revoke all on petit_planet_feedback_reports from anon, authenticated;

-- Beheerderswachtwoord (alleen als bcrypt-hash). Niet leesbaar voor de app.
create table if not exists petit_planet_feedback_admin (
  id int primary key default 1 check (id = 1),
  password_hash text not null
);
alter table petit_planet_feedback_admin enable row level security;
revoke all on petit_planet_feedback_admin from anon, authenticated;

create or replace function feedback_token_hash(p_token text) returns text
language plpgsql immutable set search_path = public, extensions as $$
begin
  if char_length(coalesce(p_token, '')) < 24 then
    raise exception 'invalid_token';
  end if;
  return encode(digest(p_token, 'sha256'), 'hex');
end $$;

create or replace function post_feedback(p_name text, p_message text, p_token text, p_app_version text, p_platform text)
returns bigint language plpgsql security definer set search_path = public, extensions as $$
declare
  h text := feedback_token_hash(p_token);
  new_id bigint;
begin
  if (select count(*) from petit_planet_feedback where owner_hash = h and created_at > now() - interval '1 hour') >= 5
     or (select count(*) from petit_planet_feedback where created_at > now() - interval '1 hour') >= 300 then
    raise exception 'rate_limited';
  end if;
  insert into petit_planet_feedback (name, message, app_version, platform, owner_hash)
  values (left(trim(coalesce(p_name, '')), 40), trim(coalesce(p_message, '')),
          left(coalesce(p_app_version, ''), 20), left(coalesce(p_platform, ''), 10), h)
  returning id into new_id;
  return new_id;
end $$;

create or replace function delete_own_feedback(p_id bigint, p_token text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  delete from petit_planet_feedback where id = p_id and owner_hash = feedback_token_hash(p_token);
  return found;
end $$;

create or replace function report_feedback(p_id bigint, p_token text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  insert into petit_planet_feedback_reports (feedback_id, reporter_hash)
  values (p_id, feedback_token_hash(p_token)) on conflict do nothing;
  if found then
    update petit_planet_feedback set reports = reports + 1 where id = p_id;
  end if;
end $$;

create or replace function feedback_admin_check(p_password text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare ok boolean;
begin
  select exists (select 1 from petit_planet_feedback_admin where password_hash = crypt(coalesce(p_password, ''), password_hash)) into ok;
  if not ok then
    perform pg_sleep(1); -- remt het raden van het wachtwoord af
  end if;
  return ok;
end $$;

create or replace function admin_delete_feedback(p_id bigint, p_password text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  if not feedback_admin_check(p_password) then
    raise exception 'forbidden';
  end if;
  delete from petit_planet_feedback where id = p_id;
  return found;
end $$;

revoke execute on function feedback_token_hash(text), post_feedback(text, text, text, text, text), delete_own_feedback(bigint, text),
  report_feedback(bigint, text), feedback_admin_check(text), admin_delete_feedback(bigint, text) from public;
grant execute on function post_feedback(text, text, text, text, text), delete_own_feedback(bigint, text),
  report_feedback(bigint, text), feedback_admin_check(text), admin_delete_feedback(bigint, text) to anon, authenticated;

-- Stap 6b — beheerderswachtwoord instellen of wijzigen (vervang JOUW-WACHTWOORD, apart uitvoeren):
-- insert into petit_planet_feedback_admin (id, password_hash)
-- values (1, extensions.crypt('JOUW-WACHTWOORD', extensions.gen_salt('bf')))
-- on conflict (id) do update set password_hash = excluded.password_hash;
