# Sessielog — Petit Planet Gids

Nieuwste sessie bovenaan. Leg hier vast wat er gebouwd is, welke keuzes gemaakt
zijn en wat nog openstaat, zodat een volgende sessie meteen verder kan.

## 2026-12-13 — Icoon zomer (sessie 1, deel 4)

- Op verzoek van Silvana: zomer = ☀️ (was 🌻). Omdat ☀️ eerst "overdag" betekende, is
  overdag nu 🌤️. Iconen: seizoenen 🌸 ☀️ 🍂 ❄️ · dagdeel 🕒 hele dag / 🌤️ overdag / 🌙 's nachts.

## 2026-12-13 — Vertalingen, prijs, plek, A–Z en seizoenfilter (sessie 1, deel 3)

**Besluiten van Silvana:**
- Itemnamen mogen we zelf vertalen naar alle app-talen (NL/ES/PT/FR/DE) — dat is voldoende.
- **Geen plaatjes** van items (blijft het collectie-icoon).
- Wel: verkoopprijs (alle drie collecties) en plek bij insecten.
- Filter "A t/m Z" (alfabetisch sorteren) en een seizoenfilter.

**Gedaan:**
- 317 namen vertaald (eigen vertalingen; echte diersoorten waar mogelijk met de gangbare naam,
  verzonnen game-namen letterlijk). Tabellen: `scripts/gameta/translations/*.txt`.
- Verkoopprijs (munten, `price`) op kaart (🪙) en in detailvenster.
- Insecten opgedeeld per plek (In de lucht / Op bomen / Op bloemperken / Op struiken / Op de grond /
  Op rotsen / Op gewassen / Op kliffen); plek staat ook in het detailvenster (`subTabsAreLocations`).
  Vissen idem met watertype.
- `↕ A–Z`-knop sorteert op naam in de gekozen taal; seizoenfilter (Alle seizoenen / 🌸 / 🌻 / 🍂 / ❄️).
- Zoeken werkt op de vertaalde én de Engelse naam.
- `scripts/gameta/import.py` haalt de lijsten opnieuw op en genereert de datafiles (meldt nieuwe
  items zonder vertaling). Controle: levert exact dezelfde bestanden op.

## 2026-12-13 — Vissen, insecten & zeekust ingevuld (sessie 1, deel 2)

**Vraag:** namen, seizoen ("alle seizoenen" als alle 4 aan staan) en dagdeel overnemen van
gameta.gg (fish), en gebruikers per item 1 t/m 5 sterren laten aanvinken — voor vissen,
insecten en zeekust.

**Gedaan:**
- Bron: gameta.gg/petit-planet/fish/, /bugs/ en /shore-creatures/ (de site noemt insecten
  "bugs" en zeekust "shore creatures"). Seizoenen per item uit de HTML gehaald (aangevinkte
  `class="on"`-spans), dus echt per item, niet overal alle 4.
- 139 vissen, 96 insecten, 82 zeekustdieren in `src/data/collections/{fish,insects,seashore}.ts`.
  Item-id = slug van gameta (bv. `calico-koi`). Namen alleen Engels (geen officiële NL-namen bekend).
- Vissen kregen sub-tabs per watertype (Rivier / Laaglandmeer / Hooglandmeer / Zee) — de site
  deelt ze zo in; extra t.o.v. de vraag, makkelijk weg te halen.
- Nieuw in het datamodel: `seasons`, `time` op items; `stars: true` op collecties.
- Kaart toont seizoen (🌸🌻🍂❄️ of "Alle seizoenen") + dagdeel (🕒 hele dag / ☀️ overdag / 🌙 's nachts)
  en een rij van 5 sterren. Sterren zijn los aan/uit te vinken (bitmasker in de voortgang,
  sleutel `<collectie>:stars`, synchroniseert mee met Cloud Save). Een ster aanzetten markeert
  het item automatisch als verzameld.
- Geen plaatjes van gameta overgenomen (auteursrecht/hotlinken); kaarten tonen het collectie-icoon.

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
