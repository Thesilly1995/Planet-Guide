-- Greenmarket-prijzen delen voor Petit Pocket. Plak dit in Supabase → SQL Editor → New query → Run,
-- NA supabase/feedback.sql (dit bestand gebruikt feedback_token_hash en feedback_admin_check daaruit).
-- Zie docs/supabase-setup.md (stap 5c).
--
-- Spelers delen zelf hun Star Code en de prijzen die hun Greenmarket vandaag betaalt. De app toont per
-- crop de planeet met de hoogste prijs op dezelfde server. Gedeelde prijzen zijn 24 uur zichtbaar.
-- Per toestel en per server staat er maar één deling: opnieuw delen vervangt de vorige.

create table if not exists petit_planet_market (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  server text not null check (server in ('america', 'europe', 'asia', 'tw-hk-mo')),
  -- Voorvoegsel per server: USA- (america), EUR- (europe), ASIA- (asia), THM- (tw-hk-mo), dan 8 tekens.
  star_code text not null check (star_code ~ '^(USA|EUR|ASIA|THM)-[A-Z0-9]{8}$'),
  -- [{"crop":"potato","coin":42}, ...] — 1 tot 3 crops, gecontroleerd in share_market().
  prices jsonb not null,
  owner_hash text not null,
  reports int not null default 0
);
create index if not exists petit_planet_market_server_created on petit_planet_market (server, created_at desc);

alter table petit_planet_market enable row level security;
drop policy if exists "Iedereen kan recente prijzen lezen" on petit_planet_market;
-- Alleen delingen van de laatste 24 uur, en die 3x of vaker gemeld zijn verdwijnen.
create policy "Iedereen kan recente prijzen lezen" on petit_planet_market for select
  using (reports < 3 and created_at > now() - interval '24 hours');
revoke all on petit_planet_market from anon, authenticated;
grant select (id, created_at, server, star_code, prices) on petit_planet_market to anon, authenticated;

create table if not exists petit_planet_market_reports (
  share_id bigint references petit_planet_market(id) on delete cascade,
  reporter_hash text not null,
  primary key (share_id, reporter_hash)
);
alter table petit_planet_market_reports enable row level security;
revoke all on petit_planet_market_reports from anon, authenticated;

create or replace function share_market(p_server text, p_star_code text, p_prices jsonb, p_token text)
returns bigint language plpgsql security definer set search_path = public, extensions as $$
declare
  h text := feedback_token_hash(p_token);
  code text := upper(trim(coalesce(p_star_code, '')));
  clean jsonb := '[]'::jsonb;
  item jsonb;
  new_id bigint;
begin
  if code !~ ('^' || case p_server when 'america' then 'USA' when 'europe' then 'EUR' when 'asia' then 'ASIA' when 'tw-hk-mo' then 'THM' else 'X' end || '-[A-Z0-9]{8}$') then
    raise exception 'invalid_code';
  end if;
  if jsonb_typeof(p_prices) <> 'array' or jsonb_array_length(p_prices) not between 1 and 3 then
    raise exception 'invalid_prices';
  end if;
  for item in select * from jsonb_array_elements(p_prices) loop
    if coalesce(item->>'crop', '') !~ '^[a-z0-9-]{1,30}$'
       or coalesce(item->>'coin', '') !~ '^[0-9]{1,3}$'
       or (item->>'coin')::int < 1 then
      raise exception 'invalid_prices';
    end if;
    clean := clean || jsonb_build_object('crop', item->>'crop', 'coin', (item->>'coin')::int);
  end loop;
  if (select count(*) from petit_planet_market where owner_hash = h and created_at > now() - interval '1 hour') >= 10
     or (select count(*) from petit_planet_market where created_at > now() - interval '1 hour') >= 1000 then
    raise exception 'rate_limited';
  end if;
  delete from petit_planet_market where owner_hash = h and server = p_server;
  insert into petit_planet_market (server, star_code, prices, owner_hash)
  values (p_server, code, clean, h)
  returning id into new_id;
  -- Opruimen: alles ouder dan 2 dagen is niet meer nodig.
  delete from petit_planet_market where created_at < now() - interval '2 days';
  return new_id;
end $$;

create or replace function delete_own_market_share(p_id bigint, p_token text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  delete from petit_planet_market where id = p_id and owner_hash = feedback_token_hash(p_token);
  return found;
end $$;

create or replace function report_market_share(p_id bigint, p_token text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  insert into petit_planet_market_reports (share_id, reporter_hash)
  values (p_id, feedback_token_hash(p_token)) on conflict do nothing;
  if found then
    update petit_planet_market set reports = reports + 1 where id = p_id;
  end if;
end $$;

create or replace function admin_delete_market_share(p_id bigint, p_password text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  if not feedback_admin_check(p_password) then
    raise exception 'forbidden';
  end if;
  delete from petit_planet_market where id = p_id;
  return found;
end $$;

revoke execute on function share_market(text, text, jsonb, text), delete_own_market_share(bigint, text),
  report_market_share(bigint, text), admin_delete_market_share(bigint, text) from public;
grant execute on function share_market(text, text, jsonb, text), delete_own_market_share(bigint, text),
  report_market_share(bigint, text), admin_delete_market_share(bigint, text) to anon, authenticated;
