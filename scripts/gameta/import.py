"""Importeert vissen, insecten en zeekust van gameta.gg en genereert
src/data/collections/{fish,insects,seashore}.ts.

Gebruik:  python3 scripts/gameta/import.py
- Downloadt de drie lijstpagina's (naar een tijdelijke map).
- Vertalingen staan in scripts/gameta/translations/<categorie>.txt
  (regel: Engels|nl|es|pt|fr|de). Nieuwe items zonder vertaling worden gemeld
  en krijgen tot die tijd overal de Engelse naam.
"""
import html as H, json, pathlib, re, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = pathlib.Path(__file__).resolve().parent
TMP = pathlib.Path(tempfile.mkdtemp())
for cat in ['fish', 'bugs', 'shore-creatures']:
    subprocess.run(['curl', '-sL', '-A', 'Mozilla/5.0', '-o', str(TMP / f'{cat}.html'), f'https://gameta.gg/petit-planet/{cat}/'], check=True)
out = {}
for cat in ['fish', 'bugs', 'shore-creatures']:
    s = open(TMP / f'{cat}.html').read()
    # section headings + tiles in document order
    tokens = re.finditer(r'<h2[^>]*>(.*?)</h2>|<a href="/petit-planet/%s/([^/"]+)/" class="ctil">(.*?)</a>' % cat, s, re.S)
    section = None; items = []
    for m in tokens:
        if m.group(1) is not None:
            section = H.unescape(re.sub(r'<[^>]+>', '', m.group(1))).strip(); continue
        slug, body = m.group(2), m.group(3)
        name = H.unescape(re.search(r'class="fname">([^<]*)', body).group(1))
        no = re.search(r'class="fno">([^<]*)', body).group(1)
        q = re.search(r'ftile (q-[a-z]+)', body).group(1)
        img = re.search(r'pp/([0-9a-f]+)\.webp', body).group(1)
        seasons = re.findall(r'<span class="(on|)">(Spr|Sum|Aut|Win)</span>', body)
        seasons = [x for c, x in seasons if c == 'on']
        tod = re.search(r'>(All Day|Daytime|Nighttime)', body)
        price = re.search(r'cur_200002\.webp">(\d+)', body)
        items.append(dict(slug=slug, no=no, name=name, section=section, q=q, img=img, seasons=seasons,
                          tod=tod.group(1) if tod else None, price=int(price.group(1)) if price else None))
    out[cat] = items
    print(cat, len(items), sorted({i['section'] for i in items}), sorted({i['tod'] for i in items if True}, key=str), sorted({i['q'] for i in items}))

d = out
SEA = {'Spr': 'spring', 'Sum': 'summer', 'Aut': 'autumn', 'Win': 'winter'}
TOD = {'All Day': 'any', 'Daytime': 'day', 'Nighttime': 'night'}
SUB = {'Fish in rivers': 'rivier', 'Fish in lowland lakes': 'laagland', 'Fish in highland lakes': 'hoogland', 'Fish in the sea': 'zee'}
LANGS = ['nl', 'es', 'pt', 'fr', 'de']
TRF = {c: f'{c}.txt' for c in ['fish', 'bugs', 'shore-creatures']}
BUGSUB = {'Bugs in the air': 'lucht', 'Bugs on trees': 'bomen', 'Bugs on flower beds': 'bloemen', 'Bugs on shrubs': 'struiken',
          'Bugs on the ground': 'grond', 'Bugs on rocks': 'rotsen', 'Bugs on crops': 'gewassen', 'Bugs on cliffs': 'kliffen'}
SUB.update(BUGSUB)
def tr_table(cat):
    t = {}
    for l in open(HERE / 'translations' / TRF[cat], encoding='utf-8'):
        if l.strip():
            r = l.rstrip('\n').split('|'); t[r[0]] = dict(zip(['en'] + LANGS, r))
    return t
def items(cat, with_sub=False):
    lines = []
    T = tr_table(cat)
    for i in d[cat]:
        seasons = ', '.join(f"'{SEA[x]}'" for x in i['seasons'])
        sub = f", sub: '{SUB[i['section']]}'" if with_sub else ''
        n = T.get(i['name'])
        if n is None:
            print('Geen vertaling voor:', cat, i['name'], file=sys.stderr)
            n = {k: i['name'] for k in ['en'] + LANGS}
        name = ', '.join(f"{k}: {json.dumps(n[k], ensure_ascii=False)}" for k in ['en'] + LANGS)
        lines.append(f"    {{ id: '{i['slug']}', name: {{ {name} }}{sub}, seasons: [{seasons}], time: '{TOD[i['tod']]}', price: {i['price']} }},")
    return '\n'.join(lines)
HEAD = """import type {{ CollectionDef }} from '@/data/types';

/**
 * {n} {what}. Engelse namen, seizoenen, dagdeel, verkoopprijs
 * (munten) en plek overgenomen van gameta.gg/petit-planet/{cat}/ (december 2026);
 * namen in de andere talen zijn eigen vertalingen. Let op: `id` nooit meer
 * wijzigen na release (voortgang hangt eraan).
 */
"""
fish = HEAD.format(n=len(d['fish']), what='vissen', cat='fish') + """export const fishCollection: CollectionDef = {
  id: 'vissen',
  icon: '🐟',
  title: { nl: 'Vissen', en: 'Fish', es: 'Peces', pt: 'Peixes', fr: 'Poissons', de: 'Fische' },
  gradient: ['#6EB7FF', '#8C7BFF'],
  subTabs: [
    { key: 'rivier', label: { nl: 'Rivier', en: 'River', es: 'Río', pt: 'Rio', fr: 'Rivière', de: 'Fluss' } },
    { key: 'laagland', label: { nl: 'Laaglandmeer', en: 'Lowland lake', es: 'Lago de llanura', pt: 'Lago de planície', fr: 'Lac de plaine', de: 'Tieflandsee' } },
    { key: 'hoogland', label: { nl: 'Hooglandmeer', en: 'Highland lake', es: 'Lago de montaña', pt: 'Lago de montanha', fr: "Lac d'altitude", de: 'Hochlandsee' } },
    { key: 'zee', label: { nl: 'Zee', en: 'Sea', es: 'Mar', pt: 'Mar', fr: 'Mer', de: 'Meer' } },
  ],
  subTabsAreLocations: true,
  statuses: ['collected'],
  stars: true,
  museum: true,
  items: [
""" + items('fish', True) + "\n  ],\n};\n"
bugs = HEAD.format(n=len(d['bugs']), what='insecten', cat='bugs') + """export const insectsCollection: CollectionDef = {
  id: 'insecten',
  icon: '🦋',
  title: { nl: 'Insecten', en: 'Insects', es: 'Insectos', pt: 'Insetos', fr: 'Insectes', de: 'Insekten' },
  gradient: ['#7ED9A6', '#5CCBAF'],
  subTabs: [
    { key: 'lucht', label: { nl: 'In de lucht', en: 'In the air', es: 'En el aire', pt: 'No ar', fr: 'Dans les airs', de: 'In der Luft' } },
    { key: 'bomen', label: { nl: 'Op bomen', en: 'On trees', es: 'En árboles', pt: 'Em árvores', fr: 'Sur les arbres', de: 'Auf Bäumen' } },
    { key: 'bloemen', label: { nl: 'Op bloemperken', en: 'On flower beds', es: 'En parterres', pt: 'Em canteiros de flores', fr: 'Sur les parterres', de: 'Auf Blumenbeeten' } },
    { key: 'struiken', label: { nl: 'Op struiken', en: 'On shrubs', es: 'En arbustos', pt: 'Em arbustos', fr: 'Sur les arbustes', de: 'Auf Sträuchern' } },
    { key: 'grond', label: { nl: 'Op de grond', en: 'On the ground', es: 'En el suelo', pt: 'No chão', fr: 'Au sol', de: 'Auf dem Boden' } },
    { key: 'rotsen', label: { nl: 'Op rotsen', en: 'On rocks', es: 'En rocas', pt: 'Em rochas', fr: 'Sur les rochers', de: 'Auf Felsen' } },
    { key: 'gewassen', label: { nl: 'Op gewassen', en: 'On crops', es: 'En cultivos', pt: 'Em plantações', fr: 'Sur les cultures', de: 'Auf Feldfrüchten' } },
    { key: 'kliffen', label: { nl: 'Op kliffen', en: 'On cliffs', es: 'En acantilados', pt: 'Em falésias', fr: 'Sur les falaises', de: 'An Klippen' } },
  ],
  subTabsAreLocations: true,
  statuses: ['collected'],
  stars: true,
  museum: true,
  items: [
""" + items('bugs', True) + "\n  ],\n};\n"
shore = HEAD.format(n=len(d['shore-creatures']), what='zeekust-dieren', cat='shore-creatures') + """export const seashoreCollection: CollectionDef = {
  id: 'zeekust',
  icon: '🐚',
  title: { nl: 'Zeekust', en: 'Seashore', es: 'Costa', pt: 'Litoral', fr: 'Bord de mer', de: 'Küste' },
  gradient: ['#8EC9FF', '#5CCBAF'],
  statuses: ['collected'],
  stars: true,
  museum: true,
  items: [
""" + items('shore-creatures') + "\n  ],\n};\n"
base = str(ROOT / 'src/data/collections') + '/'
open(base + 'fish.ts', 'w').write(fish)
open(base + 'insects.ts', 'w').write(bugs)
open(base + 'seashore.ts', 'w').write(shore)
