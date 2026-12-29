# Sessielog — Petit Planet Gids

Nieuwste sessie bovenaan. Leg hier vast wat er gebouwd is, welke keuzes gemaakt
zijn en wat nog openstaat, zodat een volgende sessie meteen verder kan.

## 📌 Onthouden voor later (vaste lijst — bijwerken als iets klaar is)

**~~Balkje "beste prijzen" voor gewassen op Home~~** — gebouwd 2026-12-22 als eigen deelfunctie (Greenmarket, deel 25);
werkt zodra Supabase is opgezet (stap 3b hieronder).

**~~Kleding in de Omnidex~~** — gebouwd 2026-12-22 (deel 27–29) met gegevens van petitplanetdex.com; alleen namen, geen icoontjes/bronvermelding.
Open punten voor Silvana: Huidskleur en Hulpmiddelen staan niet in de bron; categorienamen mag ze nog aanpassen;
de 43 outfit-sets staan erin (deel 28).

**Afbeeldingen importeren** — volgende stap, deze week (besluit Silvana, 2026-12-15). Silvana maakt de
afbeeldingen zelf: **geen afbeeldingen uit het spel of van gameta** (copyright). Als ze ze aanlevert: vraag
formaat/naamgeving af, koppel per item-id (collecties, buren, etc.) en houd het app-formaat licht.
**Besluit 2026-12-21:** de app-icoontjes op Home (emoji op kleurverloop) blijven zo; de afbeeldingen zijn
alleen voor de items (vissen, insecten, enz.).

**Supabase opzetten** — pas als de app qua layout klaar is (besluit Silvana, 2026-12-14). Dan samen doorlopen:
1. Apart Supabase-project aanmaken (niet het Heartopedia-project), zie `docs/supabase-setup.md`.
2. Cloud Save: tabel + beveiliging + `delete_own_account` (stap 3–4).
3. **Feedback**: `supabase/feedback.sql` uitvoeren en het **beheerderswachtwoord** instellen (stap 5).
   Silvana heeft het wachtwoord zelf gekozen en weet het; het staat bewust niet in de repo
   (openbaar). Vraag haar het in te vullen in de SQL Editor.
3b. **Greenmarket**: `supabase/market.sql` uitvoeren (stap 5c, ná feedback.sql).
3c. **Handel**: `supabase/trading.sql` uitvoeren (stap 5d, ná feedback.sql).
3d. **Webversie (Vercel)**: project aanmaken op vercel.com met de GitHub-repo; in Supabase → Authentication → URL Configuration het Vercel-adres toevoegen (voor Cloud Save-inloggen op web).
4. URL + anon key in `src/constants/supabase.ts` (stap 6), testen, daarna `eas update`/`eas build`.
5. ~~Lokale expo-updates-wijzigingen in `main`~~ — gedaan 2026-12-14 (deel 24).

**App aanmaken in App Store Connect en Google Play Console**: pas als de app echt klaar is
(besluit Silvana, 2026-12-14), zodat er geen onvolledige build wordt ingestuurd. Dan:
1. Laatste `git pull` + `npm install`, nieuwe `eas build` (All).
2. App Store Connect: nieuwe app aanmaken (bundle id uit `app.json`), `eas submit -p ios`, TestFlight.
3. Google Play Console: nieuwe app aanmaken, eerste .aab handmatig uploaden (interne test).
4. Store-teksten, screenshots, privacybeleid-URL, leeftijdsclassificatie, datavragenlijst
   (feedback en gedeelde Star Codes/prijzen zijn openbaar + Supabase, AdMob, RevenueCat).
   **Privacybeleid aanvullen** met de Greenmarket-delingen en de rekjes bij Handel (Star Code + prijzen/items, 24 uur openbaar).
5. RevenueCat-producten (€ 3/maand, € 30/jaar) en AdMob-ID's koppelen (zie setup-docs).
6. **App Store-id** (Apple ID, alleen cijfers) invullen in `src/constants/store.ts` (`IOS_APP_STORE_ID`),
   anders heeft de update-popup op iOS geen knop "Bijwerken".
7. Bij elke nieuwe store-versie: `version` in `app.json` ophogen, en pas als hij in beide stores
   staat `latestVersion` in `remote-content.json` zetten (dan krijgt iedereen de popup).
De builds van 14-12-2026 zijn testbuilds; niet insturen.

## 2026-12-28 — Automatische codecheck: nieuwe codes

```
gameta: 20 werkende codes; app: 19 codes
NIEUW: 9ANAGW395R5Z (einddatum: 2027-02-14)
RESULT: CHANGED
```

## 2026-12-25 — Automatische codecheck: nieuwe codes

```
gameta: 19 werkende codes; app: 17 codes
NIEUW: QB6TGE3Q4R4V (einddatum: 2026-12-31)
NIEUW: PEPXMAS1225 (einddatum: 2026-12-31)
RESULT: CHANGED
```

## 2026-12-29 — Webversie via Vercel (sessie 2, deel 34)

- Silvana: "is het mogelijk een vercel webversie te maken van de app? Alleen premium is daar dan niet mogelijk,
  dan worden gebruikers die via de webversie komen, doorgestuurd naar de app ios/android."
- Kan: `vercel.json` bestond al (build `npx expo export -p web`, output `dist`). Op web: geen advertenties
  (AdMob bestaat niet op web), geen aankopen (`purchases.web.ts`), meldingen werken niet.
- Premium-scherm op web toont nu uitleg + knop "Download voor Android" (Play Store) en "Download voor iPhone"
  zodra `IOS_APP_STORE_ID` in `src/constants/store.ts` is ingevuld (tot dan "App Store: binnenkort"). 6 talen.
- Let op: op web kan de app NIET zien of iemand Premium heeft (RevenueCat werkt niet op web); premium-functies
  blijven daar dus op slot, ook voor betalende gebruikers. Kan later via RevenueCat Web/Cloud Save-koppeling.
- Silvana moet zelf het Vercel-project aanmaken (vercel.com → Add New Project → GitHub-repo Planet-Guide →
  Deploy); daarna rolt elke merge naar `main` vanzelf uit. Toegevoegd aan 📌 Onthouden voor later.

## 2026-12-29 — Commando's in kopieervorm (sessie 2, deel 33)

- Silvana: "kan je de eas code altijd in kopieer vorm sturen? Dat is makkelijker." → vaste regel in AGENTS.md:
  `git pull` en `eas update --channel preview --message "..."` (of `eas build`) altijd elk in een eigen codeblok.
- Eerder deze sessie: vignettes ook uitgesloten bij Handel (PR #84).

## 2026-12-28 — Handel: rekjes van spelers (sessie 2, deel 32)

- Silvana (met screenshot van een andere app): "Kunnen wij ook een 'trading' app maken? Je kan alles (behalve kleding
  en meubels) te koop zetten op een rekje (maximaal 3 dingen) hetzelfde idee als de greenmarket?"
- Gebouwd als **Handel** (🤝, Home-icoon na Greenmarket, route `/handel`). Eigen ontwerp in onze stijl; niets van het
  ontwerp of de plaatjes van die andere app overgenomen. Geen gebruikersnamen of avatars: alleen de Star Code.
- Lijst **Rekjes** (server van de speler): per rekje Star Code + "Kopiëren", hoe oud, en max. 3 items met emoji,
  naam, "🪙 90 per stuk" en "1 over". Zoekveld filtert rekjes op itemnaam (eigen taal + Engels). Melden zoals bij
  de Greenmarket. Eigen rekje apart ("Jouw rekje", weghalen).
- **Zelf delen:** Star Code (dezelfde als bij de Greenmarket, wordt onthouden) + tot 3 items via zoeken; per item
  prijs (1–99999) en aantal (1–999). Te koop: alle collecties behalve `kleding` en `meubels` (vissen, insecten,
  zeekust, gewassen/planten, materialen, recepten). Sleutel per item: `collectie:item-id`.
  **Vignettes kunnen ook niet** (Silvana, 2026-12-28) → in app én database uitgesloten.
- Supabase: `supabase/trading.sql` (tabel `petit_planet_trading`, `share_rack`, `delete_own_rack`, `report_rack`,
  `admin_delete_rack`), zelfde opzet als market.sql: 24 uur zichtbaar, 1 rekje per toestel per server, rate limit,
  kleding/meubels ook in de database geweigerd. Setup-stap 5d in `docs/supabase-setup.md`; staat in de vaste lijst (3b→3c).
- Code: `src/lib/trading.ts`, `src/hooks/use-trading.ts`, `src/app/handel.tsx`, teksten `trading` in 6 talen.
- Getest op web met nep-Supabase (lijst, zoeken, item kiezen, delen, "Jouw rekje"). Werkt pas echt na Supabase-setup.
- Nog niet gebouwd (uit het voorbeeld): tabbladen "Verzoeken" (wat iemand zoekt) en "Volgen". Kan later.

## 2026-12-22 — Profiel: Totale voortgang en Meldingen onder Premium (sessie 2, deel 31)

- Silvana: "notificaties moet ook nog onder premium en overall collections ook, deze zie ik op profiel staan." →
  op Profiel staan de kaarten **Totale voortgang** (Premium-slot) en **Meldingen** nu direct onder de Premium-kaart
  (eerst stond Totale voortgang bovenaan onder de spelerkaart en Meldingen onder Instellingen).
  Volgorde nu: spelerkaart, per collectie, Account & Cloud Save, Premium, Totale voortgang, Meldingen, Feedback,
  Instellingen, Over de app. Op het Premium-scherm stonden beide al in de lijst met voordelen.
- Daarna: Meldingen blijft óók op Home (icoon "Alerts" in het Engels) — Silvana: "mag je zo laten".
  De lijst **per collectie** is weg van Profiel voor gratis gebruikers; met Premium staat hij onder Totale voortgang.
- Tussendoor: Silvana dacht dat Engels niet volledig vertaald was, maar dat kwam door de automatische vertaling
  van haar browser. Niets aan de app veranderd.

## 2026-12-22 — Kleding: lange Nederlandse namen in losse woorden (sessie 2, deel 30)

- Silvana: "dinosaurusonesie mag dinosaurus onesie, 2 woorden." → ~300 NL-namen aangepast in
  `translations/clothing.txt` en `clothing-sets.txt`: koppeltekens tussen setnaam en kledingstuk worden spaties
  (Wolkenwals jurk, Legato schoenen), lange samenstellingen gesplitst (basketbal shirt, spijker tuinbroek,
  winter handschoenen, handdoek tulband, plateau schoenen, driehoek oorbellen), Ontdekkingsreiziger → Ontdekker.
  Kleurcombinaties blijven met koppelteken (zwart-wit, groen-zilveren). Alleen Nederlands; andere talen ongewijzigd.
  Hulpscript voor de splitsing stond in de scratchpad (eenmalig).

## 2026-12-22 — Kleding: alleen namen, geen icoontjes, geen bronvermelding (sessie 2, deel 29)

- Silvana: "Ik bedoel alles. Gewoon alleen de namen. De bronvermelding mag eruit." → alle 796 kaarten bij Kleding
  (stukken + sets) zonder emoji (`emoji: ''`); kaarten zonder icoon tonen de naam op max. 3 regels i.p.v. 2.
  De tip "Gegevens: petitplanetdex.com…" is weg uit de app (de bron staat nog wel in script/AGENTS/log).

## 2026-12-22 — Kleding: 43 outfit-sets als tab "Sets" (sessie 2, deel 28)

- Silvana: "Je mag ze erin zetten zonder icoon erbij. Gewoon alleen de namen." → nieuwe sub-tab **Sets** achteraan
  bij Kleding. De kaart toont alleen de naam (geen emoji: `emoji: ''` betekent nu in `collection-screen` "geen icoon").
- Detail per set: Kwaliteit, Hoe te verkrijgen, en **Onderdelen** (lijstje met de vertaalde namen van de stukken).
  Gegevens uit de catalogus van petitplanetdex (naam, kwaliteit, bron, onderdelen; geen beschrijvingen).
  Setbeloning (bv. "Lucasprout ×40") bewust weggelaten: dat item kennen we nog niet/vertaling onbekend.
- Setnamen zelf vertaald: `scripts/petitplanetdex/translations/clothing-sets.txt`. Id's: `set-<slug>`.

## 2026-12-22 — Kleding in de Omnidex: 753 kledingstukken (sessie 2, deel 27)

- **Bron:** Silvana vond https://petitplanetdex.com/guides/clothing. Gecontroleerd: robots.txt `Allow: /` en
  hun voorwaarden verbieden scrapen niet ("use material as permitted by law"). We nemen **alleen feiten** over:
  naam, soort, kwaliteit, hoe te verkrijgen, prijs. **Geen** beschrijvingen of plaatjes. De bron staat in de app
  vermeld ("Gegevens: petitplanetdex.com (fansite)…"). Gameta blijft taboe (voorwaarden §4).
- Pagina's zijn rustig opgehaald (0,8 s pauze, 753 items + 43 sets). Script:
  `scripts/petitplanetdex/import_clothing.py [cachemap]` → `src/data/collections/clothing.ts` (id `kleding`, 👗).
  Gekoppeld aan de Omnidex-kaart Kleding (niet meer "Komt binnenkort"), niet los op Home.
- **Vertalingen:** de site is alleen Engels; alle 753 namen zelf vertaald in nl/es/pt/fr/de
  (`scripts/petitplanetdex/translations/clothing.txt`, `Engels|nl|es|pt|fr|de`). Ook kwaliteit, bronnen en munten.
  NL BFF-outfits als "<naam> BFF-outfit" (leest beter in het raster).
- **Indeling (sub-tabs)** in Silvana's volgorde: Outfits 57, Tops 136, Broeken & rokken 106, Schoenen 87, Sokken 63,
  Hoofd 121, Gezicht 36 (incl. 4 face-paints/make-up), Oor 16, Hand 23, **Rug 17** (capes, rugzakken, vleugels — nieuwe
  tab, paste nergens anders), In de hand 30, Ogen 26, Wenkbrauwen 8, Kapsels 27.
  De bron heeft voor accessoires geen vak: die verdeel ik zelf op de Engelse naam (regels + uitzonderingen in het script).
- **Huidskleur** en **Hulpmiddelen** zitten niet in de bron → geen tabs.
- Per item in het detailvenster: Kwaliteit (⚪ Gewoon, 🔵 Ongewoon, 🟣 Zeldzaam, 🟡 Stellair, 🌈 Wonder),
  Hoe te verkrijgen (bv. Winkel van Glenn, Loomix Mart, Sterrenzee-oproep, Beloning vriendschapsopdracht van een buur)
  en Prijs (🪙 munten, of Voetafdrukken/Curiosastof/Garen/Bazaargelei/Feestkwasten). 23 standaard-items (ogen, wenkbrauwen,
  kapsels) hebben geen bron in de data.
- Silvana's voorbeeld "Hoe te verkrijgen: verhaal van Yunguo" staat in de bron als "Neighbor Bond Quest Reward"
  (zonder naam van de buur); dat heb ik zo gelaten.

## 2026-12-22 — Omnidex: één app op Home voor alle collecties (sessie 2, deel 26)

- **Wens Silvana** (met een screenshot van een andere app als voorbeeld voor de indeling; we kopiëren geen
  afbeeldingen of ontwerp, alleen het idee): een app **Omnidex** met categoriekaarten.
  - Onder **Wezens** komen vissen, insecten en kustwezens, met bovenin 3 knoppen.
  - Onder **Planten** komen gewassen, bloemen, bomen en wilde ingrediënten.
- **Keuzes Silvana:**
  - Gerechten (= recepten), Meubels en Diversen (= materialen) werken gewoon, want die data is er al.
    Alleen **Kleding** toont "Komt binnenkort".
  - De losse icoontjes van al deze collecties gaan weg van Home.
- **Gebouwd:**
  - `src/lib/omnidex.ts`: categorieën, de wezens-collecties en `collectionLink()`. Wezens openen in de Omnidex,
    de rest gaat naar `/collectie/[id]`.
  - `src/app/omnidex/index.tsx`: overzicht met 6 kaarten (emoji op kleurverloop, "x van y" en een balkje),
    bovenin het totaal ("0 van 1824 gevonden").
  - `src/app/omnidex/wezens.tsx`: het collectiescherm met de knoppen 🐟 Vissen / 🦋 Insecten / 🐚 Zeekust (`?tab=`).
    `CollectionScreen` heeft daarvoor de props `title` en `switcher`.
  - Home: het Omnidex-icoontje staat vooraan. Vissen, Insecten, Zeekust, Gewassen, Recepten, Meubels en
    Materialen staan niet meer los; Vignettes, Buren, Greenmarket enz. blijven.
  - Zoeken en de voortgangslijst op Profiel linken wezens nu naar `/omnidex/wezens?tab=…&item=…`.
  - Teksten staan in `t.omnidex.*` in 6 talen. "Omnidex" blijft overal zo staan.
- Getest op web: Home, het overzicht, wisselen naar Insecten (URL `?tab=insecten`) en de zoeklink naar een vis.
- **Aanpassing (Silvana):** de kaart "Wezens" heet nu **"Dieren"** en "Planten" heet **"Planten & gewassen"**.
  - In de andere talen: Plants & crops, Plantas y cultivos, Plantas e cultivos, Plantes et cultures, Pflanzen & Feldfrüchte.
  - Kaarttitels mogen nu 2 regels hebben.

## 2026-12-22 — Planeet-icoontje overal gelijk aan Home

- **Wens Silvana:** alle planeet-icoontjes (🪐) moeten hetzelfde worden als het logo linksboven op Home.
- **Gedaan:** `assets/images/header-planet.png` staat nu in de kop van Profiel en bij de knop Profiel in de
  onderbalk (`bottom-nav.tsx` accepteert een emoji of een afbeelding). Er staat nergens meer een 🪐 in de UI.

## 2026-12-22 — Vraag: markt automatisch ophalen met alleen de Star Code?

- Silvana stuurde een screenshot van een andere app (waarschijnlijk die van gameta): je vult alleen je Star Code in
  ("EUR- 8 letters"), en die app haalt je Greenmarket-prijzen en Glenn's winkel zelf op.
- **Antwoord:** dat kunnen wij niet netjes.
  - Zo'n app leest de gegevens rechtstreeks uit de servers van het spel; daar is geen officiële, openbare API voor.
  - Via gameta mag het niet (voorwaarden).
  - Zelf de game-servers benaderen is reverse-engineering van het spel. Dat is tegen de voorwaarden van het spel en
    kan stoppen of tot problemen leiden.
  - De handmatige invoer blijft daarom.
- **Sneller invullen — akkoord Silvana en gebouwd (zelfde dag):**
  - Vast voorvoegsel per server (opgegeven door Silvana): Amerika **USA-**, Europa **EUR-**, Azië **ASIA-**,
    TW/HK/MO **THM-**. Daarna 8 tekens (A–Z/0–9).
    - Het voorvoegsel staat vast in het invoerveld; plak je de hele code, dan wordt hij goed overgenomen.
    - `market.sql` controleert ook dat het voorvoegsel bij de server hoort.
  - De crops van vandaag (de 3 die op deze server het vaakst gedeeld zijn) worden vooraf geselecteerd.
    Vul je bij een crop geen prijs in, dan wordt die crop overgeslagen.
  - Hint "In het spel: Star Code → Mijn Star Code." staat in 6 talen.
- Oorspronkelijk voorstel:
  - de crops van vandaag vooraf selecteren op basis van wat anderen al deelden, zodat je alleen prijzen typt;
  - het voorvoegsel per server tonen (EUR- bij Europa; de andere voorvoegsels eerst navragen);
  - een hint "In het spel: Star Code → Mijn Star Code".

## 2026-12-22 — Greenmarket: spelers delen zelf crop-prijzen + Star Code (sessie 2, deel 25)

- **Besluit Silvana:** de dagelijkse codecheck blijft staan.
  Voor de crop-prijzen komt er een **eigen deelfunctie** in plaats van gameta-data.
- **Gebouwd:**
  - `supabase/market.sql`: tabel `petit_planet_market` + RPC's `share_market`, `delete_own_market_share`,
    `report_market_share` en `admin_delete_market_share`. Het gebruikt het toestel-token en het beheerderswachtwoord
    uit feedback.sql.
    - Delingen zijn 24 uur zichtbaar; er is één deling per toestel per server (opnieuw delen vervangt).
    - Max. 3 crops per deling, munten 1–999, Star Code A–Z/0–9/- (4–24 tekens).
    - Na 3 meldingen is een deling weg; er is een limiet op hoe vaak je mag delen.
    - Setup-stap staat in `docs/supabase-setup.md` (5c).
  - `src/lib/market.ts` (data + ranking per crop), `src/hooks/use-market.ts` (prijzen voor de eigen server).
  - Home: onder de verjaardag een kaart **"💰 Beste prijzen vandaag"** met de top 3 crops en de hoogste prijs.
    Tik op een crop → popup met de Star Code + kopiëren + "x min geleden" + melden.
  - Nieuw icoontje **Greenmarket** (💰) → scherm `markt` met:
    - per crop de top 5 planeten;
    - je eigen deling (verwijderen);
    - het formulier "Deel jouw prijzen": Star Code (wordt onthouden), 17 gewassen als keuze, max. 3, prijs per crop.
  - Crops = de groepen onder "Gewassen" in de gewassen-collectie (`MARKET_CROPS`).
  - Teksten staan in `t.market.*` in 6 talen.
- **Werkt pas als Supabase is opgezet** (📌-lijst). Tot dan ziet de speler "wordt nog opgezet".
  Getest op web met nagebootste Supabase-antwoorden: tonen, popup en delen werken.
- **Aanname:** het moment waarop de prijzen resetten is niet bekend, daarom geldt een venster van 24 uur.
  Als Silvana de resettijd per server weet, kan het exacter.

## 2026-12-22 — Idee "beste crop-prijzen" onderzocht: gameta staat automatisch ophalen niet toe

- **Wens Silvana:** onder de verjaardagskalender op Home een balkje met de beste Greenmarket-prijzen per crop
  (nu aardappel, aardbei en peper; dat wisselt), met de Star Code van de planeet waar je heen moet (bv. EUR-…).
  Dit moet dagelijks/automatisch bijgewerkt worden.
- **Onderzocht** (gameta.gg/petit-planet/greenmarket):
  - De prijzen komen van Star Codes die spelers daar zelf delen.
  - De codes zijn afgeschermd ("EUR-••••••••", knop "Show" met een Cloudflare-botcontrole).
  - robots.txt verbiedt `/api/`.
  - De **gebruiksvoorwaarden van gameta (§4) verbieden expliciet** scrapers, crawlers, agents en
    browserautomatisering, en het hergebruiken van hun content in datasets/tools.
- **Gevolg:** dit balkje bouwen op gameta-data kan niet netjes.
  - **Dit geldt ook voor de bestaande dagelijkse codecheck** (`check_codes.py`) en de eerdere imports via
    `scripts/gameta/`. Aan Silvana voorgelegd wat ze daarmee wil.
- **Alternatieven:**
  - een eigen "deel je Star Code + prijzen"-functie in de app via Supabase (spelers vullen het zelf in);
  - gameta om toestemming of een officiële feed vragen.

## 2026-12-22 — Codecheck: nieuwe code handmatig doorgezet + probleem met de routine

- De geplande codecheck vond vandaag **9T7BHKY6WLQD** (geldig t/m 2026-12-24) en vulde de einddatum
  van **8BPTGJZNWM8Z** aan (2026-12-17). Pushen mislukte (403), omdat de repo niet aan de sessie van de
  routine gekoppeld is en add_repo daar niet beschikbaar was.
- Vanuit de hoofdsessie dezelfde `check_codes.py` gedraaid en samengevoegd, dus de code staat nu in de app.
- **Actie Silvana:** in claude.ai/code bij de routine "Petit Pocket: dagelijkse codecheck" de repo
  Thesilly1995/Planet-Guide toevoegen. Anders kan de routine codes wel vinden, maar niet pushen.
- **Opgelost (Silvana, 2026-12-22):** repo aan de routine toegevoegd. In de testrun van 12:49 stond de repo erin
  ("Geen nieuwe codes"). Pushen is nog niet getest; dat gebeurt bij de eerstvolgende nieuwe code.

## 2026-12-21 — Serverkeuze bij eerste start + op Profiel (sessie 2, deel 24)

- **Wens Silvana:** bij de eerste keer openen een pagina waar de speler kiest op welke server ze zitten
  (Amerika, Europa, Azië of TW, HK, MO), en bij Profiel een optie om van server te wisselen.
- **Gebouwd:**
  - `src/hooks/use-server.tsx`: `SERVERS = america | europe | asia | tw-hk-mo`, `ServerProvider` en `useServer()`.
    De keuze wordt bewaard onder `SERVER_KEY` (`petitplanet:server`), alleen lokaal en niet in Cloud Save.
  - `src/components/server-welcome.tsx`: welkomstscherm over de hele app zolang er nog geen server gekozen is.
    Het bevat 4 grote keuzes (🌎 🌍 🌏 🏮), een knop "Verder" (pas actief na een keuze), de tekst
    "Je kunt dit later altijd wijzigen bij Profiel." en een taalkeuze onderaan.
  - De splash blijft staan tot de serverkeuze geladen is, zodat het scherm niet even flitst.
  - Profiel → Instellingen heeft nu een rij "Server" (onder Taal en Weergave).
  - Teksten staan in `t.server.*` in alle 6 talen. "TW, HK, MO" blijft overal zo staan.
- **Nog niet:** de server wordt nog nergens voor gebruikt (bv. per server andere codes of eventtijden). Dat kan later.
- Getest op web: keuze opgeslagen, scherm weg en blijft weg na herladen, wisselen via Profiel werkt.
- **Aanpassing (Silvana):** bovenaan het welkomstscherm staat nu het app-logo (`assets/images/splash-icon.png`) i.p.v. 🪐;
  de land-icoontjes (🌎🌍🌏🏮) zijn weg, zowel op het welkomstscherm als op Profiel.

## 2026-12-21 — Donkere weergave: kleuren van icoontjes en koppen donkerder (sessie 2, deel 23)

**Vraag Silvana:** is er een licht/donker-thema? → Ja: Profiel → Weergave (Systeem / Licht / Donker).
**Wens:** in de donkere weergave dezelfde kleuren maar donkerder, anders geven de app-icoontjes nog veel licht.
De lichte weergave blijft zoals hij is.

**Gedaan:** `darken()` + `useGradient` / `useGradientFor` in `src/constants/colors.ts`: in dark mode houden
kleurverlopen 68% van hun lichtheid (`DARK_GRADIENT_FACTOR`, zelfde tint). Toegepast op de app-icoontjes op Home
en op alle schermkoppen (`ScreenHeader`). Getest op web (licht ongewijzigd). `eas update` is genoeg.

## 2026-12-20 — Onderbalk met Zoeken / Home / Profiel + zoekscherm (sessie 2, deel 22)

**Wens Silvana:** zoals op een telefoon 3 vaste knoppen onderin: links **zoeken** (bv. een vis of recept),
midden **Home**, rechts **Profiel**.

**Gedaan:**
- `src/components/bottom-nav.tsx`: vaste onderbalk op elk scherm (🔍 Zoeken · grote ronde 🏠 Home · 🪐 Profiel),
  actieve knop paars. Home leegt de terug-stapel. In `_layout.tsx`: Stack → advertentiebanner → onderbalk onder
  elkaar (banner niet meer zwevend; geen extra padding meer nodig).
- Nieuw scherm `src/app/zoeken.tsx`: zoekt vanaf 2 letters in alle collecties (naam in gekozen taal én Engels,
  plus extra zoektermen zoals ingrediënten) en in de buren (naam/bijnaam). Resultaat → `/collectie/<id>?item=<id>`
  opent meteen het detailvenster van dat item (`CollectionScreen` prop `initialItemId`); een buur → Buren.
- `t.tabs` = home/search/profile; nieuwe `t.search`-teksten in 6 talen (enkelvoud/meervoud resultaten).
- Profiel-icoontje daarna van Home gehaald (besluit Silvana): Profiel zit alleen nog rechtsonder in de onderbalk.
  Home heeft nu 15 icoontjes.
- Getest op web: zoeken "karper" → 3 vissen, tik opent detail; onderbalk werkt. Niet op toestel getest.
  Geen nieuwe packages → `eas update` kan; test wel in de preview-build.

## 2026-12-20 — Nieuwe layout: Home als telefoonscherm met app-icoontjes (sessie 2, deel 21)

**Wens Silvana** (n.a.v. een screenshot van een andere Petit Planet-app): de app als "telefoontje met apps".
Gekozen: **tabbalk weg**; bovenaan Home alleen de **volgende verjaardag**. Later komt er nog een balkje met
**beste prijzen voor de crops** (Silvana komt erop terug; staat in de vaste lijst). Eigen stijl, geen
afbeeldingen of ontwerp van die app overgenomen.

**Gedaan:**
- `(tabs)` verwijderd (incl. `app-tabs`, `constants/layout.ts`, Collecties-overzicht). `src/app/index.tsx` =
  nieuw Home: kopje, regel "Volgende verjaardag" (tik → Buren), raster van 16 app-icoontjes (4 naast elkaar,
  emoji op kleurverloop; later Silvana's eigen afbeeldingen): 8 collecties + Buren (🎂-badge als iemand vandaag
  jarig is), Codes, Bloemen kweken en Cloud Save (🔒 zonder Premium), Meldingen, Profiel, Feedback, Premium.
- `profiel.tsx` uit de tabs gehaald, met terug-knop. Vignettes en Recepten via `/collectie/<id>`.
- Kalender, Codes-kaart, mededeling, update-kaart en Premium-blok staan niet meer op Home (kalender zit in
  Buren → Agenda; de update-popup blijft bestaan). `remote-content.announcement` wordt nu nergens getoond.
- Korte namen voor icoontjes: `CollectionDef.shortTitle` (Gewassen/Crops/...; ook in `import_plants.py`) en
  `notifications.short` (Meldingen/Alerts/Avisos/Alertes/Mitteilungen).
- Advertentiebanner zit nu altijd net boven de systeembalk; `useBottomSpace` = 24 (ruimte zit in de Stack).
- Getest op web: alle 6 talen passen, elk icoontje opent het juiste scherm met terug-knop. Niet op toestel
  getest. Geen nieuwe packages → `eas update` kan, maar test de nieuwe navigatie in de preview-build.

## 2026-12-16 — Museumvinkje bij vissen, insecten en kustwezens (sessie 2, deel 20)

**Wens Silvana:** onder elke vis, elk insect en elk kustwezen een vinkje "Museum" om af te vinken of je het
al aan het museum hebt gegeven. (Klopt: die drie hebben al 1–5 sterren; andere collecties niet.)

**Gedaan:**
- `CollectionDef.museum` (types.ts); `museum: true` in fish/insects/seashore én in de generator
  `scripts/gameta/import.py`, zodat het bij een nieuwe import blijft staan.
- `collection-screen.tsx`: vinkje `MuseumToggle` op de kaart (onder de sterren, tekst "Museum") en in het
  detailvenster ("🏛️ In het museum"). Opslag als voortgang onder sleutel `<collectie>:museum` (1 = ja),
  dus gaat mee met Cloud Save. Museum aanvinken markeert het item ook als verzameld (net als een ster).
- Teksten in 6 talen (Museum/Museo/Museu/Musée). Getest op web (nl/pt, kaart + detailvenster).
  Geen nieuwe packages → `eas update` is genoeg.
- Daarna (akkoord Silvana): filterknop **🏛️ Niet in museum** naast Alles / Nog niet / Klaar (alleen bij
  collecties met `museum`); de filterknoppen lopen daar door op twee regels i.p.v. horizontaal te scrollen.

## 2026-12-15 — Invulling compleet; volgende stap afbeeldingen (sessie 2, deel 19)

Silvana: qua invulling is de app nu compleet. Deze week verder met **afbeeldingen importeren**; die maakt ze
zelf, want afbeeldingen uit het spel mogen niet (copyright). Toegevoegd aan de vaste lijst bovenaan.
Uitleg gegeven over de verjaardagsmelding (Premium + schakelaar aan + toestemming → 9:00 op de dag,
alle 16 buren, lokaal ingepland, jaarlijks). Nog op een toestel testen na de nieuwe `eas build`.

## 2026-12-15 — Verjaardagskalender ook op Home (sessie 2, deel 18)

**Wens Silvana:** de verjaardagskalender ook onder "Buren" op het Homescherm; hij blijft ook in de tab
Agenda staan (2 plekken).

**Gedaan:** kalender verhuisd naar een eigen component `src/components/birthday-calendar.tsx`
(`BirthdayCalendar`, + `birthdaysInMonth`), gebruikt in de Home-kaart Buren (onder "Volgende verjaardag",
met ‹ › bladeren) en in `buren.tsx` (tab Agenda). De Home-kaart is niet meer als geheel aantikbaar; de link
"Alle buren en verjaardagen ›" opent het burenscherm. Getest op web. `eas update` is genoeg (de foto-functie
vraagt nog steeds één nieuwe `eas build`).

## 2026-12-15 — Buren, verjaardagsagenda en verjaardagsmelding (sessie 2, deel 17)

**Wens Silvana:** alle buren van https://gameta.gg/petit-planet/neighbors/ in de app: naam, verjaardag,
waar ze van houden, en je vriendschapslevel kunnen invullen. Buren met een lege tabel (geen vriendschap)
onderaan. Plus een soort agenda met de verjaardagen en een Premium-melding als een buur jarig is.

**Gedaan:**
- `scripts/gameta/import_neighbours.py` → `src/data/neighbours.ts`: 16 buren, 11 met vriendschap.
  Per buur: bijnaam, verjaardag, thuisplaneet + regio (Hexia/Taffeh/Norvan), **Houdt van** (met tag
  zoals "Meubel"/"Haar signatuurgerecht"), en extra ook **Vindt leuk** en **Houdt niet van** (staat op
  gameta, handig voor cadeaus). de/fr/es/pt = officiële gameta-namen; nl = namen die de app al gebruikt,
  aangevuld via `translations/neighbours-nl.txt`. Namen van buren worden niet vertaald.
- Zonder vriendschap ("trekken nooit bij je in", onderaan): Elsasani, Mobai, Trixie, Glenn, Mors.
  **Nerina** heeft op gameta wél vriendschapslevels, alleen is nog niet bekend waar ze van houdt → zij
  staat gewoon bij de buren met "Nog niet bekend wat deze buur het liefst krijgt."
  **Besluit Silvana:** Nerina blijft bij de buren met vriendschap (niet onderaan).
  Tekst bij onbekende "Houdt van" aangepast naar "Volgt zodra bekend is waar deze buur van houdt." (6 talen).
- Nieuw scherm `src/app/buren.tsx` met tabs **Buren** (kaarten + level −/+ van 0 t/m 20, max is niet
  bekend) en **Agenda** (binnenkort jarig met "over N dagen", maandkalender ma–zo met ‹ › en jarigen
  gemarkeerd, lijst "Jarig in deze maand"). Levels worden opgeslagen als voortgang (collectie-id `buren`),
  dus ze gaan mee met Cloud Save.
- Home-kaart "Buren" toont nu wie vandaag jarig is of de volgende verjaardag, en opent het burenscherm.
- Meldingen: nieuwe Premium-schakelaar **Verjaardag van een buur**: per buur een jaarlijkse lokale
  melding om 9:00. Premium-teksten (6 talen) noemen nu verjaardagen; "events" uit `lockedRest` gehaald.
- Getest op web (nl): level opslaan na herladen, agenda bladeren, geen overflow. Meldingen niet op toestel
  getest. Geen nieuwe packages → `eas update` is genoeg.

## 2026-12-15 — npm audit-meldingen (sessie 2, deel 16)

Na `npm install` meldt npm "6 vulnerabilities (3 moderate, 3 high)". Gecontroleerd: het gaat om
`decode-uri-component` (via expo-router → query-string) en `minimatch` (via expo → @expo/fingerprint),
diep in Expo zelf. **Niet `npm audit fix --force` draaien**: dat zet Expo-pakketten op verkeerde versies
en breekt de app. Negeren; het lost zich op met Expo-updates.

## 2026-12-15 — Niveaus op de spelerkaart (sessie 2, deel 15)

**Wens Silvana:** onder naam/planeet/UID op Profiel de levels van de 3 hobby's en de boom invullen:
Tuinieren, Bezorging, Koken en Luca Arbor Groei. "Luca Arbor" is een naam en wordt **niet vertaald**
(ook al gebruikt gameta in de/fr/es/pt "Luca-Baum"/"Arbre de Luca" e.d.).

**Gedaan:**
- `player-card.tsx`: blok "Niveaus" met 4 rijen (🌱 Tuinieren, 📦 Bezorging, 🍳 Koken, 🌳 Luca Arbor Groei),
  elk een klein cijferveld (max 3 cijfers, alleen cijfers). Opgeslagen in `levels` binnen
  `PLAYER_PROFILE_KEY` (alleen lokaal, oude opgeslagen kaarten blijven werken).
- Vertalingen: en Gardening/Delivery/Cooking/Luca Arbor Growth; es Jardinería/Reparto/Cocina/
  Crecimiento de Luca Arbor; pt Jardinagem/Entregas/Culinária/Crescimento da Luca Arbor; fr Jardinage/
  Livraison/Cuisine/Croissance de Luca Arbor; de Gärtnern/Lieferung/Kochen/Luca Arbor Wachstum.
  Officiële hobbynamen niet gevonden op gameta; aanpassen als Silvana de in-game namen weet.
- Eerst 2 kolommen geprobeerd, te krap op een telefoon → 4 volle rijen. Getest op web (opslaan na herladen).
- Geen nieuwe packages: `eas update` is genoeg (maar de foto-functie uit deel 13 vraagt nog een `eas build`).

## 2026-12-15 — Dagelijkse automatische codecheck (sessie 2, deel 14)

**Vraag Silvana:** codes komen binnen zonder `eas`, toch? Kan gameta elke 24 uur automatisch worden
gecontroleerd op nieuwe codes, en de app dan meteen bijgewerkt?

**Antwoord/gedaan:**
- Ja: codes staan in `remote-content.json` op `main`; de app haalt dat zelf op (GitHub cachet ±5 min).
  Geen `eas update` of build nodig.
- Nieuw script `scripts/gameta/check_codes.py` (zie `docs/remote-content.md`). Regels: nieuwe codes
  bovenaan met gameta-einddatum of `null`; Silvana's einddatums blijven staan; alleen `null` wordt
  aangevuld; niets verwijderen (verlopen gaat vanzelf); geen `reward`. Bij een onverwachte pagina
  (minder dan 3 codes) wordt niets gewijzigd. Getest: nu 16/16 gelijk, en een testwijziging werkte.
- Geplande taak **"Petit Pocket: dagelijkse codecheck"** (`trig_01UPH22NKA5UFwtNFc99pkGF`): elke dag
  11:41 Nederlandse tijd, nieuwe sessie; bij nieuwe codes commit + PR + merge naar `main` en een
  pushmelding. Bij geen nieuwe codes gebeurt er niets. Beheren/uitzetten:
  https://claude.ai/code/routines/trig_01UPH22NKA5UFwtNFc99pkGF

## 2026-12-15 — Spelerkaart op Profiel + event-melding weg (sessie 2, deel 13)

**Wensen Silvana:**
- Boven "Totale voortgang" op Profiel een stuk waar spelers een **foto van hun personage** uploaden,
  plus hun **naam**, **planeetnaam** en **UID** (kopieerbaar).
- De Premium-melding "Start van een nieuw event" mag ook weg (antwoord op vraag deel 12).

**Gedaan:**
- `src/components/player-card.tsx` ("🧑‍🌾 Mijn personage", bovenaan Profiel): ronde foto (tik = kiezen
  uit galerij, vierkant bijsnijden; wordt verkleind tot 320 px JPEG en als data-URI bewaard), velden
  Naam / Planeet / UID, knop 📋 kopieert de UID (✓ als gekopieerd), "Foto verwijderen".
  Alles **alleen lokaal** (`PLAYER_PROFILE_KEY`), niet in Cloud Save. Teksten in 6 talen.
- Nieuwe packages: `expo-image-picker`, `expo-image-manipulator` (+ plugin in `app.json` met
  NL-uitleg voor fototoegang, camera/microfoon uit). → **Native wijziging: nieuwe `eas build` nodig**
  (een `eas update` is niet genoeg); Silvana moet na `git pull` ook `npm install` doen.
- Privacybeleid: nieuwe sectie "Spelerkaart op je profiel" (alleen lokaal), datum 15-12-2026, HTML herbouwd.
- Meldingen: schakelaar "Start van een nieuw event" weg en event-meldingen altijd uit in de code;
  Premium-teksten/perks zeggen nu "nieuwe codes en wekelijkse Cloud Save-herinnering" (6 talen).
- Getest op web met Playwright: invullen, foto kiezen, UID kopiëren, blijft bewaard na herladen.

## 2026-12-15 — Home: Events weg, Buren erbij; "App-info" (sessie 2, deel 12)

**Besluiten Silvana:**
- Kaart **Events** van Home weg: ze weet nog niet hoe/of ze events wil bijhouden.
- In plaats daarvan een kaart **Neighbours** (nl "Buren"); Silvana stuurt nog meer info over de inhoud.
  Nu staat er een tijdelijke tekst "Binnenkort vind je hier alles over je buren."
- Kopje "Over deze app" op Profiel heet nu **App-info** (6 talen).

**Let op / open:**
- `remote-content.json` en de code voor events (en de Premium-melding "Start van een nieuw event")
  zijn bewust blijven staan, zodat events later terug kunnen. Event-melding: weg (deel 13).
- Volgorde Home nu: update-kaart, Mededeling, Buren, Codes, Premium.

## 2026-12-15 — Meubels en vignettes ook in het Nederlands (sessie 2, deel 11)

**Besluit Silvana:** als iemand een taal kiest, moet álles in die taal zijn → meubels en vignettes
ook in het Nederlands vertalen (open vraag van deel 10 beantwoord). Vuistregel voor de toekomst:
nooit Engelse namen laten staan in een andere taal.

**Gedaan:**
- `scripts/gameta/translations/furniture-nl.txt`: alle 1.055 meubelnamen vertaald. Setnamen als vaste
  Nederlandse naam tussen haakjes, bv. Fresh Start → "(Nieuw Begin)", Maizeglow → "(Maïsgloed)",
  General Store → "(Buurtwinkel)", Grainharvester's → "(Graanoogster)". Verzonnen eigennamen
  (Baridi, Nelumbra, Floradise, Avocuddle, Florium, Daikabutomaru …) blijven zo. Bloem- en
  insectennamen zoals in onze eigen collecties.
- `scripts/gameta/translations/vignettes-nl.txt`: 42 vignettenamen (bv. Outdoor Bistro → Buitenbistro).
- Beide scripts lezen die bestanden; ook de meubels in "Neerzetten" en in voorwaarden zijn nu NL.
- de/es/fr/pt waren al de officiële game-namen.
- tsc + web-export + Playwright (Meubels → Bedden in het NL) OK.

## 2026-12-15 — Vignettes gevuld: 42 stuks (sessie 2, deel 10)

**Wens Silvana:** vignettes van gameta.gg/petit-planet/vignettes/ met naam, wat je moet plaatsen,
grootte, sterren en wat het eventueel ontgrendelt.

**Gedaan:**
- Nieuw script `scripts/gameta/import_vignettes.py` → `src/data/collections/vignettes.ts`: 42 vignettes
  in groepen ⭐ 1 ster (10), ⭐⭐ 2 sterren (23), ⭐⭐⭐ 3 sterren (9). Status Geplaatst → Voltooid (bestond al).
- Detailvenster: Grootte ("Tot 3 × 3"), Neerzetten (lijst, bv. "Tafel ×2 / Zitplaats ×4"), Beloning
  (👣 voetstappen), Ontgrendelt (dier, 5 vignettes; kaart krijgt 🐾) en notitie "Voorwaarden" (bv.
  "Alle planten grenzen aan elkaar"; de grootte-voorwaarde niet dubbel).
- en/de/es/fr/pt = officiële teksten via gameta; nl: vignette- en meubelnamen Engels (zoals bij Meubels),
  algemene onderdelen/voorwaarden/labels vertaald. Diernamen uit onze eigen collecties.
- Geen enkele collectie is nu nog leeg.
- ~~Open vraag: NL-namen Engels laten of vertalen?~~ → vertalen (deel 11).
- tsc + web-export + Playwright (lijst + detail Outdoor Bistro) OK.

## 2026-12-15 — Meubels gevuld: 1.055 stuks (sessie 2, deel 9)

**Wens Silvana:** meubels van gameta.gg/petit-planet/furniture/, alleen namen en afvinkbaar.

**Gedaan:**
- Nieuw script `scripts/gameta/import_furniture.py` → `src/data/collections/furniture.ts`:
  1.055 meubels, 7 sub-tabs (Basismeubels, Functioneel, Interieur, Decoratie, Groen, Buiten,
  Overig) en 33 uitklapbare soorten (Bedden, Zitmeubels, Verlichting, Potplanten, …) met een emoji
  per soort. Status "In bezit". id = gameta-slug.
- Namen in en/de/es/fr/pt = **officiële game-namen** (gameta heeft die taalversies). Nederlands zit
  niet in de game → in het Nederlands de Engelse naam (wat NL-spelers in de game zien). Alleen de
  categorienamen zijn in het Nederlands vertaald.
- gameta's lijstpagina toont maar 100 meubels (`?page=` werkt niet server-side); het script haalt
  daarom elke soortpagina op (33 × 5 talen).
- tsc + web-export + Playwright (Basismeubels → Bedden) OK.
- Nog leeg: alleen Vignettes (gevuld in deel 10).

## 2026-12-15 — Materialen: tabs Mijnen en Verzamelen (sessie 2, deel 8)

- Silvana: sub-tab "Mijnbouw" heet nu **Mijnen** (nl; ook de vindplaats van Steen), en Strand + Overig
  zijn samengevoegd tot één tab **Verzamelen** (Gebroken schelp, Koraaltak, Boomhars).
  Sub-key `verzamelen`; item-id's ongewijzigd. Materialen heeft nu 3 tabs: Hout hakken, Mijnen, Verzamelen.

## 2026-12-15 — Verkoopprijs bij materialen (sessie 2, deel 7)

- Silvana: verkoopprijs mag toch ook bij Materialen. Toegevoegd (`price`, 🪙 op kaart + detail) voor
  alle 16, van gameta (getal bij het munt-icoon): o.a. Gebroken hout 2, hout-soorten 5, Steen 3,
  Kwarts 20, IJzererts 20, Goudvloederts 150, Schelp/Koraaltak 4, Boomhars 20.

## 2026-12-15 — Codes aangevuld vanaf gameta (sessie 2, deel 6)

- Silvana vroeg of gameta.gg/petit-planet/codes/ codes heeft die nog niet in de app staan.
- 4 nieuwe codes toegevoegd aan `remote-content.json` (bovenaan, alleen code + einddatum, zoals
  afgesproken): PTPL1204PLANET, PTPL1204LIFE3, 8BPTGJZNWM8Z, PTPL1204GA (alle: geen einddatum bekend).
  Komt via remote-content in de app, geen app-update nodig.
- Verschil gemeld, niet aangepast: in de app hebben PTPL1204MUFFIN, PTPL1204CHIITAN, PTPL1204LIFESIM
  en PTPL1204LOOPY einddatum 24-02-2027; gameta zegt "geen einddatum bekend".
  **Besluit Silvana:** einddatums van codes die zij zelf heeft gestuurd laten staan (haar
  screenshots gaan voor gameta).

## 2026-12-15 — "Hout & steen" wordt "Materialen" (sessie 2, deel 5)

**Wens Silvana:** catalogus Hout & steen aanpassen naar **Materialen**, met alles van
gameta.gg/petit-planet/materials/; alleen **naam** en **waar/hoe te vinden** noteren.

**Gedaan:**
- `wood-stone.ts` → `src/data/collections/materials.ts`, id `hout-steen` → `materialen` (mocht nog:
  de collectie was leeg, dus geen voortgang verloren). Titel Materialen in 6 talen.
- 16 materialen in 4 sub-tabs: Hout hakken (9: o.a. Gebroken hout, Ginkgohout, Sparrenhout,
  Bamboestam, Cactusvezel), Mijnbouw (4: Steen, Kwarts, IJzererts, Goudvloederts), Strand (2:
  Gebroken schelp, Koraaltak), Overig (1: Boomhars uit reisverrassingsdozen).
- Per item detailregel "Waar te vinden" (lang indrukken); gameta's "(Chance)" = "(soms)".
  Geen prijzen/meubelaantallen (op verzoek alleen naam + vindplaats). Handgeschreven bestand
  (geen script), Engelse namen van gameta, andere talen eigen vertalingen.
- tsc + web-export + Playwright (detail Kwarts) OK.

## 2026-12-15 — Uitleg kleurstipjes bij gewassen (sessie 2, deel 4)

- Silvana vroeg wat de gekleurde stipjes bij de kronen betekenen: de kleuren van de planten die je
  om het gewas zet voor meer kans op die Radiant Crown (details via lang indrukken).
- Op haar verzoek een uitlegregel boven de gewassenlijst: nieuw `CollectionDef.tips`
  (`{ text, subs? }`, getoond als geel notitieblokje onder de hint, gefilterd per sub-tab zoals
  `links`). Gewassen: "👑 Gekleurde stipjes = zet planten in die kleuren eromheen voor meer kans
  op die kroon (houd ingedrukt voor details)." — in 6 talen, gegenereerd door `import_plants.py`.
- Silvana merkt dat ze zelf meer over het spel leert door de app te bouwen. 🙂

## 2026-12-15 — Updatemelding gratis + update-popup + versie op Profiel (sessie 2, deel 3)

**Besluiten Silvana:**
- Alleen de melding voor een **app-update** is gratis en staat **altijd aan** (niet uit te zetten).
  Nieuwe codes, events en de Cloud Save-herinnering blijven Premium. (Open vraag van deel 1 beantwoord.)
- Bij een update moet er altijd een **popup** komen, zodat iedereen de juiste versie heeft.
- Versie onderaan het Profiel, zodat bij problemen duidelijk is welke versie iemand heeft.

**Gedaan:**
- `src/components/update-prompt.tsx` (in `_layout`): popup bij elke app-start zolang
  `latestVersion` (remote-content) nieuwer is → "Bijwerken" (opent Play Store / App Store) of "Later".
  Daarnaast: nieuwe `eas update` wordt gedownload → popup "Nu herstarten". Niet op web/dev.
- `src/constants/store.ts`: Play Store-link (package), `IOS_APP_STORE_ID` nog leeg (zie 📌-lijst).
- Meldingen: bij de eerste start wordt één keer om toestemming gevraagd (ook gratis gebruikers);
  achtergrondtaak draait altijd (met toestemming); updatemelding zonder Premium.
- Pagina Meldingen: bovenaan voor iedereen "🔄 updatemelding staat altijd aan (gratis)"; daaronder
  met Premium aan/uit-schakelaars voor Nieuwe codes, Start van een nieuw event, Wekelijkse Cloud
  Save-herinnering; zonder Premium een Premium-slot. Op web alleen uitleg (geen meldingen op web).
- Profiel: onderaan gecentreerd "Petit Pocket · Versie 1.0.0 · android/ios/web · update xxxxxxxx"
  (of "ingebouwd" als er nog geen eas update is binnengekomen); selecteerbaar om te kopiëren.
- Teksten in 6 talen. tsc + web-export OK. Popup/meldingen niet op een toestel getest (alleen native).

## 2026-12-15 — Gewassen per soort met varianten en marktprijs (sessie 2, deel 2)

**Wens van Silvana:** bij gewassen per gewas (bv. tomaat) de verschillende soorten eronder/naast
elkaar, afvinkbaar, met verkoopprijs en marktprijs (bron: gameta.gg/petit-planet/crops/<gewas>/).

**Gedaan:**
- Sub-tab Gewassen: 17 uitklapbare groepen (graan → groenten → fruit), elk met 9 varianten:
  Verschrompeld, Gewoon, Vreemd, Mollig, Dreamcrown en 4 Radiant Crowns (bv. Rozenkroon,
  Nevelkroon). Elke variant afvinkbaar; kaart toont 🪙 verkoopprijs en 📈 marktprijs (laag–hoog).
- Nieuw optioneel itemveld `market: [laag, hoog]` (types + kaart + detail "Marktprijs", 6 talen).
- Radiant Crowns: kleurstipjes + tip "Grotere kans met N of meer van deze planten in de 8 vakjes
  eromheen: …" (plantnamen vertaald). Knoflook, drakenvrucht en bosbes hebben geen marktprijs.
- Oogsten/landbouwniveau/zaden staan nu op de "Gewoon"-variant. Gewoon-id = oude gewas-id,
  dus eerder afgevinkte gewassen blijven afgevinkt.
- `scripts/gameta/import_plants.py` aangepast: gameta heeft vandaag de crops-lijst (per gewas) en
  de bomenpagina (geen categorieën/prijzen meer) omgegooid. Gewassen komen nu uit de
  detailpagina's; bomen/struiken/wilde ingrediënten worden ongewijzigd overgenomen.
- Nieuwe vertaallijst `scripts/gameta/translations/crop-variants.txt` (kwaliteiten, kroonnamen, Stock).
- Gecontroleerd: tsc, web-export, Playwright (groep Tomaat open, detail Nevelkroon).

**Open:** ~~vraag of alle meldingen Premium blijven~~ — beantwoord in deel 3.

## 2026-12-15 — Premium-blok op Home (sessie 2, deel 1)

**Wensen van Silvana:**
- Home van boven naar beneden: Mededeling, Events, Codes, en een kopje **Premium** met daaronder
  Bloemen kweken, Cloud Save, Meldingen en Voortgangsdashboard.
- **Bloemen kweken wordt Premium.**
- Vissen, insecten en zeekust (de collectierijen) weg van Home.

**Gedaan:**
- Home: blok "✨ Premium" met 4 rijen (icoon, titel, korte uitleg). Met Premium: › naar
  `/kweken`, `/account`, `/meldingen` en `/collecties`; het dashboard toont "x / y · z%" met een
  voortgangsbalk. Zonder Premium: 🔒 en elke rij leidt naar `/premium`. Collectierijen en de
  oude voortgangskaart zijn van Home verwijderd.
- `/kweken`: zonder Premium alleen een PremiumLock-kaart.
- **Meldingen nu helemaal Premium** (stond ook onder het Premium-kopje; voorheen was alleen de
  Cloud Save-herinnering Premium). Nieuw scherm `src/app/meldingen.tsx` met de 4 schakelaars;
  Profiel heeft nu een link-kaart. In `notifications.ts` staat zonder Premium alles uit
  (instellingen blijven bewaard en werken weer zodra Premium actief is).
- Premium-voordelenlijst in 6 talen: + "🌸 Bloemen kweken", "🔔 Meldingen bij nieuwe codes,
  events en updates"; docs (revenuecat-setup, remote-content) bijgewerkt.
- Let op: de detailregel "Kweken: A + B" bij bloemen in de collectie Gewassen is nog gratis zichtbaar.
- Getest in de browser met en zonder (test-)Premium.

## 2026-12-14 — Afsluiting sessie 1 (deel 25)

- Silvana: `git stash` + `git pull` + `npm install` gelukt, alles klopt. Morgen verder.
- Volgende keer mogelijk: collecties Hout & steen, Meubels en Vignettes vullen; layoutfeedback uit
  de browser verwerken. Zie ook de lijst 📌 Onthouden voor later.

## 2026-12-14 — `git pull` geblokkeerd door lokale app.json (sessie 1, deel 24)

- Silvana's `git pull` faalde: lokale wijzigingen in `app.json` (door `eas build` toegevoegd) zouden
  overschreven worden. Opgelost door dezelfde instellingen in `main` te zetten: `expo-updates`
  (~57.0.29) in package.json, en in app.json `owner: gamerdex`, `runtimeVersion {policy: appVersion}`,
  `updates.url https://u.expo.dev/97a49b14-1b59-44d3-af0b-3e6d6f9f7f3f` en
  `extra.eas.projectId 97a49b14-1b59-44d3-af0b-3e6d6f9f7f3f`.
- Silvana: `git stash` → `git pull` → `npm install` (haar lokale versie blijft als reserve in de stash).
- Owner "gamerdex" is afgeleid van "@gamerdex/cod-team-finder" in de EAS-uitvoer; klopt het niet,
  dan meldt `eas build` dat en passen we het aan.

## 2026-12-14 — Home-kop "Welkom bij Petit Pocket" (sessie 1, deel 23)

- Home-kop: titel nu `t.home.welcome` ("Welkom bij Petit Pocket", 6 talen) met als icoon een rond
  uitsnede van de groene planeet uit het logo (`assets/images/header-planet.png`, 256 px) i.p.v. 🪐.
  `ScreenHeader` kreeg daarvoor een optionele prop `iconImage`.
- Mededeling in `remote-content.json`: dubbele welkomstzin verwijderd (alleen "De collecties worden
  ... aangevuld").
- Silvana's screenshot toonde nog "Petit Planet Gids": `git pull` + browser verversen nodig.

## 2026-12-14 — Nieuwe naam "Petit Pocket" + logo (sessie 1, deel 22)

**Besluit Silvana:** de app heet **Petit Pocket**; logo = planeet met rivier, vijver met koi,
lieveheersbeestje, vlinder, bij, vergrootglas en boekje op lichtblauw, met de tekst "Petit Pocket".

**Gedaan:**
- Naam overal vervangen (app.json, appName + disclaimer in 6 talen, privacybeleid, meldingskanaal,
  mededeling in `remote-content.json`, README/AGENTS). Slug, bundle id/package en scheme NIET
  gewijzigd (EAS-project, Android-keystore en Apple-profiel zijn eraan gekoppeld; gebruikers zien ze niet).
- Iconen gemaakt uit het aangeleverde beeld (`assets/branding/petit-pocket-logo-origineel.jpg`):
  de 3D-rand/schaduw van de mockup weggehaald (iOS en Android maken zelf de ronde hoeken).
  `icon.png` (1024), Android adaptive foreground (planeet in de veilige zone) + lichtblauwe
  achtergrond, `favicon.png`, `splash-icon.png` (afgeronde variant, 200 breed op het opstartscherm).
  Het oude monochrome Android-icoon is verwijderd (een silhouet van dit logo werd onduidelijk).
- Let op: het bronbestand is 1024 px JPG; voor de stores is een scherpere/grotere versie (PNG, zonder
  rand) beter als Silvana die heeft. Tekst in het icoon is klein op het beginscherm.
- Zichtbaar in de app na een nieuwe build (icoon/naam zijn native); de browser toont de naam meteen.
- Vraag "moet ik nog eas draaien?" → nu niet: Silvana test in de browser (`git pull` volstaat). Pas een
  preview-build als ze het op haar telefoon wil zien; productie-build pas als de app klaar is.

## 2026-12-14 — App bekijken tijdens ontwikkeling (sessie 1, deel 21)

- Productie-builds (.aab / App Store-build) zijn niet direct te installeren; iOS-productie alleen via
  TestFlight (vereist app in App Store Connect, bewust uitgesteld).
- Advies aan Silvana om de app te bekijken:
  1. Snel, layout: `npx expo start --web` (browser; meldingen/advertenties/aankopen werken daar niet).
  2. Android-telefoon: `eas build -p android --profile preview` → installeerbare .apk via link/QR.
  3. iPhone zonder App Store Connect: `eas device:create` (iPhone registreren via link/QR),
     daarna `eas build -p ios --profile preview` (ad-hoc build, installeren via link/QR).
  4. Daarna wijzigingen naar die testbuilds sturen met `eas update --channel preview`.
- Expo Go werkt niet goed: de app gebruikt native modules (AdMob, RevenueCat, meldingen).
- Silvana bekijkt de app nu in de browser (`npx expo start --web`) — werkt.

## 2026-12-14 — Nieuwe code (sessie 1, deel 20)

- Code **PTPLCOZYGIFT** toegevoegd aan `remote-content.json` (geldig t/m 2027-01-05). Afspraak
  Silvana: bij nieuwe codes alleen de code en de einddatum noteren (geen beloning).

## 2026-12-14 — Builds terugvinden (sessie 1, deel 19)

- Builds blijven bewaard op expo.dev → project → **Builds** (download .aab/.ipa), of `eas build:list`.
- iOS: niet downloaden maar `eas submit -p ios` → "Select a build from EAS" → nieuwste build.
- Android: eerste upload van een nieuwe app moet handmatig in de Play Console (.aab downloaden
  van expo.dev → Play Console → Testen/Productie → nieuwe release → uploaden). Later kan
  `eas submit -p android` (vereist een Google service-account-sleutel).

## 2026-12-14 — Feedback-pagina en aparte codes-pagina (sessie 1, deel 18)

**Vragen van Silvana:**
- Feedbackknop: iedereen kan feedback plaatsen en lezen; gebruikers kunnen hun eigen feedback
  verwijderen; alleen Silvana kan in de app alle feedback verwijderen (met een wachtwoord).
- Codes naar een aparte pagina, zodat Home overzichtelijker wordt.

**Gedaan:**
- `src/app/codes.tsx`: alle codes met kopiëren + afvinken (logica gedeeld via `src/hooks/use-codes.tsx`).
  Home toont nu een compacte kaart "🎁 Codes · X nog niet ingewisseld · Y actief" → tik = codes-pagina.
- `src/app/feedback.tsx` + `src/lib/feedback.ts`; link in Profiel (kaart 💬 Feedback).
  - Supabase: `supabase/feedback.sql` (tabel + RPC-functies + RLS), stappen in
    `docs/supabase-setup.md` stap 5. Lokaal getest op Postgres 16 als rol `anon` (lezen, plaatsen,
    eigen verwijderen, verkeerd/goed beheerderswachtwoord, spamlimiet, melden) en end-to-end in de
    web-app via een tijdelijke testserver.
  - **Wachtwoord:** Silvana gaf het wachtwoord in de chat. Het staat bewust NIET in de code of in Git
    (repo is openbaar en een app is uit te lezen). Het wordt eenmalig in de Supabase SQL Editor
    ingesteld (alleen bcrypt-hash) en door de server gecontroleerd. In de app: Feedback → "🔒 Beheer".
  - Eigen feedback verwijderen werkt zonder account via een willekeurig toestel-token (alleen op het
    toestel waarmee je plaatste).
  - Toegevoegd (niet gevraagd, wel nodig voor Apple-richtlijn 1.2 over openbare inhoud): knop
    **Melden**; gemelde berichten verdwijnen voor de melder, na 3 meldingen voor iedereen.
- Teksten in 6 talen (`codes`, `feedback`), privacybeleid bijgewerkt (feedback is openbaar).

**Nog open:** Supabase is nog niet gekoppeld (URL/anon key leeg) → tot die tijd toont het
feedbackscherm "wordt nog opgezet". Daarna: `supabase/feedback.sql` uitvoeren + wachtwoord instellen.

## 2026-12-14 — Vraag: platform kiezen bij `eas build` (sessie 1, deel 17)

- Silvana kreeg bij `eas build` de keuze All / Android / iOS. Advies: **Android**, tenzij er een
  Apple Developer-account (€ 99/jaar) is. "All" bouwt ook iOS en vraagt dan om in te loggen bij
  Apple; zonder dat account mislukt het iOS-deel. Later kan iOS altijd nog los
  (`eas build -p ios`).
- Silvana heeft een Apple Developer-account → bouwt met **All** (Android + iOS).
- Recepten hoeven niet ingevoerd te worden: `git pull` vóór `eas build` haalt ze binnen.
- `eas build` faalde bij Silvana met "expo config --json exited with non-zero code: 1". Hier werkt
  `npx expo config` wel → waarschijnlijk ontbraken lokaal de nieuwe packages (expo-notifications,
  expo-background-task, expo-task-manager uit deel 15). Oplossing: `npm install` na `git pull`.
  **Onthouden:** na een pull met gewijzigde `package.json` altijd eerst `npm install`.
- Daarna installeerde `eas build` zelf **expo-updates** op Silvana's pc (updates.url
  `https://u.expo.dev/97a49b14-1b59-44d3-af0b-3e6d6f9f7f3f`, runtimeVersion policy appVersion) en vroeg
  om opnieuw te draaien. Die wijzigingen (app.json, package.json, package-lock.json) staan alleen lokaal:
  Silvana zet ze na de build eenmalig via VS Code Bronbeheer → Commit + Sync op GitHub, zodat een
  volgende `git pull` niet botst. Volgende sessie: controleren of ze in `main` staan.
- Eerste Android-build: EAS heeft een nieuwe **Android Keystore** gegenereerd en bewaart die op de
  Expo-server (remote credentials). Nooit verwijderen: Play Store-updates moeten met dezelfde sleutel.
- iOS: bestaand Apple **distribution certificate** hergebruikt (ook gebruikt door
  @gamerdex/cod-team-finder; verloopt 3 nov 2027). Apple staat maar een paar van deze certificaten
  per account toe, dus hergebruiken is de bedoeling. Rond nov 2027 vernieuwen.
- iOS: nieuw **provisioning profile** voor Petit Planet Gids laten genereren (Y).
- iOS: bestaande Apple **Push Key** van Heartopedia hergebruikt (1 key werkt voor alle apps van het account).
- Eerste productie-builds (Android + iOS, profiel `production`) draaien op EAS. Android levert een
  .aab (voor Play Console, niet direct te installeren); iOS indienen via `eas submit -p ios`.

## 2026-12-14 — Recepten van gameta.gg (sessie 1, deel 16)

**Vraag van Silvana:** recepten van https://gameta.gg/petit-planet/recipes/ toevoegen, te sorteren
op kookpot, oven en blender, met ingrediënten en effect.

**Gedaan:**
- Nieuw script `scripts/gameta/import_recipes.py` genereert `src/data/collections/recipes.ts`:
  **166 recepten**. Sub-tabs: Kookpot (84), Oven (49), Blender (24), Bijzonder (9: de 8
  wonderfeesten en Mysterieuze thee, die geen vast kookgerei hebben). Groepen per soort:
  eenvoudig, signatuur, banket, geheim, wonderfeest, mysterieus.
- Detailvenster per recept: ingrediënten met aantal, kookgerei, soort, kookniveau, smaak,
  kracht, kooktijd en effect (naam + kans + duur/aantal keer), met de uitleg van het effect
  als notitie. Wonderfeesten: notitie uit welke soort gerecht ze toevallig ontstaan.
- Zoeken vindt nu ook ingrediënten en effecten (nieuw optioneel veld `search` op items, in
  `collection-screen.tsx`): bv. "melk", "vlees" of "hengelaarskracht".
- Vertalingen: `translations/recipes.txt` (165 namen) en `translations/recipe-terms.txt`
  (ingrediënten, soorten, smaken, effecten) in alle 6 talen; gewassen uit `plants.txt`.
- Geen plaatjes (emoji per soort gerecht). Item-id's = gameta-slugs.
- Gecontroleerd: tsc, web-export, Playwright (tabs, zoeken op "milk", detailvenster).

**Nog open:** hout & steen, meubels en vignettes zijn nog leeg.

## 2026-12-14 — Premium-functies en meldingen (sessie 1, deel 15)

**Besluiten van Silvana:**
- **Totale voortgang** en **Cloud Save** worden Premium.
- Prijzen: **€ 3 per maand / € 30 per jaar** (jaar = "2 maanden gratis"). Nog in te stellen in
  App Store Connect / Google Play / RevenueCat (zie `docs/revenuecat-setup.md`).
- Instelling **meldingen** voor: app-update, nieuwe codes, wekelijkse Cloud Save-herinnering,
  start van een nieuw event.

**Gedaan:**
- Premium-poort: Home "Jouw voortgang" en Profiel "Totale voortgang" tonen zonder Premium een
  `PremiumLock`-kaart (component `src/components/premium-lock.tsx`). Voortgang per collectie
  blijft gratis.
- Cloud Save: `ProgressProvider` synchroniseert alleen met Premium (anders gepauzeerd, lokaal werkt
  alles). Account-scherm: zonder Premium geen inlogformulier maar uitleg + link naar Premium;
  al ingelogd zonder Premium → "gepauzeerd", uitloggen/account verwijderen blijft mogelijk.
- Premium-scherm: nieuwe voordelenlijst en label "2 maanden gratis" bij het jaarabonnement.
- Meldingen (alleen iOS/Android, op web verborgen) via `expo-notifications` +
  `expo-background-task` + `expo-task-manager` (`src/lib/notifications.ts`,
  `src/hooks/use-notifications.tsx`), instellingen in Profiel → 🔔 Meldingen (standaard alles uit;
  toestemming wordt gevraagd bij aanzetten):
  - geen pushserver: een achtergrondtaak haalt een paar keer per dag `remote-content.json` op en
    meldt nieuwe codes, events die begonnen zijn en een nieuwe app-versie;
  - toekomstige events worden vooraf ingepland op hun starttijd;
  - wekelijkse Cloud Save-herinnering: zondag 18:00, alleen met Premium.
  - Elke code/event/versie wordt maar één keer gemeld; bij de eerste keer worden bestaande codes
    alleen onthouden.
- `remote-content.json` heeft nu `latestVersion` (nu "1.0.0"). Hoger zetten ná een store-release →
  oudere apps tonen op Home "Nieuwe versie" en sturen een melding.
- Privacybeleid: sectie "Meldingen" (NL/EN), datum 14 december 2026; HTML opnieuw gebouwd.
- Kleine fix: lange collectienaam liep over het getal in de collectierij.

**Let op:** nieuwe native modules → er is een **nieuwe build** (`eas build`) nodig; een
`eas update` alleen is niet genoeg. Meldingen/achtergrondtaak zijn niet op een echt toestel getest
(alleen typecheck + Android/web-bundel).

## 2026-12-14 — Bloemen kweken (sessie 1, deel 14)

- Op verzoek van Silvana (screenshot "Lily breeding"): nieuw scherm **Bloemen kweken** (`/kweken`),
  bereikbaar via de knop "🧬 Bloemen kweken" boven de lijst bij Gewassen → Bloemen (en Alles).
- Kweekbomen van gameta.gg (flowers/breeding): 24 bomen, 48 gekweekte kleuren, 13 soorten;
  Petunia: nog geen combinatie bekend (melding in de app). Data gegenereerd in
  `src/data/flower-breeding.ts` door `scripts/gameta/import_plants.py`.
- Weergave zoals in de game: twee ouders boven, haakje, kind eronder; cirkel gevuld met de
  kleur(en) van de variant, rand = zeldzaamheid (grijs/blauw/paars/goud). Boom krimpt mee met
  de schermbreedte (anders horizontaal scrollen). Tik op een bloem = verzameld afvinken (zelfde
  voortgang als de collectie, ✓-badge).
- Uitleg "Zo werkt het" (4 stappen, zeldzaamheid, zeldzame kleuren vallen terug) in eigen
  woorden, 6 talen; bronvermelding "Combinaties: gameta.gg".
- Detailvenster van een gekweekte kleur toont nu ook "Kweken: Groenblauw + Groenblauw".
- Generiek: `CollectionDef.links` (knop naar extra scherm, optioneel per sub-tab).

## 2026-12-14 — Codes afvinken (sessie 1, deel 13)

- Op verzoek van Silvana: elke code op Home heeft naast de kopieerknop een afvinkvakje
  ("ingewisseld"). Afgevinkte codes worden doorgestreept/gedimd en zakken naar onderen.
  Opgeslagen in de voortgang onder sleutel `codes` (itemId = de code) → gaat mee met Cloud Save.
- Getest in de webversie: codes worden live van GitHub `main` geladen, kopiëren en afvinken werken.

## 2026-12-14 — Eerste codes (sessie 1, deel 12)

- 11 codes van Silvana in `remote-content.json` gezet (PTPL1204 t/m 3 jan 2027; EB6BZW2FK4YV,
  CUPTPL1204, PTPL1204COZY/MUFFIN/CHIITAN/SMURFS/LIFESIM/LOOPY t/m 24 feb 2027; PTPL1204WINX en
  PTPL1204MIRALA zonder einddatum). Beloning onbekend → weggelaten.
- De geplakte tekst bevatte onzichtbare tekens (U+2060) vóór de codes; die zijn verwijderd,
  anders zou de kopieerknop een ongeldige code kopiëren.
- `reward` is nu optioneel (type, validatie en Home-weergave aangepast) — vereist een app-update
  om codes zonder beloning te tonen in oudere builds (er is nog geen release, dus geen probleem).

## 2026-12-14 — Plek op de kaartjes (sessie 1, deel 11)

- Op verzoek van Silvana: bij vissen en insecten staat de plek (📍 Rivier, 📍 Op bomen …) nu ook
  op elk kaartje, boven de seizoenen — handig als je op naam zoekt. Werkt voor elke collectie met
  `subTabsAreLocations`.

## 2026-12-14 — Sub-tabs en filters volledig zichtbaar (sessie 1, deel 10)

- Melding Silvana: bij Insecten viel "On the ground" van het scherm (horizontaal scrollen was
  niet duidelijk). Sub-tabs, seizoenfilter en dagdeelfilter lopen nu door op meerdere regels
  (`Segmented` prop `wrap`), zodat alle opties altijd zichtbaar zijn.

## 2026-12-13 — GitHub-werk door de assistent (sessie 1, deel 9)

- Silvana wil alleen nog VS Code doen (`git pull`). Afspraak: de assistent maakt zelf de pull
  requests naar `main` én voegt ze samen. Vastgelegd in `AGENTS.md` (Werkwijze).
- PR #2 (sterren + dagdeelfilter) is zo samengevoegd.

## 2026-12-13 — Dagdeelfilter (sessie 1, deel 8)

- Op verzoek van Silvana: filter op dagdeel onder het seizoenfilter (alleen bij collecties met
  dagdeel: vissen, insecten, zeekust): Alle dagdelen / 🕒 Hele dag / 🌤️ Overdag / 🌙 's Nachts.
- Keuze: "Overdag" en "'s Nachts" tonen ook de items die de hele dag te vinden zijn (= wat je
  op dat moment kunt vangen); "Hele dag" toont alleen die items.
- Nieuwe tekst `times.all` in alle 6 talen.

## 2026-12-13 — Sterren vullen op (sessie 1, deel 7)

- Op verzoek van Silvana: sterren werken nu als waardering. Tik op ster 4 = sterren 1–4
  gevuld (i.p.v. elke ster los aanvinken); nog eens op dezelfde ster = alles leeg.
  Geldt voor de kaart én het detailvenster (vissen, insecten, zeekust).
- Opslag blijft een bitmasker (n sterren = (1<<n)-1); oude losse-sterren-data wordt
  gelezen als de hoogste aangevinkte ster. Geen migratie nodig.

## 2026-12-13 — Branch `main` aangemaakt (sessie 1, deel 6)

- Met toestemming van Silvana: `main` aangemaakt op de stand van `claude/wizardly-wozniak-cw78fu`
  (commit 9192b37). De remote-content-URL (`raw.githubusercontent.com/.../main/remote-content.json`)
  werkt nu (HTTP 200).
- Standaardbranch op GitHub kon vanuit de sessie niet worden aangepast (geen rechten op
  repo-instellingen); Silvana heeft hem zelf op `main` gezet (gecontroleerd via de API).
- Werkwijze vanaf nu: wijzigingen op de claude-branch, via een (draft) pull request naar `main`.
- PR #1 samengevoegd. Silvana heeft de repo lokaal gecloned en geopend in VS Code (werkt).

## 2026-12-13 — Gewassen, bloemen & bomen (sessie 1, deel 5)

**Verzoek van Silvana:** alle crops, bloemen en bomen van gameta.gg/petit-planet/crops/ toevoegen;
bomen ontbraken nog; bij bloemen elke soort uitklapbaar met de kleuren eronder.

**Gedaan:**
- Collectie `gewassen` heet nu "Gewassen, bloemen & bomen" (id ongewijzigd) — 134 items:
  - Gewassen (17), gegroepeerd Graan / Groenten / Fruit; kaart = normale prijs, detail =
    oogsten (1 of 3 daarna verwelkt), landbouwniveau, prijs Dreamcrown, zaadbron (+ zaadprijs).
  - Wilde ingrediënten (4): wild gras + 3 paddenstoelen, met groeiplek.
  - Bloemen (93 kleurvarianten van 14 soorten): elke soort is een **uitklapbare groep**
    (standaard dicht, kop toont voortgang bv. "Lelie 1/6"); item-naam = alleen de kleur
    (Wit, Zwart fluweel …), kleurstipjes op de kaart, kleuren in het detailvenster.
  - **Nieuwe sub-tab Bomen & struiken** (20): Fruitbomen / Overige bomen / Struiken, met
    opbrengst (Appel, Hout …) en groeiplek (Hexia / Taffeh / Eilandjes).
- Nieuw generiek mechanisme `groups` + `item.group` (+ `item.colors`) in `CollectionDef`;
  zoeken matcht ook de groepsnaam en klapt groepen met treffers open. Kaarten per groep in
  rijen van 3.
- Emoji per item als icoon (🍅 🥕 🍎 🍄 🌻 …) — geen plaatjes.
- Item-id's = gameta-slug (gewassen/bomen) of slug van de volledige Engelse variantnaam
  (`white-lily`, `black-velvet-lily`).
- Script `scripts/gameta/import_plants.py` + vertaaltabellen `plants.txt`, `flowers.txt`.
- "1 munten" → "1 munt" (enkelvoud in alle 6 talen).

**Aannames (nog te checken in de game):** eigen vertalingen van fantasienamen (Dreamcrown
onvertaald, Glenn's Goods onvertaald); "Moss Rose" vertaald als Portulaca; boomprijs = "Sells for"
van gameta (de boom/zaailing zelf).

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
