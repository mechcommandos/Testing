"""Draws the Layjou World app icon (island, palm, sun, fish) and writes every size the PWA and
Android need. Usage: python3 tools/pwa/icon.py <repo-root>. Colors come from the game palette."""
import math, sys, os
from PIL import Image, ImageDraw, ImageFilter

ROOT = sys.argv[1]
S = 2048  # supersampled canvas
SKY_TOP, SKY_BOT = (255, 228, 143), (255, 194, 214)
SEA, SEA_DEEP, FOAM = (22, 195, 198), (15, 140, 151), (255, 248, 235)
SAND, SAND_SHADE = (255, 226, 178), (240, 196, 140)
TRUNK, LEAF, LEAF_DARK = (186, 120, 78), (95, 196, 147), (60, 143, 104)
SUN = (255, 248, 235)
FISH = (242, 127, 169)

def lerp(a, b, t): return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))

def scene(full_bleed=True):
    im = Image.new('RGB', (S, S))
    d = ImageDraw.Draw(im)
    horizon = int(S * 0.58)
    for y in range(horizon):
        d.line([(0, y), (S, y)], fill=lerp(SKY_TOP, SKY_BOT, y / horizon))
    for y in range(horizon, S):
        d.line([(0, y), (S, y)], fill=lerp(SEA, SEA_DEEP, (y - horizon) / (S - horizon)))
    # Sun.
    d.ellipse([S*0.60, S*0.14, S*0.84, S*0.38], fill=SUN)
    # Gentle wave lines.
    for k, yy in enumerate([0.66, 0.78, 0.9]):
        pts = [(x, S*yy + math.sin(x / S * 12 + k) * S*0.008) for x in range(0, S + 20, 20)]
        d.line(pts, fill=FOAM, width=int(S*0.012))
    # Island (sand mound with a shade) and foam ring.
    d.ellipse([S*0.12, S*0.52, S*0.88, S*0.74], fill=FOAM)
    d.ellipse([S*0.15, S*0.50, S*0.85, S*0.70], fill=SAND)
    d.ellipse([S*0.40, S*0.60, S*0.85, S*0.70], fill=SAND_SHADE)
    # Palm trunk: a curved, tapered chain of discs.
    base = (S*0.40, S*0.62); top = (S*0.50, S*0.27)
    for i in range(60):
        t = i / 59
        x = base[0] + (top[0] - base[0]) * t + math.sin(t * math.pi) * S*0.06
        y = base[1] + (top[1] - base[1]) * t
        r = S*(0.032 - 0.012 * t)
        col = TRUNK if (i // 6) % 2 == 0 else lerp(TRUNK, (120, 70, 40), 0.3)
        d.ellipse([x - r, y - r, x + r, y + r], fill=col)
    tx, ty = base[0] + (top[0]-base[0]) + 0, top[1]
    # Leaves: fat arcs drawn as polygons.
    for ang, length, col in [(-160, 0.30, LEAF_DARK), (-20, 0.30, LEAF_DARK), (-130, 0.26, LEAF), (-50, 0.27, LEAF), (-95, 0.2, LEAF), (170, 0.22, LEAF), (10, 0.22, LEAF)]:
        a = math.radians(ang)
        pts_top, pts_bot = [], []
        for j in range(25):
            t = j / 24
            droop = t * t * S * 0.10
            cx = tx + math.cos(a) * length * S * t
            cy = ty + math.sin(a) * length * S * t + droop
            w = math.sin(t * math.pi) * S * 0.045
            nx, ny = -math.sin(a), math.cos(a)
            pts_top.append((cx + nx * w, cy + ny * w))
            pts_bot.append((cx - nx * w, cy - ny * w))
        d.polygon(pts_top + pts_bot[::-1], fill=col)
    d.ellipse([tx - S*0.04, ty - S*0.03, tx + S*0.04, ty + S*0.05], fill=(150, 98, 60))
    # A happy fish jumping.
    fx, fy = S*0.73, S*0.80
    d.ellipse([fx - S*0.09, fy - S*0.05, fx + S*0.07, fy + S*0.05], fill=FISH)
    d.polygon([(fx + S*0.05, fy), (fx + S*0.13, fy - S*0.06), (fx + S*0.13, fy + S*0.06)], fill=FISH)
    d.ellipse([fx - S*0.06, fy - S*0.02, fx - S*0.03, fy + S*0.01], fill=(18, 60, 97))
    for i, (bx, by, br) in enumerate([(0.6, 0.73, 0.018), (0.56, 0.68, 0.012), (0.53, 0.64, 0.008)]):
        d.ellipse([S*bx - S*br, S*by - S*br, S*bx + S*br, S*by + S*br], outline=FOAM, width=int(S*0.006))
    return im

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

full = scene()
def save(img, path, size):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.resize((size, size), Image.LANCZOS).save(path)

pub = os.path.join(ROOT, 'public', 'icons')
save(rounded(full, S*0.22), os.path.join(pub, 'icon-192.png'), 192)
save(rounded(full, S*0.22), os.path.join(pub, 'icon-512.png'), 512)
save(full, os.path.join(pub, 'icon-maskable-512.png'), 512)  # full bleed: the OS crops it
save(full.convert('RGB'), os.path.join(pub, 'apple-touch-icon.png'), 180)
save(rounded(full, S*0.22), os.path.join(pub, 'favicon-64.png'), 64)
save(rounded(full, S*0.22), os.path.join(ROOT, 'release', 'icone.png'), 512)

# Android launcher icons (legacy square + round) and the adaptive foreground (safe zone = 66 %).
res = os.path.join(ROOT, 'android', 'app', 'src', 'main', 'res')
for folder, px in [('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
    save(rounded(full, S*0.2), os.path.join(res, f'mipmap-{folder}', 'ic_launcher.png'), px)
    save(circle(full), os.path.join(res, f'mipmap-{folder}', 'ic_launcher_round.png'), px)
    fg_px = int(px * 108 / 48)
    canvas = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    inner = full.resize((int(S * 0.72), int(S * 0.72)), Image.LANCZOS)
    canvas.paste(rounded(inner, int(S * 0.72 * 0.5)), (int(S * 0.14), int(S * 0.14)))
    save(canvas, os.path.join(res, f'mipmap-{folder}', 'ic_launcher_foreground.png'), fg_px)
print('icons written')

# Android splash screens: the rounded icon on the game's cream background, same pixel sizes as before.
import glob
icon = rounded(full, S*0.22)
for path in glob.glob(os.path.join(res, 'drawable*', 'splash.png')):
    w, h = Image.open(path).size
    bg = Image.new('RGB', (w, h), (255, 248, 235))
    side = int(min(w, h) * 0.42)
    ic = icon.resize((side, side), Image.LANCZOS)
    bg.paste(ic, ((w - side) // 2, (h - side) // 2), ic)
    bg.save(path)
print('splash screens written')

# iOS: a 1024 px opaque app icon and the 2732 px splash images, if the iOS project exists.
ios = os.path.join(ROOT, 'ios', 'App', 'App', 'Assets.xcassets')
if os.path.isdir(ios):
    save(full.convert('RGB'), os.path.join(ios, 'AppIcon.appiconset', 'AppIcon-512@2x.png'), 1024)
    for path in glob.glob(os.path.join(ios, 'Splash.imageset', '*.png')):
        bg = Image.new('RGB', (2732, 2732), (255, 248, 235))
        ic = icon.resize((900, 900), Image.LANCZOS)
        bg.paste(ic, ((2732 - 900) // 2, (2732 - 900) // 2), ic)
        bg.save(path)
    print('iOS icon and splash written')
