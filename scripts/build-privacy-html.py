"""Genereert public/privacy-policy.html uit src/data/privacy-content.json.
Draai na elke wijziging aan het privacybeleid:  python3 scripts/build-privacy-html.py
(Zo is de in-app tekst en de webpagina voor de stores altijd hetzelfde.)"""
import html, json, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
data = json.loads((root / 'src/data/privacy-content.json').read_text(encoding='utf-8'))
e = html.escape

def lang_block(lang, heading):
    out = [f'<h2 class="lang">{heading}</h2>']
    for i, s in enumerate(data['sections'][lang], 1):
        out.append(f'<h3><span class="num">{i}.</span>{e(s["title"])}</h3>')
        for p in s.get('paragraphs', []):
            out.append(f'<p>{e(p)}</p>')
        if s.get('bullets'):
            out.append('<ul>' + ''.join(f'<li>{e(b)}</li>' for b in s['bullets']) + '</ul>')
    return '\n'.join(out)

page = f'''<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Privacybeleid / Privacy policy — Petit Planet Gids</title>
<style>
  :root {{ --bg:#F4F1FB; --card:#fff; --line:#E3DEF3; --ink:#2E2A4F; --soft:#77729A; --accent:#6B58E8; --note:#FFF8EC; --noteb:#F8E2B8; }}
  @media (prefers-color-scheme: dark) {{ :root {{ --bg:#15132A; --card:#211E3D; --line:#353058; --ink:#EEEBFF; --soft:#A9A3CF; --accent:#BDB3FF; --note:#2F2A1C; --noteb:#4C4226; }} }}
  * {{ box-sizing: border-box; }}
  body {{ background: var(--bg); color: var(--ink); font-family: ui-rounded, "SF Pro Rounded", system-ui, sans-serif; line-height: 1.6; margin: 0; padding: 0 20px 80px; }}
  .wrap {{ max-width: 680px; margin: 0 auto; }}
  .banner {{ margin: 0 -20px 28px; padding: 44px 20px 28px; background: linear-gradient(135deg, #8C7BFF, #FFB38A); color: #fff; }}
  .banner .inner {{ max-width: 680px; margin: 0 auto; }}
  .banner h1 {{ margin: 4px 0 6px; font-size: 32px; }}
  h2.lang {{ margin-top: 40px; font-size: 13px; letter-spacing: .1em; text-transform: uppercase; color: var(--soft); }}
  h3 {{ color: var(--accent); margin: 28px 0 8px; }}
  .num {{ color: var(--soft); margin-right: 8px; }}
  .note {{ background: var(--note); border: 1px solid var(--noteb); border-radius: 14px; padding: 14px 16px; }}
  li {{ margin-bottom: 8px; }}
</style>
</head>
<body>
<div class="banner"><div class="inner">
  <div>Petit Planet Gids · GamerDex</div>
  <h1>Privacybeleid · Privacy policy</h1>
  <div>Laatst bijgewerkt: {e(data["updated"]["nl"])} · Last updated: {e(data["updated"]["en"])}</div>
</div></div>
<div class="wrap">
<p class="note">🪐 {e(data["intro"]["nl"])}<br><br>{e(data["intro"]["en"])}</p>
{lang_block("nl", "Nederlands")}
{lang_block("en", "English")}
</div>
</body>
</html>
'''
(root / 'public').mkdir(exist_ok=True)
(root / 'public/privacy-policy.html').write_text(page, encoding='utf-8')
print('public/privacy-policy.html bijgewerkt')
