"""Importeert alle meubels van gameta.gg en genereert src/data/collections/furniture.ts.

Gebruik:  python3 scripts/gameta/import_furniture.py
- Downloadt de meubellijst en per meubelsoort de pagina, in het Engels, Duits, Spaans, Frans
  en Portugees (gameta toont daar de officiële namen uit de game).
- Nederlands zit niet in de game: de NL-namen zijn eigen vertalingen uit
  scripts/gameta/translations/furniture-nl.txt (regel: Engels|Nederlands; besluit Silvana
  2026-12-15: in elke taal alles vertaald). Setnamen staan tussen haakjes, bv.
  "Bloemenbed (Nieuw Begin)". Ontbrekende vertalingen worden gemeld (tot dan Engels).
- Alleen naam + afvinkbaar (wens Silvana, 2026-12-15). Sub-tabs = hoofdgroepen van gameta,
  uitklapbare groepen = meubelsoort. id = gameta-slug (nooit wijzigen na release).
"""
import html as H, json, pathlib, re, subprocess, tempfile
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parents[2]
TMP = pathlib.Path(tempfile.mkdtemp())
BASE = 'https://gameta.gg/petit-planet'
SRC = ['en', 'de', 'es', 'fr', 'pt']  # talen op gameta
LANGS = ['en', 'nl', 'es', 'pt', 'fr', 'de']

SECTION_NL = {
    'Basic Furniture': ('basis', 'Basismeubels'), 'Functional': ('functioneel', 'Functioneel'),
    'Interior Fixtures': ('interieur', 'Interieur'), 'Decor': ('decoratie', 'Decoratie'),
    'Greenery': ('groen', 'Groen'), 'Outdoor': ('buiten', 'Buiten'), 'Other': ('overig', 'Overig'),
}
KIND_NL = {
    'beds': ('Bedden', '🛏️'), 'seating': ('Zitmeubels', '🪑'), 'tables': ('Tafels', '🍽️'), 'cabinets': ('Kasten', '🗄️'),
    'racks-and-shelves': ('Rekken & planken', '📚'), 'storage-containers': ('Opbergkisten', '📦'),
    'lighting': ('Verlichting', '💡'), 'home-appliances': ('Huishoudapparaten', '🔌'), 'kitchen-appliances': ('Keukenapparatuur', '🍳'),
    'bathroom': ('Badkamer', '🛁'), 'entertainment': ('Vermaak', '🎮'), 'other': ('Overig', '🧰'),
    'flooring': ('Vloeren', '🟫'), 'wall': ('Muren', '🧱'), 'window': ('Ramen', '🪟'), 'room-dividers': ('Kamerschermen', '🚪'),
    'rugs': ('Vloerkleden', '🧶'), 'decorative-objects': ('Decoratieve objecten', '🏺'), 'hanging-decor': ('Hangdecoratie', '🖼️'),
    'home-goods': ('Huishoudspullen', '🧺'), 'street-decor': ('Straatdecoratie', '🏮'), 'playground-decor': ('Speeltuindecoratie', '🛝'),
    'farm-decor': ('Boerderijdecoratie', '🌾'), 'potted-plants': ('Potplanten', '🪴'), 'hanging-plants': ('Hangplanten', '🌿'),
    'landscape-plants': ('Tuinplanten', '🌳'), 'structures': ('Bouwwerken', '🏠'), 'infrastructure': ('Infrastructuur', '🚧'),
    'building-elements': ('Bouwelementen', '🏗️'), 'rock-features': ('Rotspartijen', '🪨'), 'water-features': ('Waterpartijen', '⛲'),
    'water-decor': ('Waterdecoratie', '🦆'), 'other-furniture': ('Overige meubels', '✨'),
}


NL = dict(l.rstrip('\n').split('|', 1) for l in open(pathlib.Path(__file__).resolve().parent / 'translations' / 'furniture-nl.txt', encoding='utf-8') if l.strip())
missing = []


def fetch(url, dest):
    subprocess.run(['curl', '-sL', '-A', 'Mozilla/5.0', '-o', str(dest), url], check=True)
    return dest.read_text(encoding='utf-8')


def words(x):
    return ' '.join(H.unescape(re.sub(r'<!--.*?-->|<[^>]+>', ' ', x)).split())


def pre(lang):
    return '' if lang == 'en' else lang + '/'


def js_loc(d):
    return '{ ' + ', '.join(f'{k}: {json.dumps(d[k], ensure_ascii=False)}' for k in LANGS) + ' }'


# Zijbalk van de lijstpagina: hoofdgroepen met hun soorten, per taal
side = {}
for lang in SRC:
    s = fetch(f'{BASE}/{pre(lang)}furniture/', TMP / f'list-{lang}.html')
    secs, cur = [], None
    for m in re.finditer(r'<span class="fu-gh">(.*?)</span>|<a href="/petit-planet/%sfurniture/([a-z0-9-]+)/" class="frw">(.*?)<span class="n">' % pre(lang), s, re.S):
        if m.group(1) is not None:
            cur = {'label': words(m.group(1)), 'kinds': []}
            secs.append(cur)
        elif m.group(2) != 'sets' and cur is not None:
            cur['kinds'].append((m.group(2), words(m.group(3))))
    side[lang] = secs
assert all(len(side[l]) == len(side['en']) for l in SRC), 'zijbalk verschilt per taal'

# Per soort alle meubels (de lijstpagina zelf toont er maar 100)
jobs = [(k, lang) for sec in side['en'] for k, _ in sec['kinds'] for lang in SRC]
with ThreadPoolExecutor(8) as ex:
    pages = dict(zip(jobs, ex.map(lambda j: fetch(f'{BASE}/{pre(j[1])}furniture/{j[0]}/', TMP / f'k-{j[1]}-{j[0]}.html'), jobs)))

subs, groups, items, seen = [], [], [], set()
for si, sec in enumerate(side['en']):
    skey, snl = SECTION_NL[sec['label']]
    slabel = {l: side[l][si]['label'] for l in SRC} | {'nl': snl}
    subs.append(f"    {{ key: '{skey}', label: {js_loc(slabel)} }},")
    for ki, (k, _) in enumerate(sec['kinds']):
        knl, emoji = KIND_NL[k]
        klabel = {l: side[l][si]['kinds'][ki][1] for l in SRC} | {'nl': knl}
        groups.append(f"    {{ key: '{k}', sub: '{skey}', label: {js_loc(klabel)}, collapsed: true }},")
        names = {}
        for lang in SRC:
            for m in re.finditer(r'<a href="/petit-planet/%sfurniture/([a-z0-9-]+)/" class="ctil fu-til">.*?<span class="fname">(.*?)</span>' % pre(lang), pages[(k, lang)], re.S):
                names.setdefault(m.group(1), {}).setdefault(lang, words(m.group(2)))
        for slug, n in names.items():
            if slug in seen:
                continue
            seen.add(slug)
            if n['en'] not in NL:
                missing.append(n['en'])
            n = {l: n.get(l, n['en']) for l in SRC} | {'nl': NL.get(n['en'], n['en'])}
            items.append(f"    {{ id: '{slug}', name: {js_loc(n)}, sub: '{skey}', group: '{k}', emoji: '{emoji}' }},")

out = f"""import type {{ CollectionDef }} from '@/data/types';

/**
 * Gegenereerd door scripts/gameta/import_furniture.py — niet met de hand bewerken.
 * {len(items)} meubels van gameta.gg/petit-planet/furniture/ (december 2026), alleen naam en afvinkbaar.
 * Namen in en/de/es/fr/pt zijn de officiële namen uit de game (via gameta); Nederlands zit niet
 * in de game: nl = eigen vertaling (scripts/gameta/translations/furniture-nl.txt).
 * Let op: `id` nooit meer wijzigen na release (voortgang hangt eraan).
 */
export const furnitureCollection: CollectionDef = {{
  id: 'meubels',
  icon: '🛋️',
  title: {{ en: 'Furniture', nl: 'Meubels', es: 'Muebles', pt: 'Móveis', fr: 'Meubles', de: 'Möbel' }},
  gradient: ['#FFB38A', '#FF8FA3'],
  subTabs: [
{chr(10).join(subs)}
  ],
  groups: [
{chr(10).join(groups)}
  ],
  statuses: ['owned'],
  items: [
{chr(10).join(items)}
  ],
}};
"""
(ROOT / 'src/data/collections/furniture.ts').write_text(out, encoding='utf-8')
print(f'furniture.ts: {len(items)} meubels, {len(groups)} soorten, {len(subs)} sub-tabs')
if missing:
    print(f'Geen NL-vertaling voor {len(missing)} meubels (toevoegen aan translations/furniture-nl.txt):', missing)
