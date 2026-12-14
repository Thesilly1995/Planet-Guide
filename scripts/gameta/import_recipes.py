"""Importeert de recepten van gameta.gg en genereert
src/data/collections/recipes.ts (collectie 'recepten').

Gebruik:  python3 scripts/gameta/import_recipes.py [cachemap]
- Downloadt de receptenlijst en alle detailpagina's (kookgerei, kookniveau,
  smaak, kracht, kooktijd, effect met kans en duur). Met een cachemap worden
  al gedownloade pagina's hergebruikt.
- Sub-tabs = kookgerei (kookpot / oven / blender / bijzonder), groepen = soort
  recept (eenvoudig, signatuur, banket, geheim, wonderfeest, mysterieus).
- Vertalingen: translations/recipes.txt (receptnamen), recipe-terms.txt
  (ingrediënten, soorten, smaken, effecten) en plants.txt (gewassen).
  Ontbrekende vertalingen worden gemeld en krijgen de Engelse tekst.
"""
import html as H, json, pathlib, re, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = pathlib.Path(__file__).resolve().parent
CACHE = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else pathlib.Path(tempfile.mkdtemp())
CACHE.mkdir(parents=True, exist_ok=True)
LANGS = ['en', 'nl', 'es', 'pt', 'fr', 'de']
BASE = 'https://gameta.gg/petit-planet'


def fetch(url, name):
    dest = CACHE / name
    if not dest.exists():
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


T = {**table('plants.txt'), **table('recipe-terms.txt'), **table('recipes.txt')}
missing = set()


def loc(en):
    n = T.get(en)
    if n is None:
        missing.add(en)
        n = {k: en for k in LANGS}
    return n


def lit(s):
    return {k: s for k in LANGS}


def js_loc(d):
    return '{ ' + ', '.join(f'{k}: {json.dumps(d[k], ensure_ascii=False)}' for k in LANGS) + ' }'


def join_loc(parts, sep):
    return {k: sep.join(p[k] for p in parts) for k in LANGS}


def fmt(templ, **kw):
    """templ: dict taal -> tekst met {naam}-velden; kw: dict taal -> waarde of gewone tekst."""
    return {k: templ[k].format(**{n: (v[k] if isinstance(v, dict) else v) for n, v in kw.items()}) for k in LANGS}


L = {
    'ings': {'en': 'Ingredients', 'nl': 'Ingrediënten', 'es': 'Ingredientes', 'pt': 'Ingredientes', 'fr': 'Ingrédients', 'de': 'Zutaten'},
    'cookware': {'en': 'Cookware', 'nl': 'Kookgerei', 'es': 'Utensilio', 'pt': 'Utensílio', 'fr': 'Ustensile', 'de': 'Kochgerät'},
    'type': {'en': 'Type', 'nl': 'Soort', 'es': 'Tipo', 'pt': 'Tipo', 'fr': 'Type', 'de': 'Art'},
    'level': {'en': 'Chef level', 'nl': 'Kookniveau', 'es': 'Nivel de chef', 'pt': 'Nível de chef', 'fr': 'Niveau de chef', 'de': 'Kochstufe'},
    'taste': {'en': 'Taste', 'nl': 'Smaak', 'es': 'Sabor', 'pt': 'Sabor', 'fr': 'Goût', 'de': 'Geschmack'},
    'strength': {'en': 'Strength', 'nl': 'Kracht', 'es': 'Fuerza', 'pt': 'Força', 'fr': 'Force', 'de': 'Kraft'},
    'time': {'en': 'Cooking time', 'nl': 'Kooktijd', 'es': 'Tiempo de cocción', 'pt': 'Tempo de preparo', 'fr': 'Temps de cuisson', 'de': 'Kochzeit'},
    'effect': {'en': 'Effect', 'nl': 'Effect', 'es': 'Efecto', 'pt': 'Efeito', 'fr': 'Effet', 'de': 'Effekt'},
}
NONE_SET = {'en': 'No set ingredients', 'nl': 'Geen vaste ingrediënten', 'es': 'Sin ingredientes fijos', 'pt': 'Sem ingredientes fixos', 'fr': "Pas d'ingrédients fixes", 'de': 'Keine festen Zutaten'}
CHANCE = {'en': '{n}% chance', 'nl': '{n}% kans', 'es': '{n}% de probabilidad', 'pt': '{n}% de chance', 'fr': '{n} % de chance', 'de': '{n} % Chance'}
USES = {'en': '{n} uses', 'nl': '{n} keer', 'es': '{n} usos', 'pt': '{n} usos', 'fr': '{n} utilisations', 'de': '{n}× nutzbar'}
SECS = {'en': '{n} s', 'nl': '{n} s', 'es': '{n} s', 'pt': '{n} s', 'fr': '{n} s', 'de': '{n} s'}
TIER = {'Premium': {'en': 'Premium {x}', 'nl': '{x} (premium)', 'es': '{x} (premium)', 'pt': '{x} (premium)', 'fr': '{x} (premium)', 'de': '{x} (Premium)'},
        'Prime': {'en': 'Prime {x}', 'nl': '{x} (prime)', 'es': '{x} (prime)', 'pt': '{x} (prime)', 'fr': '{x} (prime)', 'de': '{x} (Prime)'}}
OR = {'en': ' or ', 'nl': ' of ', 'es': ' o ', 'pt': ' ou ', 'fr': ' ou ', 'de': ' oder '}
MIRACLE = {
    'en': 'Miracle Feast: any {t} you cook can turn into this dish by chance, from chef level 4.',
    'nl': 'Wonderfeest: elk gerecht van de soort ‘{t}’ dat je kookt kan toevallig dit gerecht worden, vanaf kookniveau 4.',
    'es': 'Festín milagroso: cualquier plato del tipo «{t}» que cocines puede convertirse por casualidad en este, desde el nivel de chef 4.',
    'pt': 'Banquete milagroso: qualquer prato do tipo “{t}” que você cozinhar pode virar este prato por acaso, a partir do nível de chef 4.',
    'fr': 'Festin miracle : tout plat de type « {t} » que vous cuisinez peut se transformer par hasard en ce plat, dès le niveau de chef 4.',
    'de': 'Wunderfest: Jedes Gericht der Art „{t}“, das du kochst, kann sich zufällig in dieses verwandeln, ab Kochstufe 4.',
}
# Uitleg per effectfamilie (vrij vertaald van gameta.gg).
FX_DESC = {
    'Power Spread': {
        'en': 'Gain extra Strength. Watering or fertilizing once covers up to 12 nearby plots.',
        'nl': 'Je krijgt extra kracht. Eén keer water geven of bemesten raakt tot 12 velden in de buurt.',
        'es': 'Ganas fuerza extra. Regar o abonar una vez cubre hasta 12 parcelas cercanas.',
        'pt': 'Ganhe força extra. Regar ou adubar uma vez cobre até 12 canteiros próximos.',
        'fr': 'Vous gagnez de la force. Un seul arrosage ou engrais couvre jusqu’à 12 parcelles proches.',
        'de': 'Du erhältst mehr Kraft. Einmal gießen oder düngen wirkt auf bis zu 12 Felder in der Nähe.'},
    'Quick Tilling': {
        'en': 'Till soil and transplant plants faster.',
        'nl': 'Sneller de grond omspitten en planten verplanten.',
        'es': 'Labra la tierra y trasplanta plantas más rápido.',
        'pt': 'Are a terra e transplante plantas mais rápido.',
        'fr': 'Labourez et repiquez les plantes plus vite.',
        'de': 'Schneller den Boden umgraben und Pflanzen umsetzen.'},
    'Mighty Strike': {
        'en': 'Gain extra Strength. One strike while chopping wood or mining makes the tree or ore deposit drop all its resources at once.',
        'nl': 'Je krijgt extra kracht. Eén slag bij houthakken of mijnen laat de boom of ertsader in één keer alles laten vallen.',
        'es': 'Ganas fuerza extra. Un solo golpe al talar o minar hace que el árbol o el yacimiento suelte todos sus recursos a la vez.',
        'pt': 'Ganhe força extra. Um só golpe ao cortar madeira ou minerar faz a árvore ou o minério soltar todos os recursos de uma vez.',
        'fr': 'Vous gagnez de la force. Un seul coup en coupant du bois ou en minant fait tomber toutes les ressources de l’arbre ou du gisement.',
        'de': 'Du erhältst mehr Kraft. Ein Schlag beim Holzhacken oder Abbauen lässt Baum oder Erzader alle Rohstoffe auf einmal fallen.'},
    "Angler's Strength": {
        'en': 'Better fishing: tough freshwater fish bite more easily and tough saltwater fish are easier to reel in.',
        'nl': 'Beter vissen: lastige zoetwatervissen bijten sneller en lastige zoutwatervissen haal je makkelijker binnen.',
        'es': 'Mejor pesca: los peces de agua dulce difíciles pican antes y los de agua salada se recogen más fácil.',
        'pt': 'Pesca melhor: peixes difíceis de água doce mordem mais fácil e os de água salgada são mais fáceis de puxar.',
        'fr': 'Meilleure pêche : les poissons d’eau douce coriaces mordent plus vite et ceux d’eau de mer se remontent plus facilement.',
        'de': 'Besser angeln: Schwierige Süßwasserfische beißen leichter an, schwierige Salzwasserfische lassen sich leichter einholen.'},
    'Lightfoot': {
        'en': 'Sneak up on creatures more easily without startling them (beachcombing, bug catching).',
        'nl': 'Makkelijker naar dieren sluipen zonder ze te laten schrikken (strandjutten, insecten vangen).',
        'es': 'Acércate a las criaturas sin asustarlas (playa, captura de insectos).',
        'pt': 'Aproxime-se das criaturas sem assustá-las (praia, captura de insetos).',
        'fr': 'Approchez les créatures sans les effrayer (plage, chasse aux insectes).',
        'de': 'Leichter an Tiere heranschleichen, ohne sie zu erschrecken (Strand, Insekten fangen).'},
    'Spreading Joy': {
        'en': 'Share food with others: you gain {n} Strength after gifting it.',
        'nl': 'Deel eten met anderen: je krijgt {n} kracht nadat je het weggeeft.',
        'es': 'Comparte comida con otros: ganas {n} de fuerza al regalarla.',
        'pt': 'Compartilhe comida: você ganha {n} de força ao presenteá-la.',
        'fr': 'Partagez de la nourriture : vous gagnez {n} de force après l’avoir offerte.',
        'de': 'Teile Essen mit anderen: Nach dem Verschenken erhältst du {n} Kraft.'},
    'Mysterious Flavor': {
        'en': 'A mysterious taste… it may leave you feeling queasy. A visit to the toilet may help.',
        'nl': 'Een mysterieuze smaak… je kunt er misselijk van worden. Een bezoekje aan de wc helpt misschien.',
        'es': 'Un sabor misterioso… puede revolverte el estómago. Quizá ayude ir al baño.',
        'pt': 'Um sabor misterioso… pode deixar você enjoado. Talvez uma ida ao banheiro ajude.',
        'fr': 'Une saveur mystérieuse… elle peut donner la nausée. Un passage aux toilettes aidera peut-être.',
        'de': 'Ein mysteriöser Geschmack … dir kann übel werden. Vielleicht hilft ein Gang zur Toilette.'},
}
SUBS = [
    ('kookpot', 'Cooking Pot', None),
    ('oven', 'Oven', None),
    ('blender', 'Blender', None),
    ('bijzonder', None, {'en': 'Special', 'nl': 'Bijzonder', 'es': 'Especiales', 'pt': 'Especiais', 'fr': 'Spéciaux', 'de': 'Besondere'}),
]
KINDS = ['Simple Dishes', 'Signature Dishes', 'Banquet Dishes', 'Secret Recipes', 'Miracle Feasts', 'Mysterious Dishes']
KIND_KEY = {'Simple Dishes': 'eenvoudig', 'Signature Dishes': 'signatuur', 'Banquet Dishes': 'banket', 'Secret Recipes': 'geheim',
            'Miracle Feasts': 'wonderfeest', 'Mysterious Dishes': 'mysterieus'}
EMOJI = {'Dessert': '🍰', 'Drink': '🧃', 'Grilled Dish': '🍢', 'Soup': '🍲', 'Stew': '🥘', 'Simple Dish': '🍚', 'Banquet Dish': '🍱',
         'Stir-Fry': '🥡', 'Signature Dish': '🍛', 'Fried Food': '🍤', 'Mysterious Dish': '❓', 'Secret Recipe': '📜', 'Miracle Feast': '✨'}
MIRACLE_TYPES = {'dessert': 'Dessert', 'drink': 'Drink', 'grilled dish': 'Grilled Dish', 'rice dish': 'Rice Dish', 'soup': 'Soup',
                 'stew': 'Stew', 'stir-fry': 'Stir-Fry', 'fried food': 'Fried Food'}


def ingredient(en):
    if ' or ' in en:
        return {k: OR[k].join(ingredient(p)[k] for p in en.split(' or ')) for k in LANGS}
    m = re.match(r'(Premium|Prime) (.+)', en)
    if m:
        return fmt(TIER[m.group(1)], x=loc(m.group(2)))
    return loc(en)


# --- Lijst --------------------------------------------------------------------
page = fetch(f'{BASE}/recipes/', 'recipes.html')
tiles, sec = [], None
for m in re.finditer(r'<h2[^>]*>(.*?)</h2>|<a href="/petit-planet/recipes/([^/"]+)/" class="rc">(.*?)</a>', page, re.S):
    if m.group(1) is not None:
        sec = words(m.group(1))
        continue
    slug, b = m.group(2), m.group(3)
    ings = []
    for im in re.finditer(r'<span class="rc-ing">(.*?)<span class="ell">(.*?)</span></span>', b, re.S):
        x = re.search(r'class="x">x(\d+)', im.group(1))
        ings.append((words(im.group(2)), int(x.group(1)) if x else 1))
    tiles.append(dict(slug=slug, sec=sec, ings=ings,
                      name=words(re.search(r'class="rc-name[^"]*">(.*?)</span>', b, re.S).group(1)),
                      type=words(re.search(r'class="ty[^"]*">(.*?)</span>', b, re.S).group(1))))
assert len(tiles) > 150, f'te weinig recepten gevonden ({len(tiles)}) — is de site veranderd?'

# --- Items --------------------------------------------------------------------
items = []
for r in tiles:
    s = fetch(f"{BASE}/recipes/{r['slug']}/", f"{r['slug']}.html")
    s = re.sub(r'(?s)<script.*?</script>|<style.*?</style>', '', s)
    lines = [x.strip() for x in H.unescape(re.sub(r'<[^>]+>', '\n', s)).split('\n') if x.strip()]
    after = lambda k: lines[lines.index(k) + 1] if k in lines else None
    cookware, kind = after('Cookware'), r['sec']
    sub = next((k for k, en, _ in SUBS if en == cookware), 'bijzonder')
    if kind not in KIND_KEY:
        sys.exit(f'Onbekende receptsoort: {kind}')

    d, search, note = [], [], None
    if r['ings']:
        parts = []
        for name, q in r['ings']:
            n = ingredient(name)
            search.append(n)
            parts.append({k: v + (f' ×{q}' if q > 1 else '') for k, v in n.items()})
        d.append((L['ings'], js_loc(join_loc(parts, ' · '))))
    elif kind == 'Mysterious Dishes':
        d.append((L['ings'], js_loc(NONE_SET)))
    if cookware:
        d.append((L['cookware'], js_loc(loc(cookware))))
    d.append((L['type'], js_loc(loc(r['type']))))
    if after('Chef level'):
        d.append((L['level'], f"'{after('Chef level')}'"))
    if after('Taste'):
        d.append((L['taste'], js_loc(join_loc([loc(x.strip()) for x in after('Taste').split(',')], ', '))))
    if after('Strength'):
        d.append((L['strength'], json.dumps(after('Strength'))))
    if after('Cooking time'):
        d.append((L['time'], js_loc(fmt(SECS, n=re.search(r'\d+', after('Cooking time')).group(0)))))

    if 'What it does' in lines:
        i = lines.index('What it does')
        fx = lines[i + 1]
        m = re.match(r"(.+?)(?: (I{1,3}))?$", fx)
        fam, lvl = m.group(1), m.group(2)
        bits = [{k: v + (f' {lvl}' if lvl else '') for k, v in loc(fam).items()}]
        info = lines[i + 2:i + 5]
        ch = next((re.search(r'(\d+)%', x).group(1) for x in info if x.startswith('·')), None)
        if ch:
            bits.append(fmt(CHANCE, n=ch))
        for x in info:
            if (u := re.match(r'Effective for (\d+) uses', x)):
                bits.append(fmt(USES, n=u.group(1)))
            elif (t := re.match(r'Duration: (\d+)', x)):
                bits.append(fmt(SECS, n=t.group(1)))
        d.append((L['effect'], js_loc(join_loc(bits, ' · '))))
        search.append(loc(fam))
        gift = next((re.search(r'Gain (\d+) Strength after gifting', x) for x in info if 'after gifting' in x), None)
        note = fmt(FX_DESC[fam], n=gift.group(1) if gift else '')
    else:
        d.append((L['effect'], js_loc(loc('No effect'))))

    if kind == 'Miracle Feasts':
        desc = next(x for x in lines if 'you cook can turn into it' in x)
        t = MIRACLE_TYPES[re.search(r'Any (.+?) you cook', desc).group(1)]
        note = fmt(MIRACLE, t=loc(t))

    parts = [f"id: '{r['slug']}'", f"name: {js_loc(loc(r['name']))}", f"sub: '{sub}'", f"group: '{KIND_KEY[kind]}'",
             f"emoji: '{EMOJI.get(r['type'], '🍽️')}'"]
    parts.append('details: [' + ', '.join(f'{{ label: {js_loc(l)}, value: {v} }}' for l, v in d) + ']')
    if note:
        parts.append(f'note: {js_loc(note)}')
    if search:
        words_ = sorted({w.lower() for n in search for w in n.values()})
        parts.append(f"search: {json.dumps(' | '.join(words_), ensure_ascii=False)}")
    items.append('    { ' + ', '.join(parts) + ' },')

if missing:
    print('Ontbrekende vertalingen (Engels gebruikt):', sorted(missing))

sub_lines = '\n'.join(f"    {{ key: '{k}', label: {js_loc(lab or loc(en))} }}," for k, en, lab in SUBS)
group_lines = '\n'.join(f"    {{ key: '{KIND_KEY[k]}', label: {js_loc(loc(k))} }}," for k in KINDS)
out = f"""import type {{ CollectionDef }} from '@/data/types';

/**
 * Gegenereerd door scripts/gameta/import_recipes.py — niet met de hand bewerken.
 * {len(items)} recepten. Engelse namen, ingrediënten, kookgerei, kookniveau, smaak, kracht,
 * kooktijd en effecten overgenomen van gameta.gg/petit-planet/recipes/ (december 2026);
 * namen in de andere talen zijn eigen vertalingen.
 * Sub-tabs = kookgerei; groepen = soort recept.
 * Let op: `id` nooit meer wijzigen na release (voortgang hangt eraan).
 */
export const recipesCollection: CollectionDef = {{
  id: 'recepten',
  icon: '🍳',
  title: {{ nl: 'Recepten', en: 'Recipes', es: 'Recetas', pt: 'Receitas', fr: 'Recettes', de: 'Rezepte' }},
  gradient: ['#FFB38A', '#FFD36E'],
  statuses: ['cooked'],
  subTabs: [
{sub_lines}
  ],
  groups: [
{group_lines}
  ],
  items: [
{chr(10).join(items)}
  ],
}};
"""
(ROOT / 'src/data/collections/recipes.ts').write_text(out, encoding='utf-8')
print(f'recipes.ts: {len(items)} recepten')
