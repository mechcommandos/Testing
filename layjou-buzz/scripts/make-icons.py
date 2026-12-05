#!/usr/bin/env python3
"""Regenerate the Galaxy launcher icons and static native launch screens with Pillow."""
from pathlib import Path
from PIL import Image, ImageOps

root = Path(__file__).resolve().parents[1]
icons = root / 'public/icons'
android = root / 'android/app/src/main/res'
ios = root / 'ios/App/App/Assets.xcassets'
pilot = Image.open(icons / 'galaxy-pilot.png').convert('RGB')
sky = Image.open(icons / 'galaxy-scene.jpg').convert('RGB')
brand = Image.open(root / 'assets_ai/galaxy-lockup.png').convert('RGBA')
resample = Image.Resampling.LANCZOS

def size_of(path):
    with Image.open(path) as old:
        return old.size

launchers = list(android.glob('mipmap-*/ic_launcher*.png'))
launchers += list((ios / 'AppIcon.appiconset').glob('*.png'))
launchers += [icons / name for name in ('apple-touch-icon.png', 'favicon-64.png',
              'icon-192.png', 'icon-512.png', 'icon-maskable-512.png')]
for path in launchers:
    size = size_of(path)
    pilot.resize(size, resample).save(path)

for path in [*android.glob('drawable*/splash.png'), *(ios / 'Splash.imageset').glob('*.png')]:
    w, h = size_of(path)
    canvas = ImageOps.fit(sky, (w, h), method=resample)
    width = round(min(w * .29, h * .47))
    wordmark = brand.resize((width, round(width * brand.height / brand.width)), resample)
    canvas.paste(wordmark, ((w - width) // 2, round(h * .43)), wordmark)
    canvas.save(path)
