"""Importeert de buren van gameta.gg en genereert src/data/neighbours.ts.

Gebruik:  python3 scripts/gameta/import_neighbours.py
- Downloadt https://gameta.gg/petit-planet/neighbors/ en de pagina van elke buur, in en/de/fr/es/pt
  (officiële game-namen voor die talen).
- Nederlands: eerst de naam die de app al gebruikt (collecties, recepten, meubels), anders
  scripts/gameta/translations/neighbours-nl.txt (regel: Engels|Nederlands). Ontbrekende vertalingen
  worden gemeld en het script stopt, zodat er nooit Engels in de nl-versie belandt.
- Buren zonder vriendschapslevels ("never move in") krijgen `bond: false` en komen onderaan.
"""
import html as H, json, pathlib, re, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parents[2]
HERE = pathlib.Path(__file__).resolve().parent
OUT = ROOT / 'src/data/neighbours.ts'
LANGS = ['en', 'de', 'fr', 'es', 'pt']
BASE = 'https://gameta.gg/petit-planet/'
TMP = pathlib.Path(tempfile.mkdtemp())
MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
REGIONS = {'Hexia': 'hexia', 'Taffeh': 'taffeh', 'Norvan': 'norvan'}


def txt(x):
    return re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', '', x))).strip()


def get(path, lang):
    url = BASE + ('' if lang == 'en' else lang + '/') + path
    f = TMP / (re.sub(r'\W', '_', lang + path) + '.html')
    if not f.exists():
        subprocess.run(['curl', '-sL', '-A', 'Mozilla/5.0', '-o', str(f), url], check=True)
    return f.read_text(encoding='utf-8')


def table_rows(h):
    t = h[h.find('<table'):]
    t = t[: t.find('</table>')]
    rows = []
    for r in re.findall(r'<tr>(.*?)</tr>', t, re.S)[1:]:
        tds = re.findall(r'<td[^>]*>(.*?)</td>', r, re.S)
        slug = re.search(r'neighbors/([^/"]+)/', tds[1]).group(1)
        rows.append(dict(slug=slug, bday=txt(tds[0]), name=txt(tds[1]), home=txt(tds[2])))
    return rows


def cards(h):
    out = {}
    for c in re.finditer(r'<a href="/petit-planet/(?:[a-z]{2}/)?neighbors/([^/"]+)/" class="cb[^"]*">(.*?)</a>', h, re.S):
        b = c.group(2)
        nick = re.search(r'class="cb-nick">(.*?)</span>', b, re.S)
        out[c.group(1)] = txt(nick.group(1)).strip('“”"') if nick else ''
    return out


def h2_sections(h):
    """[(kop, inhoud tot volgende h2)] in volgorde."""
    parts = re.split(r'<h2[^>]*>(.*?)</h2>', h, flags=re.S)
    return [(txt(parts[i]), parts[i + 1]) for i in range(1, len(parts) - 1, 2)]


def loves_likes(seg):
    loves = [
        [txt(a), txt(b) if b else '']
        for a, b in re.findall(
            r'<div class="it">.*?<span style="font-family:var\(--fh\);font-size:15px;">(.*?)</span>'
            r'(?:<span style="font-size:13px;color:#7B7462;">(.*?)</span>)?',
            seg,
            re.S,
        )
    ]
    groups = []
    for lab, g in re.findall(
        r'<span style="font-family:var\(--fh\);font-size:15px;margin-top:6px;">(.*?)</span>'
        r'<div style="display:flex;gap:6px;flex-wrap:wrap;">(.*?)</div><!--\]-->',
        seg,
        re.S,
    ):
        chips = re.findall(r'<span style="display:flex;align-items:center;gap:6px;padding:5px 13px 5px 8px;[^"]*">(.*?)(?=<span style="display:flex;align-items:center;gap:6px;padding|<!--\]-->)', g, re.S)
        groups.append([txt(lab), [txt(re.sub(r'<span style="width:24px.*?</span>', '', c, flags=re.S)) for c in chips]])
    return loves, groups


def app_nl():
    """Engels → Nederlands uit wat de app al heeft (consistente namen)."""
    m = {}
    for f in (ROOT / 'src/data/collections').glob('*.ts'):
        for en, nl in re.findall(r'\{ en: "((?:[^"\\]|\\.)*)", nl: "((?:[^"\\]|\\.)*)"', f.read_text(encoding='utf-8')):
            m.setdefault(json.loads(f'"{en}"'), json.loads(f'"{nl}"'))
    return m


def main():
    lists = {l: get('neighbors/', l) for l in LANGS}
    rows = {l: {r['slug']: r for r in table_rows(lists[l])} for l in LANGS}
    nicks = {l: cards(lists[l]) for l in LANGS}
    order = [r['slug'] for r in table_rows(lists['en'])]

    file_nl = {}
    for line in (HERE / 'translations/neighbours-nl.txt').read_text(encoding='utf-8').splitlines():
        if '|' in line and not line.startswith('#'):
            en, nl = line.split('|', 1)
            file_nl[en.strip()] = nl.strip()
    known = app_nl()
    missing = []

    def nl(en):
        if en in file_nl:
            return file_nl[en]
        if en in known:
            return known[en]
        missing.append(en)
        return en

    def loc(vals):
        """vals: {lang: tekst} → Localized met nl."""
        d = {'en': vals['en'], 'nl': nl(vals['en'])}
        for l in ['es', 'pt', 'fr', 'de']:
            d[l] = vals.get(l) or vals['en']
        return d

    out = []
    for slug in order:
        en_row = rows['en'][slug]
        month_name, day = en_row['bday'].split()
        pages = {l: get(f'neighbors/{slug}/', l) for l in LANGS}
        secs = {l: h2_sections(pages[l]) for l in LANGS}
        heads = [s[0] for s in secs['en']]
        bond = any('bond levels' in x for x in heads)
        li = next((i for i, x in enumerate(heads) if 'loves and likes' in x), None)
        loves, likes, dislikes = [], [], []
        if li is not None:
            parsed = {l: loves_likes(secs[l][li][1]) for l in LANGS}
            for i, (name, note) in enumerate(parsed['en'][0]):
                item = {'name': loc({l: parsed[l][0][i][0] for l in LANGS})}
                if note:
                    item['note'] = loc({l: parsed[l][0][i][1] for l in LANGS})
                loves.append(item)
            for gi, (label, chips) in enumerate(parsed['en'][1]):
                target = likes if label == 'Likes' else dislikes if label == 'Dislikes' else None
                if target is None:
                    sys.exit(f'Onbekende groep {label!r} bij {slug}')
                for ci in range(len(chips)):
                    target.append(loc({l: parsed[l][1][gi][1][ci] for l in LANGS}))
        home, region = None, None
        if en_row['home']:
            place, _, reg = en_row['home'].rpartition(', ')
            region = REGIONS.get(reg)
            home = loc({l: rows[l][slug]['home'].rpartition(', ')[0] or rows[l][slug]['home'] for l in LANGS})
        nick = loc({l: nicks[l].get(slug, '') for l in LANGS}) if nicks['en'].get(slug) else None
        out.append(
            dict(
                id=slug,
                name=en_row['name'],
                nick=nick,
                home=home,
                region=region,
                birthday=[MONTHS.index(month_name) + 1, int(day)],
                bond=bond,
                loves=loves,
                likes=likes,
                dislikes=dislikes,
            )
        )

    if missing:
        print('Ontbrekende nl-vertalingen (zet in translations/neighbours-nl.txt):')
        for m in dict.fromkeys(missing):
            print(f'{m}|')
        sys.exit(1)

    out.sort(key=lambda n: (not n['bond'], n['birthday']))
    js = lambda v: json.dumps(v, ensure_ascii=False)
    lines = [
        '// Gegenereerd door scripts/gameta/import_neighbours.py — niet met de hand bewerken.',
        "import type { Localized } from '@/lib/localize';",
        '',
        "export type Region = 'hexia' | 'taffeh' | 'norvan';",
        '',
        'export interface Neighbour {',
        '  id: string;',
        '  /** Eigennaam: in elke taal hetzelfde. */',
        '  name: string;',
        '  nick?: Localized;',
        '  home?: Localized;',
        '  region?: Region;',
        '  /** [maand 1-12, dag] */',
        '  birthday: [number, number];',
        '  /** false = woont nooit op je planeet, geen vriendschapslevel. */',
        '  bond: boolean;',
        '  loves: { name: Localized; note?: Localized }[];',
        '  likes: Localized[];',
        '  dislikes: Localized[];',
        '}',
        '',
        '/** Eerst de buren met vriendschap (op verjaardag), daarna wie nooit intrekt. */',
        'export const NEIGHBOURS: Neighbour[] = [',
    ]
    for n in out:
        fields = [f'id: {js(n["id"])}', f'name: {js(n["name"])}']
        for k in ['nick', 'home', 'region']:
            if n[k]:
                fields.append(f'{k}: {js(n[k])}')
        fields += [f'birthday: {js(n["birthday"])}', f'bond: {js(n["bond"])}']
        fields.append('loves: [' + ', '.join('{ ' + ', '.join(f'{k}: {js(v)}' for k, v in it.items()) + ' }' for it in n['loves']) + ']')
        fields.append(f'likes: {js(n["likes"])}')
        fields.append(f'dislikes: {js(n["dislikes"])}')
        lines.append('  { ' + ', '.join(fields) + ' },')
    lines.append('];')
    OUT.write_text('\n'.join(lines) + '\n', encoding='utf-8')
    print(f'{OUT.relative_to(ROOT)}: {len(out)} buren ({sum(n["bond"] for n in out)} met vriendschap)')


if __name__ == '__main__':
    main()
