#!/usr/bin/env python3
"""Regenerate the Galaxy launcher icons and static native launch screens with Pillow (D27).

Sources: public/icons/galaxy-pilot.png (square icon art), public/icons/galaxy-scene.jpg
(launch scene, also the web launch screen background) and assets_ai/galaxy-lockup.png (logo).
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageOps

root = Path(__file__).resolve().parents[1]
icons = root / 'public/icons'
android = root / 'android/app/src/main/res'
ios = root / 'ios/App/App/Assets.xcassets'
pilot = Image.open(icons / 'galaxy-pilot.png').convert('RGB')
sky = Image.open(icons / 'galaxy-scene.jpg').convert('RGB')
brand = Image.open(root / 'assets_ai/galaxy-lockup.png').convert('RGBA')
resample = Image.Resampling.LANCZOS
# The scene keeps the ship (right) and its antenna (top) when it is cropped to another shape.
FOCUS = (0.6, 0.15)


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
