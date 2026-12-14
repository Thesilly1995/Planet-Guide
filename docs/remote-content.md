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
- `reward` is optioneel (weglaten als de beloning onbekend is). Plak codes zonder onzichtbare
  tekens (kopiëren uit Discord/sites voegt soms een onzichtbaar teken toe).

Komen er later andere terugkerende dingen bij (bv. wekelijks wisselende
locaties), dan breiden we het schema uit in `src/lib/remote-content.ts`.
