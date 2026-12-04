"""Export the Layjou portrait at the native launcher and store sizes."""
import os
import sys
from PIL import Image, ImageDraw, ImageOps

ROOT = sys.argv[1]
full = Image.open(os.path.join(ROOT, "design", "launcher-art.jpg")).convert("RGB")
S = full.width

def rounded(im, radius):
    mask = Image.new('L', im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.size[0]-1, im.size[1]-1], radius=radius, fill=255)
    out = Image.new('RGBA', im.size, (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    return out

def circle(im):
    mask = Image.new('L', im.size, 0)
    ImageDraw.Draw(mask).ellipse([0, 0, im.size[0]-1, im.size[1]-1], fill=255)
    out = Image.new('RGBA', im.size, (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    return out


def save(img, path, size):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.resize((size, size), Image.LANCZOS).save(path)

pub = os.path.join(ROOT, 'public', 'icons')
save(rounded(full, S*0.22), os.path.join(pub, 'icon-192.png'), 192)
save(rounded(full, S*0.22), os.path.join(pub, 'icon-512.png'), 512)
save(full, os.path.join(pub, 'icon-maskable-512.png'), 512)  # full bleed: the OS crops it
save(full.convert('RGB'), os.path.join(pub, 'apple-touch-icon.png'), 180)
save(rounded(full, S*0.22), os.path.join(pub, 'favicon-64.png'), 64)
save(full.convert('RGBA'), os.path.join(ROOT, 'release', 'icone.png'), 512)

# Android launcher icons (legacy square + round) and the adaptive foreground (safe zone = 66 %).
res = os.path.join(ROOT, 'android', 'app', 'src', 'main', 'res')
for folder, px in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
    save(rounded(full, S*0.2), os.path.join(res, f'mipmap-{folder}', 'ic_launcher.png'), px)
    save(circle(full), os.path.join(res, f'mipmap-{folder}', 'ic_launcher_round.png'), px)
    fg_px = int(px * 108 / 48)
    # Extend the edge colors into the overscan area that Android launchers mask.
    border = S // 4
    canvas = ImageOps.expand(full, border=border)
    for box, target in [((0,0,S,1), (border,0,border+S,border)),
                        ((0,S-1,S,S), (border,border+S,border+S,S+2*border))]:
        l,t,r,b = target
        canvas.paste(full.crop(box).resize((r-l,b-t)), (l,t))
    w,h = canvas.size
    for x, left in [(border,0),(border+S-1,border+S)]:
        canvas.paste(canvas.crop((x,0,x+1,h)).resize((border,h)), (left,0))
    save(canvas, os.path.join(res, f'mipmap-{folder}', 'ic_launcher_foreground.png'), fg_px)
print('icons written')

# iOS: a 1024 px opaque app icon and the 2732 px splash images, if the iOS project exists.
ios = os.path.join(ROOT, 'ios', 'App', 'App', 'Assets.xcassets')
if os.path.isdir(ios):
    save(full.convert('RGB'), os.path.join(ios, 'AppIcon.appiconset', 'AppIcon-512@2x.png'), 1024)
    print('iOS icon written')
from splash import generate
generate()
