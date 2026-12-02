#!/usr/bin/env python3
"""Icône, splash et visuels de store de LayJou Ball (Android + iOS). Usage : python3 tool/build_icons.py"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(HERE, "tool"))
from build_assets import WAVE, cutout, sticker  # noqa: E402

FONT = os.path.join(HERE, "assets", "fonts", "Fredoka-700.ttf")


def hero_hd():
    rgb = np.asarray(Image.open(WAVE).convert("RGB"))
    return sticker(rgb, cutout(rgb, 30), 22, 40)


def bg(size, inner=(91, 52, 214), outer=(20, 12, 58)):
    w, h = size
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.sqrt((xx - w * 0.5) ** 2 + (yy - h * 0.38) ** 2) / (max(w, h) * 0.75)
    d = np.clip(d, 0, 1)[..., None]
    a = np.array(inner) * (1 - d) + np.array(outer) * d
    img = Image.fromarray(a.astype("uint8"), "RGB").convert("RGBA")
    # halos rose et turquoise
    glow = Image.new("RGBA", size, (0, 0, 0, 0))
    g = ImageDraw.Draw(glow)
    g.ellipse([w * -0.2, h * 0.55, w * 0.55, h * 1.25], fill=(28, 195, 210, 90))
    g.ellipse([w * 0.55, h * -0.15, w * 1.25, h * 0.5], fill=(255, 92, 157, 90))
    glow = glow.filter(ImageFilter.GaussianBlur(w * 0.12))
    return Image.alpha_composite(img, glow)


def ball(r, color=(255, 92, 157)):
    s = r * 2 + 8
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    yy, xx = np.mgrid[0:s, 0:s]
    cx = cy = s / 2
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    hl = np.sqrt((xx - cx + r * 0.35) ** 2 + (yy - cy + r * 0.35) ** 2) / (r * 1.3)
    hl = np.clip(hl, 0, 1)[..., None]
    col = np.array([255, 255, 255]) * (1 - hl) ** 2 + np.array(color) * (1 - (1 - hl) ** 2)
    a = np.clip((r - d) * 1.5, 0, 1) * 255
    arr = np.dstack([col, a]).astype("uint8")
    out = Image.fromarray(arr, "RGBA")
    ring = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(ring).ellipse([4 - r * 0.0, 4, s - 4, s - 4], outline=(255, 255, 255, 255), width=max(2, r // 7))
    return Image.alpha_composite(out, ring)


def icon_master(n=1024, hero=None, rounded=False):
    img = bg((n, n))
    hero = hero or hero_hd()
    # tête + mains levées
    w, h = hero.size
    crop = hero.crop((int(w * 0.02), int(h * 0.0), int(w * 0.98), int(h * 0.62)))
    s = n * 1.02 / crop.width
    crop = crop.resize((int(crop.width * s), int(crop.height * s)), Image.LANCZOS)
    img.alpha_composite(crop, ((n - crop.width) // 2, int(n * 0.14)))
    b = ball(int(n * 0.11))
    img.alpha_composite(b, (int(n * 0.70), int(n * 0.70)))
    b2 = ball(int(n * 0.065), (28, 195, 210))
    img.alpha_composite(b2, (int(n * 0.12), int(n * 0.76)))
    if rounded:
        m = Image.new("L", (n, n), 0)
        ImageDraw.Draw(m).rounded_rectangle([0, 0, n - 1, n - 1], radius=int(n * 0.22), fill=255)
        img.putalpha(m)
    return img


def save_png(img, path, size=None, rgb=False):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if size:
        img = img.resize((size, size) if isinstance(size, int) else size, Image.LANCZOS)
    if rgb:
        img = img.convert("RGB")
    img.save(path, optimize=True)


def main():
    hero = hero_hd()
    master = icon_master(1024, hero)
    save_png(master, os.path.join(HERE, "assets_src", "icon-1024.png"), rgb=True)
    res = os.path.join(HERE, "android", "app", "src", "main", "res")
    for d, px in {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}.items():
        save_png(icon_master(1024, hero, rounded=True), os.path.join(res, f"mipmap-{d}", "ic_launcher.png"), px)
        # icône adaptative : premier plan (zone sûre 66 %) sur fond uni
        fg = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
        inner = icon_master(1024, hero).resize((680, 680), Image.LANCZOS)
        mask = Image.new("L", (680, 680), 0)
        ImageDraw.Draw(mask).ellipse([0, 0, 679, 679], fill=255)
        inner.putalpha(mask)
        fg.alpha_composite(inner, (172, 172))
        save_png(fg, os.path.join(res, f"mipmap-{d}", "ic_launcher_foreground.png"), int(px * 2.25))
    os.makedirs(os.path.join(res, "mipmap-anydpi-v26"), exist_ok=True)
    open(os.path.join(res, "mipmap-anydpi-v26", "ic_launcher.xml"), "w").write(
        '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
        '    <background android:drawable="@color/ic_launcher_background" />\n'
        '    <foreground android:drawable="@mipmap/ic_launcher_foreground" />\n</adaptive-icon>\n')
    open(os.path.join(res, "values", "colors.xml"), "w").write(
        '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#2A1A6E</color>\n'
        '    <color name="splash_background">#1B1257</color>\n</resources>\n')
    # splash : Layjou qui salue au centre
    logo = hero.copy()
    logo.thumbnail((360, 480), Image.LANCZOS)
    for d, k in {"mdpi": 0.5, "hdpi": 0.75, "xhdpi": 1.0, "xxhdpi": 1.5, "xxxhdpi": 2.0}.items():
        l2 = hero.copy()
        l2.thumbnail((int(240 * k), int(320 * k)), Image.LANCZOS)
        save_png(l2, os.path.join(res, f"drawable-{d}", "splash_logo.png"))
    for folder in ("drawable", "drawable-v21"):
        open(os.path.join(res, folder, "launch_background.xml"), "w").write(
            '<?xml version="1.0" encoding="utf-8"?>\n<layer-list xmlns:android="http://schemas.android.com/apk/res/android">\n'
            '    <item android:drawable="@color/splash_background" />\n'
            '    <item>\n        <bitmap android:gravity="center" android:src="@drawable/splash_logo" />\n    </item>\n</layer-list>\n')
    # iOS : toutes les tailles déclarées dans Contents.json
    ios = os.path.join(HERE, "ios", "Runner", "Assets.xcassets", "AppIcon.appiconset")
    if os.path.isdir(ios):
        meta = json.load(open(os.path.join(ios, "Contents.json")))
        for im in meta["images"]:
            if "filename" not in im:
                continue
            base = float(im["size"].split("x")[0])
            sc = int(im["scale"].replace("x", ""))
            save_png(master, os.path.join(ios, im["filename"]), int(round(base * sc)), rgb=True)
        li = os.path.join(HERE, "ios", "Runner", "Assets.xcassets", "LaunchImage.imageset")
        for name, k in (("LaunchImage.png", 1), ("LaunchImage@2x.png", 2), ("LaunchImage@3x.png", 3)):
            l3 = hero.copy()
            l3.thumbnail((int(160 * k), int(214 * k)), Image.LANCZOS)
            save_png(l3, os.path.join(li, name))
    # visuels de store
    store = os.path.join(HERE, "store")
    save_png(master, os.path.join(store, "icon-512.png"), 512, rgb=True)
    fg_img = bg((1024, 500))
    h2 = hero.copy()
    h2.thumbnail((420, 470), Image.LANCZOS)
    fg_img.alpha_composite(h2, (600, 500 - h2.height + 10))
    for i, (x, y, r, c) in enumerate([(540, 90, 34, (255, 92, 157)), (930, 120, 24, (28, 195, 210)), (560, 380, 20, (255, 210, 74))]):
        fg_img.alpha_composite(ball(r, c), (x, y))
    d = ImageDraw.Draw(fg_img)
    f1 = ImageFont.truetype(FONT, 118)
    f2 = ImageFont.truetype(FONT, 40)
    for txt, y, col, f in (("LayJou", 70, (181, 251, 255), f1), ("BALL", 190, (255, 140, 190), f1)):
        d.text((60, y), txt, font=f, fill=col, stroke_width=10, stroke_fill=(26, 18, 64))
    d.text((64, 340), "Vise, rebondis, sauve les 5 mondes !", font=f2, fill=(255, 255, 255), stroke_width=4, stroke_fill=(26, 18, 64))
    save_png(fg_img, os.path.join(store, "feature-graphic-1024x500.png"), rgb=True)
    print("icônes, splash et visuels de store générés")


if __name__ == "__main__":
    main()
