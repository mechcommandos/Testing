#!/usr/bin/env python3
"""Regenerate the Galaxy launcher icons and static native launch screens with Pillow (D27).

Sources: public/icons/galaxy-pilot.png (square icon art), public/icons/galaxy-scene.jpg
(launch scene, also the web launch screen background) and assets_ai/galaxy-lockup.png (official
logo). "galaxy" is drawn in Inter ExtraBold (SIL Open Font License, scripts/fonts; used here only).
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

root = Path(__file__).resolve().parents[1]
icons = root / 'public/icons'
android = root / 'android/app/src/main/res'
ios = root / 'ios/App/App/Assets.xcassets'
pilot = Image.open(icons / 'galaxy-pilot.png').convert('RGB')
sky = Image.open(icons / 'galaxy-scene.jpg').convert('RGB')
resample = Image.Resampling.LANCZOS
# The scene keeps the ship (right) and its antenna (top) when it is cropped to another shape.
FOCUS = (0.6, 0.15)


FONT = root / 'scripts/fonts/Inter-ExtraBold.otf'
# The official logo: the "Layjou" part of the lockup (rows above "galaxy").
LOGO_ROWS = 210


def spaced(draw, xy, text, font, spacing, fill):
    """Draws text letter by letter with extra spacing (Pillow has no letter-spacing)."""
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=font, fill=fill)
        x += draw.textlength(ch, font=font) + spacing


def spaced_width(draw, text, font, spacing):
    return sum(draw.textlength(ch, font=font) for ch in text) + spacing * (len(text) - 1)


def with_shadow(image, blur, offset, strength=0.55):
    """A soft black shadow under an RGBA image."""
    pad = blur * 3 + offset
    out = Image.new('RGBA', (image.width + 2 * pad, image.height + 2 * pad), (0, 0, 0, 0))
    shadow = Image.new('RGBA', out.size, (0, 0, 0, 0))
    mask = Image.new('L', out.size, 0)
    mask.paste(image.getchannel('A'), (pad, pad + offset))
    shadow.putalpha(mask.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: round(v * strength)))
    out.alpha_composite(shadow)
    out.alpha_composite(image, (pad, pad))
    return out


def official_logo(scale=2):
    """The official Layjou logo on a white layer that shows around it (D27)."""
    lockup = Image.open(root / 'assets_ai/galaxy-lockup.png').convert('RGBA')
    logo = lockup.crop((0, 0, lockup.width, LOGO_ROWS))
    logo = logo.crop(logo.getbbox())
    logo = logo.resize((logo.width * scale, logo.height * scale), Image.Resampling.LANCZOS)
    border = 7 * scale
    canvas = Image.new('RGBA', (logo.width + 2 * border, logo.height + 2 * border), (0, 0, 0, 0))
    canvas.paste(logo, (border, border))
    alpha = canvas.getchannel('A').point(lambda v: 255 if v > 40 else 0)
    alpha = alpha.filter(ImageFilter.MaxFilter(2 * border + 1)).filter(ImageFilter.GaussianBlur(1))
    white = Image.new('RGBA', canvas.size, (255, 255, 255, 0))
    white.putalpha(alpha)
    white.alpha_composite(canvas)
    return white


def make_lockup(scale=2):
    """The logo over "galaxy" (white, Inter ExtraBold), both with a black shadow, as on the web launch screen."""
    logo = official_logo(scale)
    small = ImageFont.truetype(str(FONT), 64 * scale)
    probe = ImageDraw.Draw(Image.new('L', (1, 1)))
    w2 = spaced_width(probe, 'galaxy', small, 6 * scale)
    width = max(logo.width, round(w2) + 20 * scale)
    gap = 10 * scale
    height = logo.height + gap + 84 * scale
    out = Image.new('RGBA', (width, height), (0, 0, 0, 0))
    out.alpha_composite(logo, ((width - logo.width) // 2, 0))
    spaced(ImageDraw.Draw(out), ((width - w2) / 2, logo.height + gap), 'galaxy', small, 6 * scale, 'white')
    out = with_shadow(out, 5 * scale, 3 * scale)
    return out.crop(out.getbbox())


brand = make_lockup()
# The web launch screen draws the same logo (its shadow comes from CSS).
official_logo().save(icons / 'layjou-logo.png', optimize=True)


def size_of(path):
    with Image.open(path) as old:
        return old.size


def adaptive_foreground(size):
    """Android shows only the middle 72/108 of an adaptive icon: the whole art goes there,
    on a blurred copy of itself so that the launcher's mask and parallax never show an edge."""
    w, h = size
    canvas = pilot.resize(size, resample).filter(ImageFilter.GaussianBlur(w / 18))
    inner = round(w * 72 / 108)
    canvas.paste(pilot.resize((inner, inner), resample), ((w - inner) // 2, (h - inner) // 2))
    return canvas


def round_icon(size):
    mask = Image.new('L', size, 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size[0] - 1, size[1] - 1), fill=255)
    out = pilot.resize(size, resample).convert('RGBA')
    out.putalpha(mask)
    return out


launchers = list(android.glob('mipmap-*/ic_launcher*.png'))
launchers += list((ios / 'AppIcon.appiconset').glob('*.png'))
launchers += [icons / name for name in ('apple-touch-icon.png', 'favicon-64.png',
              'icon-192.png', 'icon-512.png', 'icon-maskable-512.png')]
for path in launchers:
    size = size_of(path)
    if path.name == 'ic_launcher_foreground.png' or path.name == 'icon-maskable-512.png':
        image = adaptive_foreground(size)
    elif path.name == 'ic_launcher_round.png':
        image = round_icon(size)
    else:
        image = pilot.resize(size, resample)
    image.save(path, optimize=True)

for path in [*android.glob('drawable*/splash.png'), *(ios / 'Splash.imageset').glob('*.png')]:
    w, h = size_of(path)
    canvas = ImageOps.fit(sky, (w, h), method=resample, centering=FOCUS)
    if w / h >= 1.3:
        # Landscape: the logo in the empty sky on the left, clear of the ship.
        width = round(min(w * .26, h * .44))
        cx, cy = w * .19, h * .40
    else:
        # Square and portrait: the logo low in the middle, over the ground.
        width = round(min(w * .42, h * .24))
        cx, cy = w * .5, h * .89
    wordmark = brand.resize((width, round(width * brand.height / brand.width)), resample)
    canvas.paste(wordmark, (round(cx - width / 2), round(cy - wordmark.height / 2)), wordmark)
    canvas.save(path, optimize=True)
