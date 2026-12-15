# Remote content (`remote-content.json`)

De app haalt bij het opstarten `remote-content.json` op (URL in
`src/constants/remote.ts`). Daarmee pas je wisselende content aan **zonder
nieuwe appversie**: gewoon het bestand op `main` aanpassen en pushen. De app
toont tot die tijd de laatst opgehaalde versie (cache), ook offline.

> Werkt via `raw.githubusercontent.com` alleen als de repo **publiek** is. Bij
> een private repo: host het bestand elders (bv. de Vercel-site of een publieke
> Gist) en zet die URL in `src/constants/remote.ts`.
> GitHub cachet raw-bestanden ±5 minuten.

## Schema

Teksten zijn "Localized": `en` is verplicht, `nl`/`es`/`pt`/`fr`/`de` optioneel
(ontbreekt een taal, dan valt de app terug op Engels).

```json
{
  "updatedAt": "2026-12-13T00:00:00Z",
  "announcement": { "nl": "Tekst bovenaan Home", "en": "Text at the top of Home" },
  "events": [
    {
      "id": "winter-2026",
      "emoji": "❄️",
      "title": { "nl": "Winterfeest", "en": "Winter festival" },
      "description": { "nl": "Korte uitleg", "en": "Short explanation" },
      "start": "2026-12-15T00:00:00Z",
      "end": "2027-01-05T23:59:59Z"
    }
  ],
  "codes": [
    {
      "code": "PETIT2026",
      "reward": { "nl": "100 munten", "en": "100 coins" },
      "expires": "2026-12-31"
    }
  ]
}
```

- `announcement`: `null` of weglaten = geen mededeling.
- Events worden alleen getoond tussen `start` en `end` (beide optioneel).
- Codes verdwijnen automatisch na de dag van `expires` (`null` = geen einddatum bekend).
- `latestVersion`: de nieuwste app-versie in de stores (bv. `"1.1.0"`). Zet deze pas hoger
  nadat een nieuwe versie écht in de App Store én Google Play staat: oudere apps tonen dan bij
  elke start een **popup** ("Bijwerken" opent de store / "Later"), een kaart op Home, en één keer
  een melding. Dit is gratis en staat altijd aan, voor iedereen (besluit 2026-12-15).
  Een `eas update` (zonder nieuwe store-versie) wordt automatisch gedownload; daarna verschijnt een
  popup "Nu herstarten". Voor de iOS-knop "Bijwerken" moet `IOS_APP_STORE_ID` in
  `src/constants/store.ts` ingevuld zijn.
- Nieuwe codes en events worden (met Premium, als de gebruiker dat aan heeft) automatisch gemeld: de app
  kijkt een paar keer per dag op de achtergrond. Een event met een `start` in de toekomst wordt
  vooraf ingepland en gemeld op de starttijd.
- `reward` is optioneel (weglaten als de beloning onbekend is). Plak codes zonder onzichtbare
  tekens (kopiëren uit Discord/sites voegt soms een onzichtbaar teken toe).

## Automatische codecheck (elke dag)

`python3 scripts/gameta/check_codes.py` vergelijkt https://gameta.gg/petit-planet/codes/ met
`remote-content.json` (`--dry-run` = alleen tonen). Nieuwe codes komen bovenaan met de einddatum van
gameta (of `null`); bestaande codes en einddatums blijven staan, alleen een ontbrekende einddatum wordt
aangevuld; verdwenen codes worden alleen gemeld. Een geplande taak (Claude, elke dag om 11:41
Nederlandse tijd, id `trig_01UPH22NKA5UFwtNFc99pkGF`) draait dit script en zet nieuwe codes via een
PR op `main`. Codes met de hand toevoegen kan nog steeds.

Komen er later andere terugkerende dingen bij (bv. wekelijks wisselende
locaties), dan breiden we het schema uit in `src/lib/remote-content.ts`.
