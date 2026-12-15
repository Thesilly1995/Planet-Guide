"""Importeert alle vignettes van gameta.gg en genereert src/data/collections/vignettes.ts.

Gebruik:  python3 scripts/gameta/import_vignettes.py
- Downloadt de lijst en per vignette de detailpagina in en/de/es/fr/pt (officiële namen uit
  de game). Nederlands zit niet in de game; alles is in het NL vertaald (besluit Silvana
  2026-12-15): vignettenamen uit translations/vignettes-nl.txt, meubelnamen uit
  translations/furniture-nl.txt, algemene onderdelen en voorwaarden via TAG_NL / REQ_NL hieronder.
  Ontbreekt een vertaling, dan meldt het script dat.
- Per vignette: sterren (= de groep, staat ook boven de naam in het detailvenster), grootte, wat je neerzet, beloning (voetstappen), welk dier
  het lokt (naam uit onze eigen collecties) en de voorwaarden (notitie).
"""
import html as H, json, pathlib, re, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parents[2]
TMP = pathlib.Path(tempfile.mkdtemp())
BASE = 'https://gameta.gg/petit-planet'
SRC = ['en', 'de', 'es', 'fr', 'pt']
LANGS = ['en', 'nl', 'es', 'pt', 'fr', 'de']

TAG_NL = {
    'Any Crop': 'Elk gewas', 'Any Flower': 'Elke bloem', 'Any Food': 'Elk gerecht', 'Crop Plant': 'Gewasplant',
    'Dessert': 'Dessert', 'Dreamcrown Crop': 'Dreamcrown-gewas', 'Drink': 'Drankje', 'Fence': 'Hek', 'Flower': 'Bloem',
    'Flower Plant': 'Bloemplant', 'Grilled Dish': 'Gegrild gerecht', 'Lighting': 'Verlichting', 'Plant': 'Plant',
    'Playground Decor': 'Speeltuindecoratie', 'Plushie': 'Knuffel', 'Potted Plant': 'Potplant',
    'Purple Flower Plant': 'Paarse bloemplant', 'Red Flower Plant': 'Rode bloemplant', 'White Flower Plant': 'Witte bloemplant',
    'Seat': 'Zitplaats', 'Shelf': 'Plank', 'Shrub': 'Struik', 'Stew': 'Stoofpot', 'Table': 'Tafel', 'Tree': 'Boom',
    'Tree Fruit': 'Boomfruit', 'Vegetable Plant': 'Groenteplant', 'Bathtub': 'Bad', 'Birthday Cake': 'Verjaardagstaart',
    'Computer': 'Computer',
}
REQ_NL = {
    'All fences are adjacent to each other': 'Alle hekken grenzen aan elkaar',
    'All floor tiles are adjacent to each other': 'Alle vloertegels grenzen aan elkaar',
    'All plants are adjacent to each other': 'Alle planten grenzen aan elkaar',
    'Flowers are near water': 'Bloemen staan bij het water',
    'Shrubs are near water': 'Struiken staan bij het water',
    'Table next to seat': 'Tafel naast een zitplaats',
    'The setup must be aligned with the water': 'De opstelling moet langs het water staan',
    'The setup must be on the beach': 'De opstelling moet op het strand staan',
}
L = {
    'size': {'en': 'Size', 'nl': 'Grootte', 'es': 'Tamaño', 'pt': 'Tamanho', 'fr': 'Taille', 'de': 'Größe'},
    'check': {'en': 'Place', 'nl': 'Neerzetten', 'es': 'Colocar', 'pt': 'Colocar', 'fr': 'À placer', 'de': 'Aufstellen'},
    'reward': {'en': 'Reward', 'nl': 'Beloning', 'es': 'Recompensa', 'pt': 'Recompensa', 'fr': 'Récompense', 'de': 'Belohnung'},
    'brings': {'en': 'Unlocks', 'nl': 'Ontgrendelt', 'es': 'Desbloquea', 'pt': 'Desbloqueia', 'fr': 'Débloque', 'de': 'Schaltet frei'},
    'rules': {'en': 'Rules', 'nl': 'Voorwaarden', 'es': 'Requisitos', 'pt': 'Requisitos', 'fr': 'Conditions', 'de': 'Anforderungen'},
}
FOOT = {'nl': 'voetstappen'}  # andere talen: gameta's eigen woord (alt-tekst van het icoon)
STAR_GROUP = {
    1: {'en': '1 star', 'nl': '1 ster', 'es': '1 estrella', 'pt': '1 estrela', 'fr': '1 étoile', 'de': '1 Stern'},
    2: {'en': '2 stars', 'nl': '2 sterren', 'es': '2 estrellas', 'pt': '2 estrelas', 'fr': '2 étoiles', 'de': '2 Sterne'},
    3: {'en': '3 stars', 'nl': '3 sterren', 'es': '3 estrellas', 'pt': '3 estrelas', 'fr': '3 étoiles', 'de': '3 Sterne'},
}
missing = set()
TR = pathlib.Path(__file__).resolve().parent / 'translations'
VIG_NL = dict(l.rstrip('\n').split('|', 1) for l in open(TR / 'vignettes-nl.txt', encoding='utf-8') if l.strip())
FURN_NL = dict(l.rstrip('\n').split('|', 1) for l in open(TR / 'furniture-nl.txt', encoding='utf-8') if l.strip())


def fetch(url, dest):
    subprocess.run(['curl', '-sL', '-A', 'Mozilla/5.0', '-o', str(dest), url], check=True)
    return dest.read_text(encoding='utf-8')


def words(x):
    return ' '.join(H.unescape(re.sub(r'<!--.*?-->|<[^>]+>', ' ', x)).split())


def pre(lang):
    return '' if lang == 'en' else lang + '/'


def js_loc(d):
    return '{ ' + ', '.join(f'{k}: {json.dumps(d[k], ensure_ascii=False)}' for k in LANGS) + ' }'


def parse(s):
    h = s[s.index('<h1'):]
    rows = re.findall(r'<div class="frow"><span class="fk">.*?</span>(.*?)</div>', h, re.S)
    brings = re.search(r'href="/petit-planet/(?:[a-z]{2}/)?[a-z-]+/([a-z0-9-]+)/"', rows[2]).group(1) if len(rows) > 2 else None
    return dict(
        name=words(re.search(r'<h1[^>]*>(.*?)</h1>', h).group(1)),
        stars=re.search(r'<span class="vstar">(.*?)</span>', h, re.S).group(1).count('<img'),
        size=words(rows[0]),
        reward=int(re.sub(r'\D', '', words(rows[1]))),
        foot=re.search(r'alt="([^"]*)" src="[^"]*ui/footprint', h).group(1),
        brings=brings,
        check=[(words(n), 'class="tg"' in n, x) for n, x in re.findall(r'<div class="vrow">(.*?)<span class="x">×(\d+)</span>', h, re.S)],
        req=[words(r) for r in re.findall(r'<div class="vreq">(.*?)</div>', h, re.S)],
    )


# Namen van dieren en planten zoals ze al in de app staan
APP = {}
for f in (ROOT / 'src/data/collections').glob('*.ts'):
    for m in re.finditer(r"id: '([a-z0-9-]+)', name: (\{[^}]*\})", f.read_text(encoding='utf-8')):
        APP.setdefault(m.group(1), dict(re.findall(r'(\w\w): "((?:[^"\\]|\\.)*)"', m.group(2))))

lst = fetch(f'{BASE}/vignettes/', TMP / 'list.html')
slugs = list(dict.fromkeys(re.findall(r'href="/petit-planet/vignettes/([a-z0-9-]+)/" class="nm"', lst)))
jobs = [(s, l) for s in slugs for l in SRC]
with ThreadPoolExecutor(8) as ex:
    pages = dict(zip(jobs, ex.map(lambda j: parse(fetch(f'{BASE}/{pre(j[1])}vignettes/{j[0]}/', TMP / f'{j[1]}-{j[0]}.html')), jobs)))


def nl_check(name, tag):
    if tag or name in TAG_NL:
        if name not in TAG_NL:
            missing.add(name)
        return TAG_NL.get(name, name)
    if name in FURN_NL:
        return FURN_NL[name]
    slug = re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')
    if slug not in APP:  # bv. Hexian Flower Tree staat bij de bomen
        missing.add(name)
    return APP.get(slug, {}).get('nl', name)


def nl_req(r):
    if r in REQ_NL:
        return REQ_NL[r]
    m = re.match(r'^(.+) is adjacent to (.+)$', r)
    if m:
        return f'{FURN_NL.get(m.group(1), m.group(1))} staat naast {FURN_NL.get(m.group(2), m.group(2))}'
    missing.add(r)
    return r


items, used_stars = [], set()
for slug in slugs:
    v = {l: pages[(slug, l)] for l in SRC}
    en = v['en']
    used_stars.add(en['stars'])
    if en['name'] not in VIG_NL:
        missing.add(en['name'])
    name = {l: v[l]['name'] for l in SRC} | {'nl': VIG_NL.get(en['name'], en['name'])}
    size = {l: v[l]['size'] for l in SRC} | {'nl': re.sub(r'^Up to', 'Tot', en['size'])}
    check = {l: '\n'.join(f'{n} ×{x}' for n, _, x in v[l]['check']) for l in SRC}
    check['nl'] = '\n'.join(f'{nl_check(n, tg)} ×{x}' for n, tg, x in en['check'])
    foot = {l: v[l]['foot'].lower() if l != 'de' else v[l]['foot'] for l in SRC} | FOOT
    d = [
        (L['size'], js_loc(size)),
        (L['check'], js_loc(check)),
        (L['reward'], js_loc({l: f"👣 {en['reward']} {foot[l]}" for l in LANGS})),
    ]
    if en['brings']:
        if en['brings'] not in APP:
            missing.add(en['brings'])
        d.append((L['brings'], js_loc(APP.get(en['brings'], {l: en['brings'] for l in LANGS}))))
    # "Size up to …" staat al bij Grootte; de overige voorwaarden worden de notitie.
    keep = [i for i, r in enumerate(en['req']) if not r.startswith('Size up to')]
    note = None
    if keep:
        note = {l: f"{L['rules'][l]}:\n" + '\n'.join(f'• {v[l]["req"][i]}' for i in keep) for l in SRC}
        note['nl'] = f"{L['rules']['nl']}:\n" + '\n'.join(f'• {nl_req(en["req"][i])}' for i in keep)
    parts = [f"id: '{slug}'", f'name: {js_loc(name)}', f"group: 'ster-{en['stars']}'"]
    if en['brings']:
        parts.append("emoji: '🐾'")
    parts.append('details: [' + ', '.join(f'{{ label: {js_loc(l)}, value: {val} }}' for l, val in d) + ']')
    if note:
        parts.append(f'note: {js_loc(note)}')
    items.append('    { ' + ', '.join(parts) + ' },')

groups = [f"    {{ key: 'ster-{n}', label: {js_loc({k: '⭐' * n + ' ' + t for k, t in STAR_GROUP[n].items()})} }}," for n in sorted(used_stars)]
out = f"""import type {{ CollectionDef }} from '@/data/types';

/**
 * Gegenereerd door scripts/gameta/import_vignettes.py — niet met de hand bewerken.
 * {len(items)} vignettes van gameta.gg/petit-planet/vignettes/ (december 2026): sterren, grootte,
 * wat je neerzet, beloning (voetstappen), welk dier het ontgrendelt en de voorwaarden.
 * en/de/es/fr/pt: officiële teksten uit de game (via gameta); nl: eigen vertaling
 * (scripts/gameta/translations/vignettes-nl.txt en furniture-nl.txt). 🐾 = lokt een nieuw dier naar je planeet.
 * Let op: `id` nooit meer wijzigen na release (voortgang hangt eraan).
 */
export const vignettesCollection: CollectionDef = {{
  id: 'vignettes',
  icon: '🖼️',
  title: {{ nl: 'Vignettes', en: 'Vignettes', es: 'Viñetas', pt: 'Vinhetas', fr: 'Vignettes', de: 'Vignetten' }},
  gradient: ['#A699FF', '#FF8FA3'],
  groups: [
{chr(10).join(groups)}
  ],
  statuses: ['placed', 'completed'],
  items: [
{chr(10).join(items)}
  ],
}};
"""
(ROOT / 'src/data/collections/vignettes.ts').write_text(out, encoding='utf-8')
print(f'vignettes.ts: {len(items)} vignettes, sterren {sorted(used_stars)}')
if missing:
    print('Geen NL-vertaling voor:', sorted(missing))
