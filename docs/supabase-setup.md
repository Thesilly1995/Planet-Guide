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

## 5. Feedback (openbaar, zonder account)

1. SQL Editor → New query → plak de inhoud van **`supabase/feedback.sql`** → Run.
   Maakt de tabel `petit_planet_feedback` + functies. Mag je vaker uitvoeren.
2. **Beheerderswachtwoord instellen** (nieuwe query, vervang `JOUW-WACHTWOORD`):

   ```sql
   insert into petit_planet_feedback_admin (id, password_hash)
   values (1, extensions.crypt('JOUW-WACHTWOORD', extensions.gen_salt('bf')))
   on conflict (id) do update set password_hash = excluded.password_hash;
   ```

   Zo wijzig je het later ook. Het wachtwoord staat **nergens in de app of in Git** (de repo is
   openbaar): de server bewaart alleen een bcrypt-hash en controleert het zelf.

Hoe het werkt:
- Iedereen leest alle feedback (alleen naam, tekst, datum, app-versie, platform).
- Plaatsen/verwijderen/melden alleen via functies (`post_feedback`, `delete_own_feedback`,
  `report_feedback`, `feedback_admin_check`, `admin_delete_feedback`); direct schrijven in de
  tabel kan niet.
- Eigen feedback verwijderen: elk toestel heeft een willekeurig token (lokaal), de server bewaart
  alleen de sha256-hash. Werkt dus alleen op het toestel waarmee je de feedback plaatste.
- Beheer in de app: Profiel → Feedback → onderaan "🔒 Beheer" → wachtwoord → bij elk bericht
  verschijnt "Verwijderen". Het wachtwoord blijft alleen op dat toestel bewaard.
- Spam: max. 5 berichten per toestel per uur, 300 in totaal per uur; 3–1000 tekens.
- Melden (eis van Apple voor openbare inhoud): wie meldt ziet het bericht niet meer; na 3
  meldingen van verschillende toestellen is het voor iedereen verborgen (blijft in de tabel
  staan, met `reports` ≥ 3 — in het dashboard te zien en te verwijderen of terug te zetten).

## 5c. Greenmarket-prijzen delen (openbaar, zonder account)

Spelers delen in de app zelf hun Star Code en de crop-prijzen van hun Greenmarket. De app toont
per crop de hoogste prijs op dezelfde server (Home-balkje "Beste prijzen vandaag" + scherm Greenmarket).

1. Voer eerst stap 5 (`supabase/feedback.sql`) uit: dit bestand gebruikt de functies daaruit.
2. SQL Editor → New query → plak de inhoud van **`supabase/market.sql`** → Run.
3. Klaar. Wat je dan hebt:
   - Delingen zijn 24 uur zichtbaar. Na 2 dagen ruimt de database ze zelf op.
   - Per toestel en per server staat er één deling; opnieuw delen vervangt de vorige.
   - Na 3 meldingen verdwijnt een deling voor iedereen.
   - Beheer: `admin_delete_market_share(id, wachtwoord)` gebruikt hetzelfde beheerderswachtwoord als feedback.

## 5d. Handel: rekjes delen (openbaar, zonder account)

Spelers zetten in de app zelf hun Star Code en wat er op hun rekje te koop staat (max. 3 dingen, prijs per stuk
en aantal; alles behalve kleding, meubels en vignettes). Scherm **Handel** op Home.

1. Voer eerst stap 5 (`supabase/feedback.sql`) uit: dit bestand gebruikt de functies daaruit.
2. SQL Editor → New query → plak de inhoud van **`supabase/trading.sql`** → Run.
3. Klaar. Wat je dan hebt:
   - Rekjes zijn 24 uur zichtbaar. Na 2 dagen ruimt de database ze zelf op.
   - Per toestel en per server staat er één rekje; opnieuw delen vervangt het vorige.
   - Na 3 meldingen verdwijnt een rekje voor iedereen.
   - Beheer: `admin_delete_rack(id, wachtwoord)` gebruikt hetzelfde beheerderswachtwoord als feedback.

## 6. App koppelen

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
