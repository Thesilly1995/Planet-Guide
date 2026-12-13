# Sessielog — Petit Planet Gids

Nieuwste sessie bovenaan. Leg hier vast wat er gebouwd is, welke keuzes gemaakt
zijn en wat nog openstaat, zodat een volgende sessie meteen verder kan.

## 2026-12-13 — Projectopzet (sessie 1)

**Vraag van Silvana:** nieuwe fan-gids-app voor Petit Planet bouwen naar het voorbeeld van
Heartopedia: Expo Router SDK 57, Cloud Save via Supabase, Premium via RevenueCat, AdMob,
remote-content.json, meertalig (NL/EN/ES/PT/FR/DE), privacybeleid, disclaimer.
Collecties: Vissen, Insecten, Zeekust, Gewassen/wilde ingrediënten/bloemen, Hout & steen,
Meubels, Vignettes (blueprint-tracker), Recepten + Profiel. Content levert zij stap voor
stap aan via screenshots.

**Gebouwd:**
- Expo SDK 57-project (template `default@sdk-57`), zelfde versies als Heartopedia.
- Tabs (native op iOS/Android, JS-tabs op web): Home · Collecties · Vignettes · Recepten · Profiel.
  Android staat max. 5 tabs toe, daarom staan de overige 6 collecties onder "Collecties".
- Generiek collectiescherm: zoeken, sub-tabs, filter (Alles / Nog niet / Klaar),
  tik = volgende status, lang drukken = details. Statussen per collectie instelbaar
  (Vignettes: Geplaatst → Voltooid; Meubels: In bezit; Recepten: Gekookt; rest: Verzameld).
- Voortgang: één AsyncStorage-sleutel `petitplanet:progress`, per item status + tijdstip.
- **Cloud Save automatisch** (verschil met Heartopedia, waar je handmatig back-upt/herstelt):
  sync bij inloggen, bij openen van de app en ~2s na elke wijziging; merge per item op
  nieuwste tijdstip. Supabase-tabel `petit_planet_progress` (SQL in docs/supabase-setup.md).
- Cloud Save is **gratis** (niet achter Premium). Premium = advertenties uit (+ later extra's).
- RevenueCat (maand/jaar) en AdMob-banner overgenomen uit Heartopedia; keys/ID's nog leeg
  (AdMob gebruikt tot die tijd Google's test-ID's).
- Remote content: Home toont mededeling, actieve events en codes (met kopieerknop).
- Privacybeleid in de app + `public/privacy-policy.html` (NL+EN), gegenereerd uit één JSON-bron.
- Disclaimer (onofficieel, fan-made) op Home, elke collectie en Profiel.
- Tijdelijke planeet-iconen (`scripts/make-placeholder-icons.py`).

**Getest:** typecheck, web-export, en in de browser: afvinken, statussen, filters,
detailvenster en lokaal bewaren. Merge-logica los getest. Native build nog niet getest
(vereist EAS dev-build: AdMob/RevenueCat werken niet in Expo Go).

**Open / te doen door Silvana:**
- Nieuw Supabase-project aanmaken + SQL uitvoeren + URL/anon key invullen (`docs/supabase-setup.md`).
  Advies: apart project, niet dat van Heartopedia (gedeelde accounts/delete-functie).
- RevenueCat-project + producten + keys (`docs/revenuecat-setup.md`).
- AdMob-app + banner-ID's (`docs/admob-setup.md`).
- `eas init` (koppelt EAS-project-ID) en eventueel expo-updates toevoegen.
- De repo heeft nog geen `main`-branch (alleen `claude/wizardly-wozniak-cw78fu`). De app haalt
  `remote-content.json` van `main` (repo is publiek) — dat werkt zodra deze branch naar `main` is gemerged.
- Echt app-icoon/splash ontwerpen.
- Privacybeleid noemt een feedbackfunctie (zoals Heartopedia) — die zit nog niet in de app.
- Content aanleveren per collectie (screenshots) → items invullen in `src/data/collections/`.
