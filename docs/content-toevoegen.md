# Content toevoegen aan een collectie

Elke collectie staat in `src/data/collections/<naam>.ts`:

| Collectie | Bestand | id (URL + voortgang) | Statussen |
|---|---|---|---|
| Vissen | `fish.ts` | `vissen` (sub-tabs `rivier`, `laagland`, `hoogland`, `zee`) | Verzameld + 1–5 sterren |
| Insecten | `insects.ts` | `insecten` (sub-tabs per plek: `lucht`, `bomen`, `bloemen`, `struiken`, `grond`, `rotsen`, `gewassen`, `kliffen`) | Verzameld + 1–5 sterren |
| Zeekust | `seashore.ts` | `zeekust` | Verzameld + 1–5 sterren |
| Gewassen, wilde ingrediënten & bloemen | `crops.ts` | `gewassen` (sub-tabs `gewassen`, `wild`, `bloemen`) | Verzameld |
| Hout & steen | `wood-stone.ts` | `hout-steen` (sub-tabs `hout`, `steen`) | Verzameld |
| Meubels | `furniture.ts` | `meubels` | In bezit |
| Vignettes | `vignettes.ts` | `vignettes` | Geplaatst → Voltooid |
| Recepten | `recipes.ts` | `recepten` | Gekookt |

Een item ziet er zo uit:

```ts
{
  id: 'regenboogforel',            // uniek, kleine letters, NOOIT meer wijzigen
  name: { nl: 'Regenboogforel', en: 'Rainbow trout' },
  sub: 'gewassen',                 // alleen bij collecties met sub-tabs
  image: require('@/assets/images/items/vissen/regenboogforel.png'), // of een URL, of weglaten
  emoji: '🐟',                     // fallback zonder plaatje
  details: [
    { label: { nl: 'Locatie', en: 'Location' }, value: { nl: 'Rivier', en: 'River' } },
  ],
  note: { nl: 'Alleen bij regen', en: 'Only when it rains' },
  seasons: ['spring', 'summer', 'autumn', 'winter'], // alle 4 = "Alle seizoenen"
  time: 'any',                     // 'any' (hele dag) | 'day' (overdag) | 'night' ('s nachts)
  price: 35,                       // verkoopprijs in munten
}
```

Sterren: zet `stars: true` op de collectie; gebruikers kunnen dan per item 1★ t/m 5★
los aanvinken (opgeslagen als bitmasker onder `<collectie-id>:stars`). Een ster
aanvinken markeert het item ook als verzameld.


Statussen aanpassen (bv. recepten "Geleerd → Gekookt"): pas `statuses` van de
collectie aan en voeg zo nodig een label toe onder `statuses` in
`src/i18n/strings.ts` (in alle 6 talen).

Plaatjes: zet ze in `assets/images/items/<collectie>/` (liefst PNG, ±256×256,
transparante achtergrond).

## Vissen, insecten en zeekust verversen

Deze drie komen van gameta.gg. Komen er items bij in de game:

```bash
python3 scripts/gameta/import.py
```

Nieuwe items zonder vertaling worden gemeld; voeg ze toe aan
`scripts/gameta/translations/<categorie>.txt` (`Engels|nl|es|pt|fr|de`) en draai
het script opnieuw. Geen plaatjes (bewuste keuze).
