"""Google Play feature graphic (1024x500) from the beach store screenshot and the game title.
Run after `npm run store:screenshots`: python3 scripts/feature-graphic.py"""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 1024, 500
SUBTITLE = {'fr': 'Îles douces à explorer', 'en': 'Gentle islands to explore'}


def build(lang):
    # Shot without interface by the store screenshot run (play format).
    # Mirrored: the characters go to the right half, the title to the left (no text in the shot).
    shot = Image.open(os.path.join(ROOT, 'release/store/feature-source.jpg')).convert('RGB').transpose(Image.FLIP_LEFT_RIGHT)
    # Cover crop, keeping the cabin and the characters (right half of the shot).
    scale = W / shot.width
    img = shot.resize((W, round(shot.height * scale)), Image.LANCZOS)
    top = (img.height - H) // 2 - 20
    img = img.crop((0, max(0, top), W, max(0, top) + H))
    # A soft cream band on the left for the title (no UI buttons in the picture).
    band = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(band)
    for x in range(560):
        a = int(235 * max(0.0, 1 - x / 560) ** 0.8)
        d.line([(x, 0), (x, H)], fill=(255, 248, 235, a))
    img = Image.alpha_composite(img.convert('RGBA'), band)
    font_path = os.path.join(ROOT, 'node_modules/@fontsource/marcellus/files/marcellus-latin-400-normal.woff')
    title = ImageFont.truetype(font_path, 92)
    sub = ImageFont.truetype(font_path, 34)
    d = ImageDraw.Draw(img)
    d.text((56, 150), 'Layjou World', font=title, fill=(18, 60, 97), stroke_width=2, stroke_fill=(255, 248, 235))
    d.text((60, 270), SUBTITLE[lang], font=sub, fill=(196, 84, 120))
    out = os.path.join(ROOT, f'release/store/{lang}/feature-graphic-1024x500.png')
    img.convert('RGB').save(out)
    print(out, img.size)


for lang in SUBTITLE:
    build(lang)
