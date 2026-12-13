# Content toevoegen aan een collectie

Elke collectie staat in `src/data/collections/<naam>.ts`:

| Collectie | Bestand | id (URL + voortgang) | Statussen |
|---|---|---|---|
| Vissen | `fish.ts` | `vissen` | Verzameld |
| Insecten | `insects.ts` | `insecten` | Verzameld |
| Zeekust | `seashore.ts` | `zeekust` | Verzameld |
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
}
```

Statussen aanpassen (bv. recepten "Geleerd → Gekookt"): pas `statuses` van de
collectie aan en voeg zo nodig een label toe onder `statuses` in
`src/i18n/strings.ts` (in alle 6 talen).

Plaatjes: zet ze in `assets/images/items/<collectie>/` (liefst PNG, ±256×256,
transparante achtergrond).
