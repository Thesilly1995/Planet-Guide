# Supabase opzetten voor Cloud Save

De app-code staat klaar (`src/constants/supabase.ts`, `src/hooks/use-auth.tsx`,
`src/hooks/use-progress.tsx`, `src/lib/cloud-sync.ts`, `src/app/account.tsx`).
Dit zijn de stappen in het Supabase-dashboard.

> **Apart project aanbevolen.** Gebruik niet het Heartopedia-project: daar delen
> beide apps dan dezelfde accounts (`auth.users`) en dezelfde
> `delete_own_account`-functie, waardoor "account verwijderen" in de ene app
> ook het account in de andere app weghaalt. Het gratis plan van Supabase
> staat 2 actieve projecten toe.

## 1. Project aanmaken

supabase.com → New project → naam bv. `petit-planet-guide` → wacht tot het klaar is.

## 2. E-mail/wachtwoord-login

Authentication → Providers → **Email** staat standaard aan. "Confirm email" mag
aan blijven: de app toont na registreren de melding om eerst de link in de mail
aan te klikken. (Tijdens testen kan je het tijdelijk uitzetten.)

## 3. Tabel + beveiliging (SQL Editor → New query)

```sql
create table petit_planet_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table petit_planet_progress enable row level security;

create policy "Users can read their own progress"
  on petit_planet_progress for select
  using (auth.uid() = user_id);

create policy "Users can insert their own progress"
  on petit_planet_progress for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own progress"
  on petit_planet_progress for update
  using (auth.uid() = user_id);
```

Elke gebruiker kan zo alleen zijn/haar eigen rij lezen en schrijven, ook al zit
de anon key publiek in de app.

## 4. Account verwijderen (verplicht door Apple, Guideline 5.1.1(v))

```sql
create or replace function delete_own_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from petit_planet_progress where user_id = auth.uid();
  delete from auth.users where id = auth.uid();
end;
$$;

grant execute on function delete_own_account() to authenticated;
```

## 5. App koppelen

Project Settings → API → kopieer **Project URL** en de **anon public** key
(nooit de `service_role`-key) naar `SUPABASE_URL` / `SUPABASE_ANON_KEY` in
`src/constants/supabase.ts`. Daarna toont Profiel → Account het echte
inlogscherm.

## Hoe de synchronisatie werkt

- Alle voortgang staat in één AsyncStorage-sleutel (`petitplanet:progress`).
  Per item: status + tijdstip van de laatste wijziging.
- Ingelogd? Dan synchroniseert de app automatisch: bij inloggen, bij het
  openen/terugkeren naar de app, en ~2 seconden na elke wijziging.
- Synchroniseren = online versie ophalen → samenvoegen (per item wint de
  nieuwste wijziging) → terugschrijven. Zo gaat er niets verloren als je op
  twee toestellen verschillende dingen afvinkt.
- Instellingen (taal, thema) blijven bewust per toestel.
- Uitloggen wist de lokale voortgang niet.
