#!/usr/bin/env python3
"""Provisional app icon and splash for Layjou Galaxy (M-02, M-03), cut from the pack's title card
(public/assets/buzz/prairie/ui/title.png: the cloud rocket and Layjou, no text). Needs Pillow.
Run from layjou-buzz/. Replace with final art by dropping the files listed in assets_ai/README.md."""
from pathlib import Path
from PIL import Image

SKY = (180, 222, 239)
GRASS = (149, 219, 175)
GROUND_Y = 520  # the horizon line of the title card
src = Image.open('public/assets/buzz/prairie/ui/title.png').convert('RGB')
# The card carries the old title on the left: sky over it (the name on the device is the app label).
src.paste(SKY, (0, 0, 690, 335))
res = Path('android/app/src/main/res')


def scene(w: int, h: int, box: tuple[int, int, int, int], scale: float, horizon: float) -> Image.Image:
    """The cut `box` of the title card on a sky/grass background whose horizon meets the card's."""
    out = Image.new('RGB', (w, h), SKY)
    line = round(h * horizon)
    out.paste(GRASS, (0, line, w, h))
    cut = src.crop(box)
    cut = cut.resize((round(cut.width * scale), round(cut.height * scale)), Image.LANCZOS)
    out.paste(cut, ((w - cut.width) // 2, line - round((GROUND_Y - box[1]) * scale)))
    return out


# Icon: the rocket alone, centred (it stays inside the 66 % safe zone of adaptive icons).
SHIP = (690, 190, 1215, 560)
icon = scene(1024, 1024, SHIP, 1.75, 0.74)
icon.save('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png')
for name, size in {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192}.items():
    d = res / f'mipmap-{name}'
    small = icon.resize((size, size), Image.LANCZOS)
    small.save(d / 'ic_launcher.png')
    small.save(d / 'ic_launcher_round.png')
    # Adaptive foreground: 108 dp, of which the middle 72 dp always shows.
    scene(1024, 1024, SHIP, 1.2, 0.66).resize((round(size * 2.25), round(size * 2.25)), Image.LANCZOS).save(d / 'ic_launcher_foreground.png')

# Splash: Layjou next to the rocket, in every size Capacitor created.
BOTH = (480, 190, 1220, 660)
for path in list(res.glob('drawable*/splash.png')) + list(Path('ios/App/App/Assets.xcassets/Splash.imageset').glob('*.png')):
    w, h = Image.open(path).size
    scene(w, h, BOTH, min(w, h) / 900, 0.6).save(path)
print('icons and splash written')
