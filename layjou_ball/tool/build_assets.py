#!/usr/bin/env python3
"""
Pipeline d'images de LayJou Ball.

Sources (assets_src/) :
  - layjou-sheet.webp : planche du personnage (vues + 8 expressions)
  - ../assets/source/layjou-original.png : pose « coucou » haute définition (Layjou Blocks)

Sorties (assets/images/) :
  - hero/<skin>_stand.webp  : Layjou debout (en jeu), un fichier par skin
  - hero/<skin>_wave.webp   : Layjou qui salue (menus), un fichier par skin
  - faces/<skin>_<expr>.webp: 8 expressions par skin (portrait du HUD)
  - hero/antijou_stand.webp : le double maléfique (boss final, repris de Layjou Battle)

Le recoloriage des skins est celui de Layjou Blocks : remappage de teinte du turquoise
et du rose, l'écran-visage bleu nuit reste intact.
Usage : python3 tool/build_assets.py   (numpy, pillow, scipy)
"""
from __future__ import annotations

import os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHEET = os.path.join(HERE, "assets_src", "layjou-sheet.webp")
WAVE = os.path.join(HERE, "..", "assets", "source", "layjou-original.png")
OUT = os.path.join(HERE, "assets", "images")

TEAL_H, PINK_H = 184.0, 332.0
SKINS: dict[str, dict | None] = {
    "classic": None,
    "bubblegum": {"p": dict(h=330, s=0.80, v=1.16), "a": dict(h=186, s=1.0, v=0.92)},
    "jungle": {"p": dict(h=146, s=0.92, v=0.98), "a": dict(h=28, s=1.0, v=1.0)},
    "lava": {"p": dict(h=6, s=0.88, v=1.10), "a": dict(h=46, s=1.0, v=1.0)},
    "galaxy": {"p": dict(h=262, s=0.74, v=1.10), "a": dict(h=172, s=0.9, v=0.96)},
    "gold": {"p": dict(h=43, s=0.90, v=1.17, warm=110), "a": dict(h=350, s=1.05, v=0.90)},
    "ninja": {"p": dict(h=228, s=0.34, v=0.36), "a": dict(h=96, s=1.0, v=0.98)},
}
# Anti-Jou : coque sombre, violet + rouge (palette ANTI_PAL de Layjou Battle)
ANTI = {"p": dict(h=276, s=0.95, v=0.80), "a": dict(h=350, s=1.1, v=1.0), "shell": 0.30, "evil": True}

# boîtes (x, y, w, h) détectées sur la planche
STAND = (43, 101, 358, 673)
SIDE = (821, 101, 241, 670)
BACK = (1096, 101, 357, 673)
FACES = {
    "happy": (53, 1101, 324, 303), "wow": (407, 1101, 325, 303), "excited": (761, 1101, 324, 302),
    "worried": (1115, 1102, 325, 302), "grumpy": (53, 1549, 325, 301), "sad": (407, 1549, 325, 303),
    "laugh": (761, 1549, 325, 303), "smug": (1116, 1549, 324, 303),
}


def rgb_to_hsv(rgb):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx, mn = rgb.max(-1), rgb.min(-1)
    d = mx - mn
    m = d > 1e-6
    sd = np.where(m, d, 1)
    rc, gc, bc = (mx - r) / sd, (mx - g) / sd, (mx - b) / sd
    h = np.where(mx == r, bc - gc, np.where(mx == g, 2.0 + rc - bc, 4.0 + gc - rc))
    h = np.where(m, (h / 6.0) % 1.0, 0)
    s = np.where(mx > 1e-6, d / np.where(mx > 1e-6, mx, 1), 0)
    return h * 360.0, s, mx


def hsv_to_rgb(h, s, v):
    h = (h % 360.0) / 60.0
    i = np.floor(h).astype(int) % 6
    f = h - np.floor(h)
    p, q, t = v * (1 - s), v * (1 - s * f), v * (1 - s * (1 - f))
    r = np.choose(i, [v, q, p, p, t, v])
    g = np.choose(i, [t, v, v, q, p, p])
    b = np.choose(i, [p, p, t, v, v, q])
    return np.stack([r, g, b], -1)


def band(h, lo, hi, soft=8.0):
    return np.minimum(np.clip((h - (lo - soft)) / soft, 0, 1), np.clip(((hi + soft) - h) / soft, 0, 1))


def cutout(rgb: np.ndarray, bg_thresh: int = 34) -> np.ndarray:
    """Alpha du personnage : tout ce qui n'est pas relié au fond gris/blanc des bords."""
    bg = rgb[2, 2].astype(int)
    near = np.abs(rgb.astype(int) - bg).sum(-1) < bg_thresh
    lab, _ = ndimage.label(near)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bgmask = np.isin(lab, list(border))
    a = (~bgmask).astype(np.float32)
    a = ndimage.binary_fill_holes(a > 0.5).astype(np.float32)
    return np.asarray(Image.fromarray((a * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(0.7))).astype(np.float32) / 255


def face_mask(rgb: np.ndarray) -> np.ndarray:
    a = rgb.astype(int)
    navy = (np.abs(a[..., 0] - 10) < 45) & (np.abs(a[..., 1] - 60) < 45) & (np.abs(a[..., 2] - 150) < 50) & (a[..., 2] > a[..., 0] + 60)
    lab, n = ndimage.label(navy)
    if n == 0:
        return np.zeros(rgb.shape[:2], np.float32)
    sizes = ndimage.sum(navy, lab, range(1, n + 1))
    scr = lab == (1 + int(np.argmax(sizes)))
    full = ndimage.binary_fill_holes(scr)
    full = ndimage.binary_dilation(full, iterations=2)
    img = Image.fromarray((full * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(1.2))
    return np.asarray(img).astype(np.float32) / 255


def recolor(rgb, keep, spec):
    f = rgb.astype(np.float32) / 255
    h, s, v = rgb_to_hsv(f)
    oh, os_, ov = h.copy(), s.copy(), v.copy()
    for key, center, lo, hi in (("p", TEAL_H, 160, 202), ("a", PINK_H, 300, 356)):
        p = spec[key]
        w = band(h, lo, hi) * (1 - keep)
        sat_w = np.clip(s / 0.55, 0, 1)
        nh = h + (p["h"] - center)
        if p.get("warm"):
            nh = nh - np.clip(0.86 - v, 0, 1) * p["warm"]
        ns = np.clip(s * p["s"], 0, 1)
        nv = np.clip(v * (1 + (p["v"] - 1) * sat_w), 0, 1)
        oh = np.where(w > 0, nh, oh)
        os_ = os_ + (ns - os_) * w
        ov = ov + (nv - ov) * w
    if spec.get("shell"):
        # coque blanche -> gris anthracite bleuté
        white = np.clip((ov - 0.7) / 0.3, 0, 1) * np.clip(1 - os_ / 0.25, 0, 1) * (1 - keep)
        ov = ov * (1 - white) + (ov * spec["shell"]) * white
        oh = np.where(white > 0.05, 245.0, oh)
        os_ = os_ * (1 - white) + 0.35 * white
    if spec.get("evil"):
        # écran : bleu nuit -> violet très sombre ; yeux bleus -> rouge corrompu
        scr = keep
        bright = np.clip((v - 0.74) / 0.12, 0, 1) * np.clip((s - 0.25) / 0.2, 0, 1) * band(h, 185, 235) * scr
        dark = np.clip(1 - bright, 0, 1) * scr * band(h, 205, 240)
        oh = np.where(bright > 0.05, 348.0, np.where(dark > 0.05, 272.0, oh))
        ov = ov * (1 - dark) + ov * 0.42 * dark
        os_ = os_ * (1 - bright) + np.clip(s * 1.15, 0, 1) * bright
    return np.clip(hsv_to_rgb(oh, os_, ov) * 255 + 0.5, 0, 255).astype(np.uint8)


def sticker(rgb: np.ndarray, alpha: np.ndarray, outline: int, pad: int) -> Image.Image:
    h, w = alpha.shape
    cw, ch = w + 2 * pad, h + 2 * pad
    a_img = Image.new("L", (cw, ch), 0)
    a_img.paste(Image.fromarray((alpha * 255).astype("uint8")), (pad, pad))
    dil = a_img.filter(ImageFilter.GaussianBlur(outline * 0.62)).point(lambda p: 255 if p > 18 else 0).filter(ImageFilter.GaussianBlur(1.2))
    canvas = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
    white = Image.new("RGBA", (cw, ch), (255, 255, 255, 255))
    white.putalpha(dil)
    canvas = Image.alpha_composite(canvas, white)
    char = Image.new("RGBA", (cw, ch), (255, 255, 255, 0))
    char.paste(Image.fromarray(rgb, "RGB"), (pad, pad))
    char.putalpha(a_img)
    return Image.alpha_composite(canvas, char)


def save(img: Image.Image, rel: str, height: int | None = None, q: int = 88):
    if height:
        img = img.resize((round(img.width * height / img.height), height), Image.LANCZOS)
    path = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, "WEBP", quality=q, method=6)
    return path


def crop(sheet: np.ndarray, box, m=6):
    x, y, w, h = box
    return sheet[y - m:y + h + m, x - m:x + w + m].copy()


def main():
    sheet = np.asarray(Image.open(SHEET).convert("RGB"))
    wave = np.asarray(Image.open(WAVE).convert("RGB"))
    parts = {"stand": crop(sheet, STAND, 10), "side": crop(sheet, SIDE, 10), "back": crop(sheet, BACK, 10), **{f"face_{k}": crop(sheet, b, 8) for k, b in FACES.items()}, "wave": wave}
    prepared = {k: (rgb, cutout(rgb, 34 if k != "wave" else 30), face_mask(rgb)) for k, rgb in parts.items()}
    specs = dict(SKINS)
    specs["antijou"] = ANTI
    for skin, spec in specs.items():
        for k, (rgb, alpha, keep) in prepared.items():
            if skin == "antijou" and k.startswith("face_") and k not in ("face_grumpy", "face_smug"):
                continue
            col = rgb if spec is None else recolor(rgb, keep, spec)
            if k in ("side", "back") and skin == "antijou":
                continue
            if k in ("stand", "side", "back"):
                save(sticker(col, alpha, 9, 14), f"hero/{skin}_{k}.webp", 420)
            elif k == "wave":
                save(sticker(col, alpha, 13, 36), f"hero/{skin}_wave.webp", 760)
            else:
                save(sticker(col, alpha, 7, 10), f"faces/{skin}_{k[5:]}.webp", 200)
        print("ok", skin)



def anchors():
    """Affiche la boîte de l'écran-visage (normalisée) pour aligner expressions/accessoires dans le code Dart."""
    def screen_box(path):
        im = np.asarray(Image.open(path).convert("RGBA"))
        m = face_mask(im[..., :3]) > 0.5
        ys, xs = np.nonzero(m)
        h, w = m.shape
        return [round(xs.min() / w, 4), round(ys.min() / h, 4), round((xs.max() + 1) / w, 4), round((ys.max() + 1) / h, 4)], (w, h)
    for f in ("hero/classic_stand.webp", "hero/classic_wave.webp", "faces/classic_happy.webp"):
        print(f, *screen_box(os.path.join(OUT, f)))


if __name__ == "__main__":
    main()
    anchors()
