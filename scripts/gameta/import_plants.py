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


T = {**table('plants.txt'), **table('flowers.txt'), **table('crop-variants.txt')}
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
seen = set()


def slug(name):
    return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')


def add_group(key, sub, label, collapsed=False):
    groups.append(f"    {{ key: '{key}', sub: '{sub}', label: {js_loc(label)}{', collapsed: true' if collapsed else ''} }},")


def item_line(id_, name, sub, group, emoji=None, price=None, details=(), colors=None, market=None, note=None):
    parts = [f"id: '{id_}'", f'name: {js_loc(name)}', f"sub: '{sub}'", f"group: '{group}'"]
    if emoji:
        parts.append(f"emoji: '{emoji}'")
    if price is not None:
        parts.append(f'price: {price}')
    if market:
        parts.append(f'market: [{market[0]}, {market[1]}]')
    if colors:
        parts.append('colors: [' + ', '.join(f"'{c}'" for c in colors) + ']')
    if details:
        parts.append('details: [' + ', '.join(f'{{ label: {js_loc(l)}, value: {v} }}' for l, v in details) + ']')
    if note:
        parts.append(f'note: {js_loc(note)}')
    return '    { ' + ', '.join(parts) + ' },'


# --- Gewassen: elk gewas = uitklapbare groep, varianten (oogstkwaliteit) = items ---
# Bloemnamen ("Pink Stock") -> (kleur, soort) en kleurnaam -> hex, voor de Radiant Crown-tips.
FLOWER_PARTS, COLOR_HEX = {}, {}
for c in tiles('flowers'):
    species = re.sub(r'\s*·.*$', '', c['sec'])
    suffix = species if c['name'].endswith(' ' + species) else species.split()[-1]
    FLOWER_PARTS[c['name']] = (c['name'][: -len(suffix)].strip(), suffix if suffix != species else species)
    for hx, nm in c['colors']:
        COLOR_HEX.setdefault(nm.strip(), hx)
TIERS = {'Stunted': 'stunted', 'Plain': None, 'Strange': 'strange', 'Plump': 'plump', 'Dreamcrown': 'dreamcrown', 'Radiant Crown': 'crown'}
TIER_EMOJI = {'Dreamcrown': '💫', 'Radiant Crown': '👑'}
L['market'] = {'en': 'Market price', 'nl': 'Marktprijs', 'es': 'Precio de mercado', 'pt': 'Preço de mercado', 'fr': 'Prix du marché', 'de': 'Marktpreis'}
HINT = {
    'en': 'More likely with {n} or more of these plants in the 8 squares around it: {p}.',
    'nl': 'Grotere kans met {n} of meer van deze planten in de 8 vakjes eromheen: {p}.',
    'es': 'Más probable con {n} o más de estas plantas en las 8 casillas de alrededor: {p}.',
    'pt': 'Mais provável com {n} ou mais destas plantas nos 8 quadrados em volta: {p}.',
    'fr': 'Plus probable avec {n} de ces plantes ou plus dans les 8 cases autour : {p}.',
    'de': 'Wahrscheinlicher mit {n} oder mehr dieser Pflanzen auf den 8 Feldern drumherum: {p}.',
}


CROWN_TIP = {
    'en': '👑 Coloured dots = put plants in those colours around the crop for a better chance of that crown (long-press for details).',
    'nl': '👑 Gekleurde stipjes = zet planten in die kleuren eromheen voor meer kans op die kroon (houd ingedrukt voor details).',
    'es': '👑 Puntos de color = pon plantas de esos colores alrededor del cultivo para tener más probabilidad de esa corona (mantén pulsado para ver detalles).',
    'pt': '👑 Pontos coloridos = coloque plantas dessas cores em volta da plantação para ter mais chance dessa coroa (toque e segure para ver detalhes).',
    'fr': '👑 Points de couleur = place des plantes de ces couleurs autour de la culture pour avoir plus de chances d’obtenir cette couronne (appui long pour les détails).',
    'de': '👑 Farbige Punkte = setze Pflanzen in diesen Farben um die Feldfrucht, um die Chance auf diese Krone zu erhöhen (lange drücken für Details).',
}


def plant_loc(name):
    if name in FLOWER_PARTS:
        col, sp = FLOWER_PARTS[name]
        a, b = loc(sp), loc(col)
        return {k: f'{a[k]} ({b[k].lower()})' for k in LANGS}
    return loc(name)


def num(x):
    return int(x.replace(',', ''))


def crop_pages():
    """Lijstpagina (per gewas een kop + varianten) -> detailpagina's, gesorteerd graan/groente/fruit."""
    s = fetch(f'{BASE}/crops/', TMP / 'crops.html')
    out = []
    for m in re.finditer(r'<h2><!--\[-->([^<]+)<!--\]--></h2>.*?href="/petit-planet/crops/([a-z0-9-]+)/"', s, re.S):
        det = fetch(f'{BASE}/crops/{m.group(2)}/', TMP / f'crop-{m.group(2)}.html')
        det = re.sub(r'(?s)<script.*?</script>|<style.*?</style>', '', det)
        lines = [x.strip() for x in H.unescape(re.sub(r'<[^>]+>', '\n', det)).split('\n') if x.strip()]
        kind = re.search(r'is an? (grain|vegetable|fruit) crop', ' '.join(lines)).group(1)
        out.append((dict(slug=m.group(2), name=H.unescape(m.group(1)).strip(), sec=kind.capitalize() + ' crops'), lines))
    order = ['Grain crops', 'Vegetable crops', 'Fruit crops']
    return sorted(out, key=lambda x: order.index(x[0]['sec']))


for c, lines in crop_pages():
    gkey, sub, _ = GROUPS[c['sec']]
    name = loc(c['name'])
    emoji = EMOJI.get(c['slug'])
    add_group(c['slug'], sub, {k: f'{emoji} {name[k]}' for k in LANGS}, collapsed=True)
    after = lambda k: lines[lines.index(k) + 1] if k in lines else None
    # Algemene info over het gewas (op de gewone variant)
    harvests = after('Harvests') or ''
    info = [(L['harvests'], js_loc(L['withers']) if harvests.startswith('3') else "'1'")]
    if after('Farming level'):
        info.append((L['level'], f"'{after('Farming level')}'"))
    src = after('Where to get seeds')
    if src:
        seed = loc(src)
        if after('Seed price'):
            p = re.search(r'\d+', after('Seed price')).group(0)
            seed = {k: f'{v} (🪙 {p})' for k, v in seed.items()}
        info.append((L['seeds'], js_loc(seed)))
    # Radiant Crown-tips: welke planten eromheen de kans op die kroon vergroten
    hints = {}
    if f"How to get {c['name']} Radiant Crowns" in lines:
        i = lines.index(f"How to get {c['name']} Radiant Crowns") + 2
        while i < len(lines) and lines[i].endswith(' Crown ' + c['name']) and lines[i + 1].startswith('More likely'):
            crown, n = lines[i], re.search(r'(\d+) or more', lines[i + 1]).group(1)
            i += 2
            cols, plants = [], []
            while i < len(lines) and not lines[i].endswith(' Crown ' + c['name']):
                if lines[i] in COLOR_HEX and not plants:
                    cols.append(lines[i])
                elif lines[i] in FLOWER_PARTS or lines[i] in T:
                    plants.append(lines[i])
                else:
                    break
                i += 1
            hints[crown] = (n, cols, plants)
    # Oogsttabel: naam, kwaliteit, verkoopprijs, (marktprijs "x to y")
    i = lines.index('Market price') + 1
    while i + 2 < len(lines) and lines[i + 1] in TIERS:
        vname, tier, sell = lines[i], lines[i + 1], num(lines[i + 2])
        i += 3
        market = None
        m = re.fullmatch(r'([\d,]+) to ([\d,]+)', lines[i]) if i < len(lines) else None
        if m:
            market, i = (num(m.group(1)), num(m.group(2))), i + 1
        if tier == 'Radiant Crown':
            label = vname[: -len(c['name'])].strip()
            id_ = f"{c['slug']}-{slug(label)}"
        else:
            label = tier
            id_ = c['slug'] if TIERS[tier] is None else f"{c['slug']}-{TIERS[tier]}"
        cols, note = None, None
        if vname in hints:
            n, cl, pl = hints[vname]
            cols = [COLOR_HEX[x] for x in cl]
            pls = [plant_loc(x) for x in pl]
            note = {k: HINT[k].format(n=n, p=', '.join(x[k] for x in pls)) for k in LANGS}
        items.append(item_line(id_, loc(label), sub, c['slug'], TIER_EMOJI.get(tier, emoji), sell,
                               info if tier == 'Plain' else (), cols, market, note))

# --- Bomen, struiken en wilde ingrediënten ----------------------------------
# gameta.gg heeft de bomenpagina op 2026-12-15 omgegooid (één lijst zonder categorieën en
# prijzen). De bomen/struiken/wilde ingrediënten worden daarom ongewijzigd overgenomen uit
# het huidige crops.ts, zodat ids en indeling gelijk blijven.
_old = (ROOT / 'src/data/collections/crops.ts').read_text(encoding='utf-8').split('\n')
groups += [l for l in _old if l.startswith('    { key: ') and re.search(r"sub: '(wild|bomen)'", l)]
items += [l for l in _old if l.startswith("    { id: ") and re.search(r"sub: '(wild|bomen)'", l)]

# --- Kweekbomen (flowers/breeding) ------------------------------------------


def breeding():
    s = fetch(f'{BASE}/flowers/breeding/', TMP / 'breeding.html')
    out = {}
    for sec in re.finditer(r'<section id="([^"]+)" class="panel">(.*?)</section>', s, re.S):
        sp, body = sec.group(1), sec.group(2)
        if 'breeding</a>' not in body:
            continue
        trees = []
        for t in re.finditer(r'<div class="(?:wide )?bf-tree"[^>]*>(.*?)<!--\]--></div>(?=<div class="(?:wide )?bf-tree"|<!--\]--></div>)', body, re.S):
            tb = t.group(1)
            lines = [tuple(map(float, m)) for m in re.findall(r'<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"', tb)]
            nodes = {}
            for m in re.finditer(r'<div class="nd" style="left:([\d.]+)px;top:([\d.]+)px;"><span class="q-([a-z]+) dsc" title="([^"]+)">', tb):
                nodes[(float(m.group(1)), float(m.group(2)))] = (slug(H.unescape(m.group(4))), m.group(3))
            vert = {(x1, y2): y1 for x1, y1, x2, y2 in lines if x1 == x2}
            parents = {}
            for x1, y1, x2, y2 in lines:
                if y1 == y2 and x1 != x2:
                    parents[((x1 + x2) / 2, y1 + 16)] = ((x1, vert[(x1, y1)] - 84), (x2, vert[(x2, y1)] - 84))
            def build(k):
                n = {'id': nodes[k][0], 'q': nodes[k][1]}
                if k in parents:
                    n['parents'] = [build(parents[k][0]), build(parents[k][1])]
                return n
            used = {p for v in parents.values() for p in v}
            trees += [build(k) for k in nodes if k not in used]
        out[sp] = trees
    return out


BREED = breeding()
RECIPES = {}  # variant-id -> [(ouder-id, ouder-id)]
def collect(n):
    if 'parents' in n:
        pair = (n['parents'][0]['id'], n['parents'][1]['id'])
        if pair not in RECIPES.setdefault(n['id'], []):
            RECIPES[n['id']].append(pair)
        for p in n['parents']:
            collect(p)
for trees in BREED.values():
    for t in trees:
        collect(t)
L['breed'] = {'en': 'Breeding', 'nl': 'Kweken', 'es': 'Cruce', 'pt': 'Cruzamento', 'fr': 'Croisement', 'de': 'Kreuzung'}
COLOR_NAME = {}

# --- Bloemen: soort = uitklapbare groep, kleur = item ------------------------
flower_tiles = tiles('flowers')
for c in flower_tiles:
    species = re.sub(r'\s*·.*$', '', c['sec'])
    suffix = species if c['name'].endswith(' ' + species) else species.split()[-1]
    COLOR_NAME[slug(c['name'])] = loc(c['name'][: -len(suffix)].strip())
for c in flower_tiles:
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
    if id_ in RECIPES:
        d.append((L['breed'], js_loc({k: ' / '.join(f'{COLOR_NAME[a][k]} + {COLOR_NAME[b][k]}' for a, b in RECIPES[id_]) for k in LANGS})))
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
  shortTitle: {{ en: 'Crops', nl: 'Gewassen', es: 'Cultivos', pt: 'Plantações', fr: 'Cultures', de: 'Pflanzen' }},
  gradient: ['#FFD36E', '#7ED9A6'],
  subTabs: [
{SUBS}
  ],
  groups: [
{chr(10).join(groups)}
  ],
  tips: [
    {{ subs: ['gewassen'], text: {js_loc(CROWN_TIP)} }},
  ],
  links: [
    {{ href: '/kweken', icon: '🧬', subs: ['bloemen'], label: {{ en: 'Flower breeding', nl: 'Bloemen kweken', es: 'Cruzar flores', pt: 'Cruzar flores', fr: 'Croiser des fleurs', de: 'Blumen kreuzen' }} }},
  ],
  statuses: ['collected'],
  items: [
{chr(10).join(items)}
  ],
}};
"""
(ROOT / 'src/data/collections/crops.ts').write_text(out, encoding='utf-8')

def js_node(n):
    par = f", parents: [{js_node(n['parents'][0])}, {js_node(n['parents'][1])}]" if 'parents' in n else ''
    return f"{{ id: '{n['id']}', rarity: '{n['q']}'{par} }}"
for trees in BREED.values():
    for t in trees:
        def check(n):
            assert n['id'] in ids, n['id']
            for p in n.get('parents', []):
                check(p)
        check(t)
species_order = [g for g in dict.fromkeys(re.search(r"group: '([^']+)'", i).group(1) for i in items if "sub: 'bloemen'" in i)]
blines = []
for sp in species_order:
    trees = BREED.get(sp, [])
    blines.append(f"  {{ group: '{sp}', trees: [" + ', '.join(js_node(t) for t in trees) + '] },')
(ROOT / 'src/data/flower-breeding.ts').write_text(f"""/**
 * Gegenereerd door scripts/gameta/import_plants.py — niet met de hand bewerken.
 * Kweekbomen van bloemen (gameta.gg/petit-planet/flowers/breeding/, december 2026).
 * Elke boom: de wortel is de gekweekte kleur, `parents` zijn de twee bloemen die je naast
 * elkaar plant. `id` verwijst naar een item in de collectie 'gewassen'; `group` = bloemsoort.
 */
export type Rarity = 'grey' | 'blue' | 'purple' | 'gold';
export interface BreedNode {{
  id: string;
  rarity: Rarity;
  parents?: [BreedNode, BreedNode];
}}

export const FLOWER_BREEDING: {{ group: string; trees: BreedNode[] }}[] = [
{chr(10).join(blines)}
];
""", encoding='utf-8')
print(f'flower-breeding.ts: {sum(len(v) for v in BREED.values())} bomen, {len(RECIPES)} gekweekte kleuren')
print(f'crops.ts: {len(items)} items, {len(groups)} groepen')
for m in sorted(missing):
    print('Geen vertaling voor:', m, file=sys.stderr)
