# Content toevoegen aan een collectie

Elke collectie staat in `src/data/collections/<naam>.ts`:

| Collectie | Bestand | id (URL + voortgang) | Statussen |
|---|---|---|---|
| Vissen | `fish.ts` | `vissen` (sub-tabs `rivier`, `laagland`, `hoogland`, `zee`) | Verzameld + 1–5 sterren |
| Insecten | `insects.ts` | `insecten` (sub-tabs per plek: `lucht`, `bomen`, `bloemen`, `struiken`, `grond`, `rotsen`, `gewassen`, `kliffen`) | Verzameld + 1–5 sterren |
| Zeekust | `seashore.ts` | `zeekust` | Verzameld + 1–5 sterren |
| Gewassen, bloemen & bomen | `crops.ts` (gegenereerd) | `gewassen` (sub-tabs `gewassen`, `wild`, `bloemen`, `bomen`; met groepen) | Verzameld |
| Materialen (tot 2026-12-15 "Hout & steen") | `materials.ts` | `materialen` (sub-tabs `hout`, `mijnbouw` ("Mijnen"), `verzamelen`) | Verzameld |
| Meubels | `furniture.ts` (gegenereerd) | `meubels` (7 sub-tabs per hoofdgroep, 33 uitklapbare soorten) | In bezit |
| Vignettes | `vignettes.ts` (gegenereerd) | `vignettes` (groepen per aantal sterren) | Geplaatst → Voltooid |
| Recepten | `recipes.ts` | `recepten` | Gekookt |

Een item ziet er zo uit:

```ts
{
  id: 'regenboogforel',            // uniek, kleine letters, NOOIT meer wijzigen
  name: { nl: 'Regenboogforel', en: 'Rainbow trout' },
  sub: 'gewassen',                 // alleen bij collecties met sub-tabs
  emoji: '🐟',                     // fallback zonder plaatje
  details: [
    { label: { nl: 'Locatie', en: 'Location' }, value: { nl: 'Rivier', en: 'River' } },
  ],
  note: { nl: 'Alleen bij regen', en: 'Only when it rains' },
  seasons: ['spring', 'summer', 'autumn', 'winter'], // alle 4 = "Alle seizoenen"
  time: 'any',                     // 'any' (hele dag) | 'day' (overdag) | 'night' ('s nachts)
  price: 35,                       // verkoopprijs in munten
  group: 'lily',                   // optioneel: groep (zie hieronder)
  colors: ['#EBEDF1'],             // optioneel: kleurstipjes op de kaart
}
```

Groepen: geef de collectie `groups: [{ key, label, sub?, collapsed? }]` en zet op elk
item `group`. Het scherm toont dan per groep een kop met voortgang (bv. "Lelie 1/6") die je
in- en uitklapt; `collapsed: true` = standaard dicht. Zoeken vindt ook op groepsnaam en
klapt groepen met treffers automatisch open. Gebruikt bij gewassen (bloemsoort met
kleurvarianten; graan/groenten/fruit; fruitbomen/overige bomen/struiken).

Sterren: zet `stars: true` op de collectie; gebruikers geven dan per item een
waardering van 1★ t/m 5★: tik op ster 4 = sterren 1–4 gevuld, nog eens op dezelfde ster
= leeg (opgeslagen als gevuld bitmasker onder `<collectie-id>:stars`). Sterren geven
markeert het item ook als verzameld.


Statussen aanpassen (bv. recepten "Geleerd → Gekookt"): pas `statuses` van de
collectie aan en voeg zo nodig een label toe onder `statuses` in
`src/i18n/strings.ts` (in alle 6 talen).


## Vissen, insecten en zeekust verversen

Deze drie komen van gameta.gg. Komen er items bij in de game:

```bash
python3 scripts/gameta/import.py
```

Nieuwe items zonder vertaling worden gemeld; voeg ze toe aan
`scripts/gameta/translations/<categorie>.txt` (`Engels|nl|es|pt|fr|de`) en draai
het script opnieuw. Geen plaatjes (bewuste keuze).

## Gewassen, bloemen en bomen verversen

```bash
python3 scripts/gameta/import_plants.py
```

Genereert `src/data/collections/crops.ts` (niet met de hand bewerken) uit
gameta.gg crops/flowers/trees (+ detailpagina's van gewassen voor de zaadbron).
Vertalingen: `scripts/gameta/translations/plants.txt` en `flowers.txt` (daarin ook de
kleurnamen van de bloemvarianten). Het script maakt ook `src/data/flower-breeding.ts`
(kweekbomen van gameta.gg/petit-planet/flowers/breeding/) voor het scherm `/kweken`, en zet
bij elke gekweekte kleur een detailregel "Kweken: A + B".

**Gewassen** (sinds 2026-12-15): elk gewas is een uitklapbare groep (`key` = gameta-slug) met
de 9 oogstvarianten als items: Verschrompeld, Gewoon, Vreemd, Mollig, Dreamcrown en 4 Radiant
Crowns. Id's: gewone variant = slug (bv. `tomato`, zo bleef oude voortgang behouden), de rest
`<slug>-stunted|-strange|-plump|-dreamcrown|-<kroon>-crown`. `price` = verkoopprijs, `market`
= marktprijs `[laag, hoog]` (ontbreekt bij Islet-gewassen zonder markt). Kronen krijgen
kleurstipjes en een tip welke planten eromheen de kans vergroten. Vertalingen van kwaliteiten
en kroonnamen: `translations/crop-variants.txt`.
Let op: gameta's bomenpagina heeft sinds 2026-12-15 geen categorieën/prijzen meer; het script
neemt bomen, struiken en wilde ingrediënten daarom ongewijzigd over uit het huidige `crops.ts`.

## Meubels verversen

```bash
python3 scripts/gameta/import_furniture.py
```

Genereert `src/data/collections/furniture.ts` (1.055 meubels, alleen naam + afvinkbaar) uit
gameta.gg/petit-planet/furniture/ — per meubelsoort de pagina, in en/de/es/fr/pt (officiële
namen uit de game). Nederlands zit niet in de game: NL-namen zijn eigen vertalingen in
`scripts/gameta/translations/furniture-nl.txt` (`Engels|Nederlands`; setnamen tussen haakjes, bv.
"Bloemenbed (Nieuw Begin)"). Het script meldt nieuwe meubels zonder vertaling. Nieuwe hoofdgroep
of soort op gameta? Voeg de NL-naam + emoji toe aan `SECTION_NL` / `KIND_NL` in het script.

## Vignettes verversen

```bash
python3 scripts/gameta/import_vignettes.py
```

Genereert `src/data/collections/vignettes.ts` (42 vignettes) uit gameta.gg/petit-planet/vignettes/:
groep = aantal sterren; details = grootte, wat je neerzet, beloning (👣 voetstappen), welk dier het
ontgrendelt (🐾, naam uit onze eigen collecties); notitie = voorwaarden. en/de/es/fr/pt = officiële
teksten; nl: alles vertaald — vignettenamen in `translations/vignettes-nl.txt`, meubelnamen uit
`furniture-nl.txt`, algemene onderdelen en voorwaarden via `TAG_NL` / `REQ_NL` in het script
(ontbrekende worden gemeld).

## Recepten verversen

```bash
python3 scripts/gameta/import_recipes.py
```

Genereert `src/data/collections/recipes.ts` (niet met de hand bewerken) uit
gameta.gg/petit-planet/recipes/ plus alle detailpagina's (±166 downloads). Optioneel een
cachemap als argument, zodat al gedownloade pagina's niet opnieuw worden opgehaald.
- Sub-tabs = kookgerei: Kookpot / Oven / Blender / Bijzonder (wonderfeesten en Mysterieuze
  thee hebben geen vast kookgerei). Groepen = soort recept.
- Details: ingrediënten (×aantal), kookgerei, soort, kookniveau, smaak, kracht, kooktijd en
  effect (kans + duur of aantal keer); de uitleg van het effect staat als notitie.
- Het veld `search` bevat de ingrediënten en effecten in alle talen, zodat zoeken op
  bv. "melk" of "vlees" alle recepten daarmee vindt.
- Vertalingen: `translations/recipes.txt` (receptnamen), `translations/recipe-terms.txt`
  (ingrediëntcategorieën, soorten, smaken, effecten, kookgerei) en `plants.txt` (gewassen).
  "Premium X" / "Prime X" wordt in de andere talen "X (premium)" / "X (prime)".
- Item-id = slug van gameta.gg (uniek; "Grain Porridge" bestaat twee keer).
