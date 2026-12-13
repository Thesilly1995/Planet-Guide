"""Tijdelijke app-iconen (planeet met ring) tot er een echt ontwerp is.
Draai: python3 scripts/make-placeholder-icons.py"""
import pathlib
from PIL import Image, ImageDraw

out = pathlib.Path(__file__).resolve().parent.parent / 'assets/images'
BG = (244, 241, 251, 255)
PLANET = (140, 123, 255, 255)
SHADE = (107, 88, 232, 255)
RING = (255, 179, 138, 255)
DOT = (255, 211, 110, 255)

def planet(size, bg=None, mono=False, scale=1.0):
    S = size * 4  # supersampling voor zachte randen
    img = Image.new('RGBA', (S, S), bg or (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    c = S / 2
    r = S * 0.26 * scale
    col = lambda x: (255, 255, 255, 255) if mono else x
    # achterkant ring
    d.ellipse([c - r * 1.75, c - r * 0.45, c + r * 1.75, c + r * 0.45], outline=col(RING), width=int(S * 0.035 * scale))
    d.ellipse([c - r, c - r, c + r, c + r], fill=col(PLANET))
    if not mono:
        d.chord([c - r, c - r, c + r, c + r], 0, 180, fill=SHADE)
        d.ellipse([c - r * 0.55, c - r * 0.6, c - r * 0.15, c - r * 0.2], fill=(184, 172, 255, 255))
    # voorkant ring (onderste helft)
    d.arc([c - r * 1.75, c - r * 0.45, c + r * 1.75, c + r * 0.45], 0, 180, fill=col(RING), width=int(S * 0.035 * scale))
    d.ellipse([c + r * 1.2, c - r * 1.25, c + r * 1.45, c - r * 1.0], fill=col(DOT))
    return img.resize((size, size), Image.LANCZOS)

planet(1024, BG).save(out / 'icon.png')
planet(48, BG).save(out / 'favicon.png')
planet(512, scale=0.85).save(out / 'android-icon-foreground.png')
Image.new('RGBA', (512, 512), BG).save(out / 'android-icon-background.png')
planet(432, mono=True, scale=0.85).save(out / 'android-icon-monochrome.png')
planet(400).save(out / 'splash-icon.png')
print('iconen bijgewerkt')
