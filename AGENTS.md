# Petit Pocket — instructies voor AI-assistenten

Onofficiële fan-gids-app **Petit Pocket** (tot 2026-12-14: "Petit Planet Gids") voor de mobiele game **Petit Planet**, opgezet naar het
voorbeeld van Heartopedia (repo `Thesilly1995/heartopia-guide`). Eigenaar: Silvana (GamerDex).

## Expo is veranderd — vertrouw niet op je trainingsdata

Dit project draait op **Expo SDK 57** (React Native 0.86, React 19.2, Expo Router 57).
Lees de versie-specifieke docs op https://docs.expo.dev/versions/v57.0.0/ voordat je
Expo/React Native-API's gebruikt. Native tabs komen op SDK 57 nog uit
`expo-router/unstable-native-tabs` (pas vanaf SDK 58 `expo-router/native-tabs`).

## Werkwijze

- **Sessielog**: lees `docs/SESSION_LOG.md` voor context over eerdere sessies, en zet na
  elke sessie met noemenswaardige wijzigingen/besluiten een nieuwe sectie bovenaan.
  De gebruiker wil dat alles wat besproken en besloten wordt daar meteen wordt vastgelegd.
  Bovenaan staat een vaste lijst **📌 Onthouden voor later** (o.a. Supabase opzetten): breng die
  zelf ter sprake als het moment daar is, en werk hem bij.
- Communiceer met de gebruiker in het Nederlands.
- Packages toevoegen: `npx expo install <pkg>`. Uitzonderingen (te nieuwe peer-deps):
  `react-native-purchases@^10`, `react-native-google-mobile-ads@16` — zelfde als Heartopedia.
- Nieuwe native packages (bv. expo-image-picker) vragen een nieuwe `eas build`; meld dat aan Silvana.
- Controleren voor je klaar bent: `npx tsc --noEmit` en `npx expo export -p web`.
- Elke taal volledig vertaald (besluit 2026-12-15): ook namen van meubels/vignettes; geen Engels
  laten staan in nl/es/pt/fr/de. Officiële game-namen (via gameta) waar beschikbaar.
- Content (items per collectie) wordt stap voor stap aangeleverd via screenshots van de
  gebruiker; zie `docs/content-toevoegen.md`. Verzin geen itemnamen.
- Na codewijzigingen die de gebruiker zelf uitrolt: altijd eerst `git pull`, dan pas
  `eas update` / `eas build`.
- **Commando's altijd in kopieerbare vorm** (wens Silvana, 2026-12-29): geef `git pull` en het
  `eas update`/`eas build`-commando elk in een eigen ```bash-codeblok, compleet met `--message "..."`, zodat
  ze het zo kan kopiëren. Nooit alleen in lopende tekst.
- **GitHub doet de assistent zelf** (toestemming Silvana, 2026-12-13): werk op de claude-branch,
  push, maak een pull request naar `main` en voeg die zelf samen (ready_for_review + merge via
  `gh api`). Silvana hoeft alleen in VS Code `git pull` te doen. Geen force-push naar `main`.

## Structuur

- `src/app/` — routes. **Geen tabbalk meer** (besluit 2026-12-20): `index` (Home) is een "telefoonscherm"
  met app-icoontjes (Omnidex + Vignettes + Buren, Greenmarket, Handel, Codes, Kweken, Meldingen, Cloud Save, Feedback, Premium;
  Profiel zit alleen in de onderbalk); elk scherm is een Stack-scherm met terug-knop. Onderin altijd `BottomNav` (links Zoeken →
  `zoeken`, midden Home, rechts Profiel); de advertentiebanner staat daar direct boven. `profiel` (spelerkaart + voortgang + instellingen taal/weergave/server; serverkeuze via `use-server`, bij de eerste start eerst `server-welcome`),
  `omnidex` (overzicht: Wezens/Planten/Gerechten/Meubels/Kleding/Diversen, zie `src/lib/omnidex.ts`), `omnidex/wezens` (vissen/insecten/zeekust met 3 knoppen, `?tab=`), `collectie/[id]` (generiek collectiescherm, ook vignettes en recepten), `kweken` (kweekbomen bloemen), `codes` (alle codes), `markt` (Greenmarket: spelers delen zelf crop-prijzen + Star Code via Supabase, `supabase/market.sql`; Home-kaart `market-bar`; NIET van gameta halen, hun voorwaarden verbieden scrapen), `handel` (rekjes: spelers delen Star Code + max. 3 items met prijs/aantal via Supabase, `supabase/trading.sql`; alles behalve kleding, meubels en vignettes), `buren` (buren + verjaardagsagenda; vriendschapslevel = voortgang onder collectie-id `buren`), `meldingen` (meldingsinstellingen; updatemelding gratis/altijd aan, rest Premium), `feedback` (openbare feedback, SQL in `supabase/feedback.sql`), `account` (Cloud Save), `premium`, `privacy`.
- `src/data/collections/` — één bestand per collectie; registry in `index.ts`.
- `src/data/collections/clothing.ts` — gegenereerd door `scripts/petitplanetdex/import_clothing.py` (bron petitplanetdex.com,
  alleen feiten, geen beschrijvingen/plaatjes; vertalingen in `scripts/petitplanetdex/translations/clothing.txt`).
- `src/data/neighbours.ts` — gegenereerd door `scripts/gameta/import_neighbours.py` (nl via
  `translations/neighbours-nl.txt`; "Luca Arbor" en eigennamen nooit vertalen).
- `src/hooks/use-progress.tsx` — alle voortgang (één AsyncStorage-sleutel) + automatische sync.
- `src/lib/progress-data.ts` — datamodel + merge (per item wint nieuwste wijziging).
- `src/i18n/strings.ts` — UI-teksten in nl/en/es/pt/fr/de.
- `remote-content.json` — events/codes/mededeling zonder app-update (`docs/remote-content.md`).
  Nieuwe codes komen er dagelijks automatisch in via `scripts/gameta/check_codes.py` (geplande taak).
- `src/data/privacy-content.json` → `python3 scripts/build-privacy-html.py` → `public/privacy-policy.html`.
- Naam/logo: weergavenaam "Petit Pocket" (`app.json` name + `appName` in strings). Slug
  `petit-planet-guide`, bundle id/package `com.thesilly1995.petitplanetguide` en scheme bewust
  NIET gewijzigd (EAS-project, keystore en Apple-profiel hangen eraan). Origineel logo:
  `assets/branding/petit-pocket-logo-origineel.jpg`; iconen in `assets/images/` zijn daarvan afgeleid.
- Setup-docs: `docs/supabase-setup.md`, `docs/revenuecat-setup.md`, `docs/admob-setup.md`.
