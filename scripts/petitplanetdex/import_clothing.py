"""Importeert alle kleding van petitplanetdex.com en genereert src/data/collections/clothing.ts.

Gebruik:  python3 -I scripts/petitplanetdex/import_clothing.py [cachemap]
- Bron: https://petitplanetdex.com/guides/clothing (robots.txt: Allow /; hun voorwaarden staan
  gebruik "as permitted by law" toe). We nemen alleen feitelijke gegevens over: naam, soort,
  kwaliteit, hoe te verkrijgen en de prijs. GEEN beschrijvingen of plaatjes (auteursrecht).
  Niet van gameta.gg halen: hun voorwaarden verbieden scrapen (besluit 2026-12-22).
- De site is alleen Engels: alle andere talen zijn eigen vertalingen uit
  translations/clothing.txt (regel: Engels|nl|es|pt|fr|de; besluit 2026-12-15: alles vertaald).
- Pagina's worden in de cachemap bewaard en alleen opgehaald als ze ontbreken (0,8 s pauze,
  zodat we hun server niet belasten).
- Geen icoontjes en geen bronvermelding in de app: alleen de namen (wens Silvana, 2026-12-22).
- Accessoires hebben in de bron geen vak (hoofd/gezicht/oor/...): die verdelen we zelf op naam
  (ACC_RULES + ACC_OVERRIDE). id = slug van petitplanetdex (nooit wijzigen na release).
"""
import html, json, pathlib, re, subprocess, sys, tempfile, time

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
CACHE = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(tempfile.gettempdir()) / 'ppd-cache'
BASE = 'https://petitplanetdex.com/guides/clothing'
CATALOG = 'https://img.petitplanetdex.com/s_406e733l4h6b0e/clothing-catalog.e63d052ad0.json'
LANGS = ['en', 'nl', 'es', 'pt', 'fr', 'de']


def L(en, nl, es, pt, fr, de):
    return dict(zip(LANGS, [en, nl, es, pt, fr, de]))


# Volgorde en namen van de sub-tabs (wens Silvana, 2026-12-22)
SUBS = [
    ('outfits', '👗', L('Outfits', 'Outfits', 'Conjuntos', 'Conjuntos', 'Tenues', 'Outfits')),
    ('tops', '👕', L('Tops', 'Tops', 'Partes de arriba', 'Blusas', 'Hauts', 'Oberteile')),
    ('broeken', '👖', L('Bottoms', 'Broeken & rokken', 'Pantalones y faldas', 'Calças e saias', 'Pantalons et jupes', 'Hosen & Röcke')),
    ('schoenen', '👟', L('Shoes', 'Schoenen', 'Zapatos', 'Sapatos', 'Chaussures', 'Schuhe')),
    ('sokken', '🧦', L('Socks', 'Sokken', 'Calcetines', 'Meias', 'Chaussettes', 'Socken')),
    ('hoofd', '👒', L('Head', 'Hoofd', 'Cabeza', 'Cabeça', 'Tête', 'Kopf')),
    ('gezicht', '🕶️', L('Face', 'Gezicht', 'Cara', 'Rosto', 'Visage', 'Gesicht')),
    ('oor', '👂', L('Ears', 'Oor', 'Orejas', 'Orelhas', 'Oreilles', 'Ohren')),
    ('hand', '🧤', L('Hands', 'Hand', 'Manos', 'Mãos', 'Mains', 'Hände')),
    ('rug', '🎒', L('Back', 'Rug', 'Espalda', 'Costas', 'Dos', 'Rücken')),
    ('handhelds', '☂️', L('Handhelds', 'In de hand', 'De mano', 'De mão', 'À la main', 'In der Hand')),
    ('ogen', '👀', L('Eyes', 'Ogen', 'Ojos', 'Olhos', 'Yeux', 'Augen')),
    ('wenkbrauwen', '🤨', L('Eyebrows', 'Wenkbrauwen', 'Cejas', 'Sobrancelhas', 'Sourcils', 'Augenbrauen')),
    ('kapsels', '💇', L('Hairstyles', 'Kapsels', 'Peinados', 'Penteados', 'Coiffures', 'Frisuren')),
    # Outfit-sets: alleen de naam op de kaart, geen icoon (wens Silvana, 2026-12-22)
    ('sets', '', L('Outfit sets', 'Sets', 'Conjuntos completos', 'Conjuntos completos', 'Ensembles', 'Sets')),
]
CATEGORY_SUB = {
    'One-Pieces': 'outfits', 'Tops': 'tops', 'Bottoms': 'broeken', 'Footwear': 'schoenen', 'Socks': 'sokken',
    'Eyes': 'ogen', 'Eyebrows': 'wenkbrauwen', 'Hairstyle': 'kapsels', 'Face Makeup': 'gezicht',
}
# Accessoires: eerste regel die past wint. Ids die met 9 beginnen zijn altijd 'in de hand'.
ACC_RULES = [
    ('handhelds', r'umbrella|parasol|staff|lantern|bubble\b|cage\b|drum\b|tanghulu|\bfan\b|bouquet|suitcase|cane\b|doll\b'),
    ('oor', r'earring|headphones'),
    ('gezicht', r'glasses|monocle|mask\b|mustache|bandage|face'),
    ('rug', r'cape\b|backpack|wings\b|tailcoat|back bow|\bbag\b'),
    ('hand', r'gloves|sleeves|corsage'),
    ('hoofd', r'.'),
]
ACC_OVERRIDE = {'Star Paint': 'gezicht', 'Cape Jasmine Hairband': 'hoofd', 'Frostwaltz Wand': 'handhelds'}

QUALITY = {
    'Common': L('Common', 'Gewoon', 'Común', 'Comum', 'Commun', 'Gewöhnlich'),
    'Uncommon': L('Uncommon', 'Ongewoon', 'Poco común', 'Incomum', 'Peu commun', 'Ungewöhnlich'),
    'Rare': L('Rare', 'Zeldzaam', 'Raro', 'Raro', 'Rare', 'Selten'),
    'Stellar': L('Stellar', 'Stellair', 'Estelar', 'Estelar', 'Stellaire', 'Stellar'),
    'Miracle': L('Miracle', 'Wonder', 'Milagro', 'Milagre', 'Miracle', 'Wunder'),
}
QUALITY_EMOJI = {'Common': '⚪', 'Uncommon': '🔵', 'Rare': '🟣', 'Stellar': '🟡', 'Miracle': '🌈'}
HOW = {
    "Glenn's Goods": L("Glenn's Goods", 'Winkel van Glenn', 'Tienda de Glenn', 'Loja do Glenn', 'Boutique de Glenn', 'Glenns Laden'),
    'Loomix Mart': L('Loomix Mart', 'Loomix Mart', 'Loomix Mart', 'Loomix Mart', 'Loomix Mart', 'Loomix Mart'),
    'Limited-Time Purchase at Loomix Mart': L('Limited-Time Purchase at Loomix Mart', 'Tijdelijk te koop in Loomix Mart', 'Compra por tiempo limitado en Loomix Mart', 'Compra por tempo limitado na Loomix Mart', 'Achat à durée limitée au Loomix Mart', 'Zeitlich begrenzt im Loomix Mart'),
    'Starsea Call': L('Starsea Call', 'Sterrenzee-oproep', 'Llamada del Mar Estelar', 'Chamado do Mar Estelar', 'Appel de la Mer étoilée', 'Ruf des Sternenmeers'),
    'Curio Emporium': L('Curio Emporium', 'Curiosawinkel', 'Bazar de Curiosidades', 'Empório de Curiosidades', 'Bazar des curiosités', 'Kuriositätenladen'),
    'Redeemed at Galactic Bazaar': L('Redeemed at Galactic Bazaar', 'Ingewisseld bij de Galactische Bazaar', 'Canjeado en el Bazar Galáctico', 'Trocado no Bazar Galáctico', 'Échangé au Bazar galactique', 'Eingelöst im Galaktischen Basar'),
    'Redeemed at Giftarium': L('Redeemed at Giftarium', 'Ingewisseld bij het Giftarium', 'Canjeado en el Giftarium', 'Trocado no Giftarium', "Échangé au Giftarium", 'Eingelöst im Giftarium'),
    "Dorjelang's Special Activity": L("Dorjelang's Special Activity", 'Speciale activiteit van Dorjelang', 'Actividad especial de Dorjelang', 'Atividade especial de Dorjelang', 'Activité spéciale de Dorjelang', 'Sonderaktivität von Dorjelang'),
    'Neighbor Bond Quest Reward': L('Neighbor Bond Quest Reward', 'Beloning vriendschapsopdracht van een buur', 'Recompensa de misión de amistad con un vecino', 'Recompensa de missão de amizade com um vizinho', "Récompense de quête d'amitié avec un voisin", 'Belohnung einer Nachbarschafts-Freundschaftsquest'),
    'Neighbor Keepsakes': L('Neighbor Keepsakes', 'Aandenkens van buren', 'Recuerdos de vecinos', 'Lembranças de vizinhos', 'Souvenirs de voisins', 'Andenken von Nachbarn'),
    'Festive Tassel Gift': L('Festive Tassel Gift', 'Feestkwast-cadeau', 'Regalo de borla festiva', 'Presente de borla festiva', 'Cadeau pompon festif', 'Festquasten-Geschenk'),
    'Memo Task Reward': L('Memo Task Reward', 'Beloning memo-opdracht', 'Recompensa de tarea de notas', 'Recompensa de tarefa de memorando', 'Récompense de tâche mémo', 'Belohnung einer Notizaufgabe'),
    'Available only during Spring Revel': L('Available only during Spring Revel', 'Alleen tijdens het Lentefeest', 'Solo durante la Fiesta de Primavera', 'Só durante a Festa da Primavera', 'Uniquement pendant la Fête du printemps', 'Nur während des Frühlingsfests'),
    'Exchanging Mirabell for a Wonder Keepsake': L('Exchanging Mirabell for a Wonder Keepsake', 'Mirabell ruilen voor een Wonderaandenken', 'Intercambiar a Mirabell por un Recuerdo maravilloso', 'Trocar Mirabell por uma Lembrança maravilhosa', 'Échanger Mirabell contre un Souvenir merveilleux', 'Mirabell gegen ein Wunder-Andenken tauschen'),
    'Delivery Skill Reward': L('Delivery Skill Reward', 'Beloning bezorgvaardigheid', 'Recompensa de habilidad de reparto', 'Recompensa de habilidade de entrega', 'Récompense de compétence de livraison', 'Belohnung der Lieferfertigkeit'),
    'Birthday Event Reward': L('Birthday Event Reward', 'Beloning verjaardagsevenement', 'Recompensa del evento de cumpleaños', 'Recompensa do evento de aniversário', "Récompense de l'événement d'anniversaire", 'Belohnung des Geburtstagsevents'),
    "Oliver's Dough Boutique": L("Oliver's Dough Boutique", 'Boetiek van Oliver', 'Boutique de Oliver', 'Boutique do Oliver', "Boutique d'Oliver", 'Olivers Boutique'),
}
CURRENCY = {
    'Dough': L('coins', 'munten', 'monedas', 'moedas', 'pièces', 'Münzen'),
    'Footprint': L('Footprints', 'Voetafdrukken', 'Huellas', 'Pegadas', 'Empreintes', 'Fußabdrücke'),
    'Curio Cloth': L('Curio Cloth', 'Curiosastof', 'Tela de curiosidades', 'Tecido curioso', 'Étoffe de curiosités', 'Kuriositätenstoff'),
    'Yarn': L('Yarn', 'Garen', 'Hilo', 'Fio', 'Fil', 'Garn'),
    'Bazaar Jelly': L('Bazaar Jelly', 'Bazaargelei', 'Gelatina del bazar', 'Geleia do bazar', 'Gelée du bazar', 'Basar-Gelee'),
    'Festive Tassel': L('Festive Tassels', 'Feestkwasten', 'Borlas festivas', 'Borlas festivas', 'Pompons festifs', 'Festquasten'),
}
LBL_QUALITY = L('Quality', 'Kwaliteit', 'Calidad', 'Qualidade', 'Qualité', 'Qualität')
LBL_HOW = L('How to get', 'Hoe te verkrijgen', 'Cómo conseguirlo', 'Como obter', 'Comment l’obtenir', 'So erhältst du es')
TIP = L('Data: petitplanetdex.com (fan site). Prices may change with game updates.', 'Gegevens: petitplanetdex.com (fansite). Prijzen kunnen veranderen met game-updates.', 'Datos: petitplanetdex.com (web de fans). Los precios pueden cambiar con las actualizaciones.', 'Dados: petitplanetdex.com (site de fãs). Os preços podem mudar com as atualizações.', 'Données : petitplanetdex.com (site de fans). Les prix peuvent changer avec les mises à jour.', 'Daten: petitplanetdex.com (Fanseite). Preise können sich mit Updates ändern.')
LBL_PIECES = L('Pieces', 'Onderdelen', 'Piezas', 'Peças', 'Pièces', 'Teile')
LBL_PRICE = L('Price', 'Prijs', 'Precio', 'Preço', 'Prix', 'Preis')

NAMES = {}
for line in (HERE / 'translations' / 'clothing.txt').read_text(encoding='utf-8').splitlines():
    if line.strip():
        p = line.split('|')
        assert len(p) == 6, line
        NAMES[p[0]] = dict(zip(LANGS, p))
SET_NAMES = {}
for line in (HERE / 'translations' / 'clothing-sets.txt').read_text(encoding='utf-8').splitlines():
    if line.strip():
        p = line.split('|')
        assert len(p) == 6, line
        SET_NAMES[p[0]] = dict(zip(LANGS, p))


def slug(name):
    return re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')


def get(url, dest):
    if not dest.exists() or dest.stat().st_size == 0:
        dest.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(['curl', '-sfL', '-A', 'Mozilla/5.0 (fan-app)', '-o', str(dest), url], check=True)
        time.sleep(0.8)
    return dest.read_text(encoding='utf-8')


def lines(page):
    m = re.search(r'<main.*?</main>', page, re.S)
    t = re.sub(r'<script.*?</script>|<style.*?</style>', '', m.group(0) if m else page, flags=re.S)
    return [x.strip() for x in html.unescape(re.sub(r'<[^>]+>', '\n', t)).split('\n') if x.strip()]


STOP = {'Shop prices', 'Outfit sets', 'petitplanetdex', 'Advertisement'}


def parse(page):
    s = lines(page)
    assert s[0] == '‹ Back', s[:3]
    rec = {'name': s[1], 'category': s[2], 'quality': s[4], 'how': [], 'prices': []}
    if 'How to get it' in s:
        i = s.index('How to get it') + 1
        while i < len(s) and s[i] not in STOP:
            rec['how'].append(s[i])
            i += 1
    if 'Shop prices' in s:
        i = s.index('Shop prices') + 1
        while i + 2 < len(s) and re.fullmatch(r'[\d,]+', s[i + 1]):
            rec['prices'].append((int(s[i + 1].replace(',', '')), s[i + 2]))
            i += 3
            if i < len(s) and s[i].startswith('Quantity per purchase'):
                i += 1
    return rec


def js(v):
    if isinstance(v, dict):
        return '{ ' + ', '.join(f'{k}: {json.dumps(v[k], ensure_ascii=False)}' for k in LANGS) + ' }'
    return json.dumps(v, ensure_ascii=False)


catalog = json.loads(get(CATALOG, CACHE / 'catalog.json'))
ids = {r[1]: str(r[0]) for r in catalog['rows']}
items, problems = [], []
for name in sorted(ids, key=lambda n: (n.lower(), n)):
    rec = parse(get(f'{BASE}/items/{slug(name)}', CACHE / 'items' / f'{slug(name)}.html'))
    if name not in NAMES:
        problems.append(f'geen vertaling: {name}')
        continue
    if rec['category'] == 'Accessories':
        sub = 'handhelds' if ids[name].startswith('9') else ACC_OVERRIDE.get(name) or next(k for k, rx in ACC_RULES if re.search(rx, name.lower()))
    else:
        sub = CATEGORY_SUB[rec['category']]
    details = [{'label': LBL_QUALITY, 'value': {k: f"{QUALITY_EMOJI[rec['quality']]} {v}" for k, v in QUALITY[rec['quality']].items()}}]
    for h in rec['how']:
        if h not in HOW:
            problems.append(f'onbekende bron: {h} ({name})')
            continue
        details.append({'label': LBL_HOW, 'value': HOW[h]})
    seen = set()
    for amount, cur in rec['prices']:
        if (amount, cur) in seen:
            continue
        seen.add((amount, cur))
        if cur not in CURRENCY:
            problems.append(f'onbekende munt: {cur} ({name})')
            continue
        icon = '🪙 ' if cur == 'Dough' else ''
        details.append({'label': LBL_PRICE, 'value': {k: f'{icon}{amount:,} {v}'.replace(',', '.') for k, v in CURRENCY[cur].items()}})
    items.append((slug(name), NAMES[name], sub, details))

# Outfit-sets (uit de catalogus: naam, kwaliteit, bron en onderdelen)
id_name = {str(r[0]): r[1] for r in catalog['rows']}
sets = []
for st in catalog['sets']:
    if st['name'] not in SET_NAMES:
        problems.append(f"geen vertaling set: {st['name']}")
        continue
    details = [{'label': LBL_QUALITY, 'value': {k: f"{QUALITY_EMOJI[st['qualityName']]} {v}" for k, v in QUALITY[st['qualityName']].items()}}]
    for h in st['methods']:
        if h not in HOW:
            problems.append(f"onbekende bron: {h} (set {st['name']})")
            continue
        details.append({'label': LBL_HOW, 'value': HOW[h]})
    pieces = [NAMES[id_name[m]] for m in st['members'] if m in id_name]
    note = {k: f"{LBL_PIECES[k]} ({len(pieces)}):\n" + '\n'.join('• ' + x[k] for x in pieces) for k in LANGS}
    sets.append(('set-' + st['slug'], SET_NAMES[st['name']], 'sets', details, note))

if problems:
    sys.exit('\n'.join(problems))

emoji = {k: e for k, e, _ in SUBS}
order = {k: i for i, (k, _, _) in enumerate(SUBS)}
items.sort(key=lambda x: (order[x[2]], x[1]['nl'].lower()))
out = [
    "import type { CollectionDef } from '@/data/types';",
    '',
    '/**',
    ' * Gegenereerd door scripts/petitplanetdex/import_clothing.py — niet met de hand bewerken.',
    f' * {len(items)} kledingstukken + {len(sets)} outfit-sets van petitplanetdex.com/guides/clothing (december 2026): alleen feiten',
    ' * (naam, soort, kwaliteit, hoe te verkrijgen, prijs), geen beschrijvingen of plaatjes.',
    ' * Alle namen behalve Engels zijn eigen vertalingen (scripts/petitplanetdex/translations/clothing.txt).',
    ' * Let op: `id` nooit meer wijzigen na release (voortgang hangt eraan).',
    ' */',
    'export const clothingCollection: CollectionDef = {',
    "  id: 'kleding',",
    "  icon: '👗',",
    "  title: { en: 'Clothing', nl: 'Kleding', es: 'Ropa', pt: 'Roupas', fr: 'Vêtements', de: 'Kleidung' },",
    "  gradient: ['#FFD36E', '#FFB38A'],",
    '  subTabs: [',
    *[f"    {{ key: '{k}', label: {js(lbl)} }}," for k, _, lbl in SUBS],
    '  ],',
    "  statuses: ['owned'],",
    '  items: [',
]
for i, name, sub, details in items:
    det = ', '.join(f"{{ label: {js(d['label'])}, value: {js(d['value'])} }}" for d in details)
    out.append(f"    {{ id: '{i}', name: {js(name)}, sub: '{sub}', emoji: '', details: [{det}] }},")
for i, name, sub, details, note in sorted(sets, key=lambda x: x[1]['nl'].lower()):
    det = ', '.join(f"{{ label: {js(d['label'])}, value: {js(d['value'])} }}" for d in details)
    out.append(f"    {{ id: '{i}', name: {js(name)}, sub: '{sub}', emoji: '', details: [{det}], note: {js(note)} }},")
out += ['  ],', '};', '']
(ROOT / 'src/data/collections/clothing.ts').write_text('\n'.join(out), encoding='utf-8')
counts = {k: sum(1 for x in items if x[2] == k) for k, _, _ in SUBS}
counts['sets'] = len(sets)
print(len(items), 'kledingstukken +', len(sets), 'sets', counts)
