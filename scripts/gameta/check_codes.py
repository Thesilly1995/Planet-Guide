"""Controleert gameta.gg op nieuwe Petit Planet-codes en werkt remote-content.json bij.

Gebruik:  python3 scripts/gameta/check_codes.py [--dry-run]

Regels (besluiten Silvana 2026-12-15):
- Nieuwe codes komen bovenaan `codes`, met de einddatum van gameta (alleen de datum) of `null`.
- Bestaande codes en hun einddatums blijven staan zoals ze zijn; alleen een ontbrekende
  einddatum (`null`) wordt aangevuld als gameta er een noemt.
- Codes die van gameta verdwijnen worden NIET verwijderd (ze verlopen vanzelf via `expires`);
  ze worden alleen gemeld.
- `reward` wordt niet ingevuld (de app kent geen vertaalde beloningen voor codes).

Uitvoer: een samenvatting; laatste regel is `RESULT: CHANGED` of `RESULT: UNCHANGED`.
Stopt met foutcode 2 (zonder iets te wijzigen) als de pagina er anders uitziet dan verwacht.
"""
import datetime as dt, html as H, json, pathlib, re, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
FILE = ROOT / 'remote-content.json'
URL = 'https://gameta.gg/petit-planet/codes/'
MONTHS = {m: i for i, m in enumerate(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], 1)}


def fetch():
    req = urllib.request.Request(URL, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode('utf-8')


def clean(code):
    # onzichtbare tekens (zero-width e.d.) en spaties weghalen
    return re.sub(r'[\s​-‏⁠﻿]', '', H.unescape(code)).upper()


def parse_end(text):
    m = re.search(r'(\d{1,2}) ([A-Z][a-z]{2}) (\d{4})', text)
    if not m or m.group(2) not in MONTHS:
        return None
    return dt.date(int(m.group(3)), MONTHS[m.group(2)], int(m.group(1))).isoformat()


def main():
    dry = '--dry-run' in sys.argv
    page = fetch()
    rows = re.findall(r'<b class="ccode">([^<]+)</b>.*?<td class="c-end">(.*?)</td>', page, re.S)
    found = []
    for code, end in rows:
        c = clean(code)
        if re.fullmatch(r'[A-Z0-9]{4,32}', c) and c not in [f[0] for f in found]:
            found.append((c, parse_end(re.sub(r'<[^>]+>', '', end))))
    if len(found) < 3:
        print(f'FOUT: maar {len(found)} codes gevonden op {URL}; pagina veranderd? Niets gewijzigd.')
        sys.exit(2)

    data = json.loads(FILE.read_text(encoding='utf-8'))
    codes = data.setdefault('codes', [])
    ours = {c['code'].upper(): c for c in codes}
    new, filled = [], []
    for code, end in found:
        if code not in ours:
            new.append({'code': code, 'expires': end})
        elif ours[code].get('expires') is None and end:
            ours[code]['expires'] = end
            filled.append((code, end))
    gone = [c for c in ours if c not in {f[0] for f in found}]

    print(f'gameta: {len(found)} werkende codes; app: {len(codes)} codes')
    for c in new:
        print(f'NIEUW: {c["code"]} (einddatum: {c["expires"] or "onbekend"})')
    for code, end in filled:
        print(f'EINDDATUM AANGEVULD: {code} -> {end}')
    for code in gone:
        print(f'NIET MEER OP GAMETA (blijft staan): {code} (expires: {ours[code].get("expires")})')

    changed = bool(new or filled)
    if changed and not dry:
        data['codes'] = new + codes
        data['updatedAt'] = dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
        FILE.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print('RESULT: CHANGED' if changed else 'RESULT: UNCHANGED')


if __name__ == '__main__':
    main()
