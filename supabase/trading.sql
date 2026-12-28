-- Handel (rekjes) voor Petit Pocket. Plak dit in Supabase → SQL Editor → New query → Run,
-- NA supabase/feedback.sql (dit bestand gebruikt feedback_token_hash en feedback_admin_check daaruit).
-- Zie docs/supabase-setup.md (stap 5d).
--
-- Spelers delen zelf hun Star Code en wat er op hun rekje te koop staat: max. 3 dingen, met prijs per stuk
-- en aantal (idee Silvana, 2026-12-28). Alles behalve kleding, meubels en vignettes. Een rekje is 24 uur zichtbaar.
-- Per toestel en per server staat er maar één rekje: opnieuw delen vervangt het vorige.

create table if not exists petit_planet_trading (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  server text not null check (server in ('america', 'europe', 'asia', 'tw-hk-mo')),
  -- Voorvoegsel per server: USA- (america), EUR- (europe), ASIA- (asia), THM- (tw-hk-mo), dan 8 tekens.
  star_code text not null check (star_code ~ '^(USA|EUR|ASIA|THM)-[A-Z0-9]{8}$'),
  -- [{"item":"vissen:goudvis","price":90,"qty":1}, ...] — 1 tot 3 dingen, gecontroleerd in share_rack().
  items jsonb not null,
  owner_hash text not null,
  reports int not null default 0
);
create index if not exists petit_planet_trading_server_created on petit_planet_trading (server, created_at desc);

alter table petit_planet_trading enable row level security;
drop policy if exists "Iedereen kan recente rekjes lezen" on petit_planet_trading;
-- Alleen rekjes van de laatste 24 uur, en die 3x of vaker gemeld zijn verdwijnen.
create policy "Iedereen kan recente rekjes lezen" on petit_planet_trading for select
  using (reports < 3 and created_at > now() - interval '24 hours');
revoke all on petit_planet_trading from anon, authenticated;
grant select (id, created_at, server, star_code, items) on petit_planet_trading to anon, authenticated;

create table if not exists petit_planet_trading_reports (
  rack_id bigint references petit_planet_trading(id) on delete cascade,
  reporter_hash text not null,
  primary key (rack_id, reporter_hash)
);
alter table petit_planet_trading_reports enable row level security;
revoke all on petit_planet_trading_reports from anon, authenticated;

create or replace function share_rack(p_server text, p_star_code text, p_items jsonb, p_token text)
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
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 3 then
    raise exception 'invalid_items';
  end if;
  for item in select * from jsonb_array_elements(p_items) loop
    -- "collectie:item"; kleding, meubels en vignettes mogen niet (ook gecontroleerd in de app).
    if coalesce(item->>'item', '') !~ '^[a-z]{1,20}:[a-z0-9-]{1,60}$'
       or split_part(item->>'item', ':', 1) in ('kleding', 'meubels', 'vignettes')
       or coalesce(item->>'price', '') !~ '^[0-9]{1,5}$'
       or coalesce(item->>'qty', '') !~ '^[0-9]{1,3}$'
       or (item->>'price')::int < 1 or (item->>'qty')::int < 1 then
      raise exception 'invalid_items';
    end if;
    clean := clean || jsonb_build_object('item', item->>'item', 'price', (item->>'price')::int, 'qty', (item->>'qty')::int);
  end loop;
  if (select count(*) from petit_planet_trading where owner_hash = h and created_at > now() - interval '1 hour') >= 10
     or (select count(*) from petit_planet_trading where created_at > now() - interval '1 hour') >= 2000 then
    raise exception 'rate_limited';
  end if;
  delete from petit_planet_trading where owner_hash = h and server = p_server;
  insert into petit_planet_trading (server, star_code, items, owner_hash)
  values (p_server, code, clean, h)
  returning id into new_id;
  -- Opruimen: alles ouder dan 2 dagen is niet meer nodig.
  delete from petit_planet_trading where created_at < now() - interval '2 days';
  return new_id;
end $$;

create or replace function delete_own_rack(p_id bigint, p_token text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  delete from petit_planet_trading where id = p_id and owner_hash = feedback_token_hash(p_token);
  return found;
end $$;

create or replace function report_rack(p_id bigint, p_token text)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  insert into petit_planet_trading_reports (rack_id, reporter_hash)
  values (p_id, feedback_token_hash(p_token)) on conflict do nothing;
  if found then
    update petit_planet_trading set reports = reports + 1 where id = p_id;
  end if;
end $$;

create or replace function admin_delete_rack(p_id bigint, p_password text)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin
  if not feedback_admin_check(p_password) then
    raise exception 'forbidden';
  end if;
  delete from petit_planet_trading where id = p_id;
  return found;
end $$;

revoke execute on function share_rack(text, text, jsonb, text), delete_own_rack(bigint, text),
  report_rack(bigint, text), admin_delete_rack(bigint, text) from public;
grant execute on function share_rack(text, text, jsonb, text), delete_own_rack(bigint, text),
  report_rack(bigint, text), admin_delete_rack(bigint, text) to anon, authenticated;
