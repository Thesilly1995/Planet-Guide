"""Importeert gewassen, bloemen en bomen van gameta.gg en genereert
src/data/collections/crops.ts (collectie 'gewassen').

Gebruik:  python3 scripts/gameta/import_plants.py
- Downloadt de lijstpagina's crops/flowers/trees en de detailpagina's van de
  gewassen (voor zaadbron) naar een tijdelijke map.
- Vertalingen: scripts/gameta/translations/plants.txt en flowers.txt
  (regel: Engels|nl|es|pt|fr|de). Ontbrekende vertalingen worden gemeld en
  krijgen tot die tijd overal de Engelse tekst.
- Bloemen: elke soort wordt een uitklapbare groep; de kleurvarianten zijn de
  items (naam = alleen de kleur, de soort staat in de groepskop).
"""
import html as H, json, pathlib, re, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = pathlib.Path(__file__).resolve().parent
TMP = pathlib.Path(tempfile.mkdtemp())
LANGS = ['en', 'nl', 'es', 'pt', 'fr', 'de']
BASE = 'https://gameta.gg/petit-planet'


def fetch(url, dest):
    subprocess.run(['curl', '-sL', '-A', 'Mozilla/5.0', '-o', str(dest), url], check=True)
    return dest.read_text(encoding='utf-8')


def words(x):
    return ' '.join(H.unescape(re.sub(r'<!--.*?-->|<[^>]+>', ' ', x)).split())


def table(name):
    t = {}
    for line in open(HERE / 'translations' / name, encoding='utf-8'):
        if line.strip():
            r = line.rstrip('\n').split('|')
            t[r[0]] = dict(zip(LANGS, r))
    return t


T = {**table('plants.txt'), **table('flowers.txt')}
missing = set()


def loc(en):
    n = T.get(en)
    if n is None:
        missing.add(en)
        n = {k: en for k in LANGS}
    return n


def js_loc(d):
    return '{ ' + ', '.join(f'{k}: {json.dumps(d[k], ensure_ascii=False)}' for k in LANGS) + ' }'


def join_loc(parts, sep=' · '):
    return {k: sep.join(p[k] for p in parts) for k in LANGS}


def tiles(cat):
    s = fetch(f'{BASE}/{cat}/', TMP / f'{cat}.html')
    toks = re.finditer(r'<h2[^>]*>(.*?)</h2>|<a href="/petit-planet/%s/([^/"]+)/" class="ctil">(.*?)</a>' % cat, s, re.S)
    sec = secslug = None
    out = []
    for m in toks:
        if m.group(1) is not None:
            sec = words(m.group(1))
            ss = re.search(r'/%s/([^/]+)/' % cat, m.group(1))
            secslug = ss.group(1) if ss else None
            continue
        slug, body = m.group(2), m.group(3)
        name = H.unescape(re.search(r'class="fname">([^<]*)', body).group(1))
        parts = [words('<x ' + p) for p in re.split(r'<span class="tod"', body)[1:]]
        parts = [re.sub(r'^style="[^"]*">\s*|^>\s*', '', p).strip() for p in parts]
        colors = re.findall(r'class="cdot" style="background: (#[0-9A-Fa-f]+)"></span>([^<]*)', body)
        out.append(dict(slug=slug, name=name, sec=sec, secslug=secslug, info=parts[0], price=parts[1], colors=colors))
    return out


L = {
    'harvests': {'en': 'Harvests', 'nl': 'Oogsten', 'es': 'Cosechas', 'pt': 'Colheitas', 'fr': 'Récoltes', 'de': 'Ernten'},
    'withers': {'en': '3, then it withers', 'nl': '3 (daarna verwelkt)', 'es': '3 (luego se marchita)', 'pt': '3 (depois murcha)', 'fr': '3 (puis fane)', 'de': '3 (danach verwelkt)'},
    'level': {'en': 'Farming level', 'nl': 'Landbouwniveau', 'es': 'Nivel de cultivo', 'pt': 'Nível de cultivo', 'fr': "Niveau d'agriculture", 'de': 'Anbaustufe'},
    'dream': {'en': 'Dreamcrown price', 'nl': 'Prijs Dreamcrown', 'es': 'Precio Dreamcrown', 'pt': 'Preço Dreamcrown', 'fr': 'Prix Dreamcrown', 'de': 'Dreamcrown-Preis'},
    'seeds': {'en': 'Seeds', 'nl': 'Zaden', 'es': 'Semillas', 'pt': 'Sementes', 'fr': 'Graines', 'de': 'Samen'},
    'yields': {'en': 'Yields', 'nl': 'Opbrengst', 'es': 'Produce', 'pt': 'Produz', 'fr': 'Produit', 'de': 'Ertrag'},
    'grows': {'en': 'Grows on', 'nl': 'Groeit op', 'es': 'Crece en', 'pt': 'Cresce em', 'fr': 'Pousse sur', 'de': 'Wächst auf'},
    'colors': {'en': 'Colors', 'nl': 'Kleuren', 'es': 'Colores', 'pt': 'Cores', 'fr': 'Couleurs', 'de': 'Farben'},
}
GROUPS = {
    'Grain crops': ('graan', 'gewassen', {'en': 'Grain', 'nl': 'Graan', 'es': 'Cereales', 'pt': 'Grãos', 'fr': 'Céréales', 'de': 'Getreide'}),
    'Vegetable crops': ('groenten', 'gewassen', {'en': 'Vegetables', 'nl': 'Groenten', 'es': 'Verduras', 'pt': 'Legumes', 'fr': 'Légumes', 'de': 'Gemüse'}),
    'Fruit crops': ('fruit', 'gewassen', {'en': 'Fruit', 'nl': 'Fruit', 'es': 'Frutas', 'pt': 'Frutas', 'fr': 'Fruits', 'de': 'Obst'}),
    'Forageables': ('wild', 'wild', {'en': 'Mushrooms & grass', 'nl': 'Paddenstoelen & gras', 'es': 'Setas y hierba', 'pt': 'Cogumelos e capim', 'fr': 'Champignons et herbe', 'de': 'Pilze & Gras'}),
    'Fruit trees': ('fruitbomen', 'bomen', {'en': 'Fruit trees', 'nl': 'Fruitbomen', 'es': 'Árboles frutales', 'pt': 'Árvores frutíferas', 'fr': 'Arbres fruitiers', 'de': 'Obstbäume'}),
    'Other trees': ('overige-bomen', 'bomen', {'en': 'Other trees', 'nl': 'Overige bomen', 'es': 'Otros árboles', 'pt': 'Outras árvores', 'fr': 'Autres arbres', 'de': 'Andere Bäume'}),
    'Bushes': ('struiken', 'bomen', {'en': 'Bushes', 'nl': 'Struiken', 'es': 'Arbustos', 'pt': 'Arbustos', 'fr': 'Buissons', 'de': 'Sträucher'}),
}
EMOJI = {
    'wheat': '🌾', 'rice': '🍚', 'corn': '🌽', 'tomato': '🍅', 'potato': '🥔', 'cabbage': '🥬', 'pepper': '🫑',
    'cucumber': '🥒', 'carrot': '🥕', 'eggplant': '🍆', 'garlic': '🧄', 'melon': '🍈', 'pineapple': '🍍',
    'strawberry': '🍓', 'blueberry': '🫐', 'passion-fruit': '🍑', 'dragon-fruit': '🐉',
    'apple-tree': '🍎', 'bamboo': '🎋', 'plum-tree': '🌳', 'mango-tree': '🥭', 'avocado-tree': '🥑', 'cactus': '🌵',
    'fir': '🌲', 'welcoming-pine': '🌲', 'hexian-flower-tree': '🌸', 'taffean-flower-tree': '🌺',
    'wildgrass': '🌾', 'shiitake-mushroom': '🍄', 'enoki-mushroom': '🍄', 'oyster-mushroom': '🍄',
    'sunflower': '🌻', 'daisy': '🌼', 'mooncycle-rose': '🌹', 'moss-rose': '🌹', 'amaryllis': '🌺', 'canna': '🌺',
    'petunia': '🌺', 'lily': '🌷',
}
GROUP_EMOJI = {'Other trees': '🌳', 'Bushes': '🌿'}

groups, items = [], []


def add_group(key, sub, label, collapsed=False):
    groups.append(f"    {{ key: '{key}', sub: '{sub}', label: {js_loc(label)}{', collapsed: true' if collapsed else ''} }},")


def item_line(id_, name, sub, group, emoji=None, price=None, details=(), colors=None):
    parts = [f"id: '{id_}'", f'name: {js_loc(name)}', f"sub: '{sub}'", f"group: '{group}'"]
    if emoji:
        parts.append(f"emoji: '{emoji}'")
    if price is not None:
        parts.append(f'price: {price}')
    if colors:
        parts.append('colors: [' + ', '.join(f"'{c}'" for c in colors) + ']')
    if details:
        parts.append('details: [' + ', '.join(f'{{ label: {js_loc(l)}, value: {v} }}' for l, v in details) + ']')
    return '    { ' + ', '.join(parts) + ' },'


# --- Gewassen ---------------------------------------------------------------
seen = set()
for c in tiles('crops'):
    gkey, sub, glabel = GROUPS[c['sec']]
    if gkey not in seen:
        seen.add(gkey); add_group(gkey, sub, glabel)
    lo, hi = [int(x) for x in re.findall(r'\d+', c['price'])]
    det = fetch(f"{BASE}/crops/{c['slug']}/", TMP / f"crop-{c['slug']}.html")
    det = re.sub(r'(?s)<script.*?</script>|<style.*?</style>', '', det)
    lines = [x.strip() for x in H.unescape(re.sub(r'<[^>]+>', '\n', det)).split('\n') if x.strip()]
    after = lambda k: lines[lines.index(k) + 1] if k in lines else None
    harvests = after('Harvests') or ''
    d = [(L['harvests'], js_loc(L['withers']) if harvests.startswith('3') else "'1'")]
    lv = re.search(r'Farming Lv (\d+)', c['info'])
    if lv:
        d.append((L['level'], f"'{lv.group(1)}'"))
    d.append((L['dream'], f"'🪙 {hi}'"))
    src = after('Where to get seeds')
    if src:
        seed = loc(src)
        if after('Seed price'):
            p = re.search(r'\d+', after('Seed price')).group(0)
            seed = {k: f'{v} (🪙 {p})' for k, v in seed.items()}
        d.append((L['seeds'], js_loc(seed)))
    items.append(item_line(c['slug'], loc(c['name']), sub, gkey, EMOJI.get(c['slug']), lo, d))

# --- Bomen, struiken en wilde ingrediënten ----------------------------------
for c in tiles('trees'):
    gkey, sub, glabel = GROUPS[c['sec']]
    if gkey not in seen:
        seen.add(gkey); add_group(gkey, sub, glabel)
    bits = [b.strip() for b in c['info'].split('·')]
    d = []
    if c['sec'] in ('Fruit trees', 'Other trees'):
        d.append((L['yields'], js_loc(loc(bits[0]))))
        bits = bits[1:]
    d.append((L['grows'], js_loc(join_loc([loc(b) for b in bits]))))
    price = int(re.search(r'\d+', c['price']).group(0))
    items.append(item_line(c['slug'], loc(c['name']), sub, gkey, EMOJI.get(c['slug'], GROUP_EMOJI.get(c['sec'])), price, d))

# --- Bloemen: soort = uitklapbare groep, kleur = item ------------------------
for c in tiles('flowers'):
    species = re.sub(r'\s*·.*$', '', c['sec'])
    gkey = c['secslug']
    if gkey not in seen:
        seen.add(gkey); add_group(gkey, 'bloemen', loc(species), collapsed=True)
    suffix = species if c['name'].endswith(' ' + species) else species.split()[-1]
    color = c['name'][: -len(suffix)].strip()
    id_ = re.sub(r'[^a-z0-9]+', '-', c['name'].lower()).strip('-')
    price = int(re.search(r'\d+', c['price']).group(0))
    hexes = [h for h, _ in c['colors']]
    d = [(L['colors'], js_loc(join_loc([loc(n.strip()) for _, n in c['colors']], ', ')))]
    items.append(item_line(id_, loc(color), 'bloemen', gkey, EMOJI.get(gkey), price, d, hexes))

ids = [re.search(r"id: '([^']+)'", i).group(1) for i in items]
assert len(ids) == len(set(ids)), 'dubbele id'

SUBS = """    { key: 'gewassen', label: { en: 'Crops', nl: 'Gewassen', es: 'Cultivos', pt: 'Plantações', fr: 'Cultures', de: 'Feldfrüchte' } },
    { key: 'wild', label: { en: 'Wild ingredients', nl: 'Wilde ingrediënten', es: 'Ingredientes silvestres', pt: 'Ingredientes selvagens', fr: 'Ingrédients sauvages', de: 'Wilde Zutaten' } },
    { key: 'bloemen', label: { en: 'Flowers', nl: 'Bloemen', es: 'Flores', pt: 'Flores', fr: 'Fleurs', de: 'Blumen' } },
    { key: 'bomen', label: { en: 'Trees & bushes', nl: 'Bomen & struiken', es: 'Árboles y arbustos', pt: 'Árvores e arbustos', fr: 'Arbres et buissons', de: 'Bäume & Sträucher' } },"""

out = f"""import type {{ CollectionDef }} from '@/data/types';

/**
 * Gegenereerd door scripts/gameta/import_plants.py — niet met de hand bewerken.
 * {len(items)} items. Engelse namen, verkoopprijzen (munten), oogsten, niveau, zaadbron,
 * opbrengst en groeiplek overgenomen van gameta.gg/petit-planet/{{crops,flowers,trees}}/
 * (december 2026); namen in de andere talen zijn eigen vertalingen.
 * Bloemen: elke soort is een uitklapbare groep met de kleurvarianten als items.
 * Let op: `id` nooit meer wijzigen na release (voortgang hangt eraan).
 */
export const cropsCollection: CollectionDef = {{
  id: 'gewassen',
  icon: '🌻',
  title: {{ en: 'Crops, flowers & trees', nl: 'Gewassen, bloemen & bomen', es: 'Cultivos, flores y árboles', pt: 'Plantações, flores e árvores', fr: 'Cultures, fleurs et arbres', de: 'Pflanzen, Blumen & Bäume' }},
  gradient: ['#FFD36E', '#7ED9A6'],
  subTabs: [
{SUBS}
  ],
  groups: [
{chr(10).join(groups)}
  ],
  statuses: ['collected'],
  items: [
{chr(10).join(items)}
  ],
}};
"""
(ROOT / 'src/data/collections/crops.ts').write_text(out, encoding='utf-8')
print(f'crops.ts: {len(items)} items, {len(groups)} groepen')
for m in sorted(missing):
    print('Geen vertaling voor:', m, file=sys.stderr)
