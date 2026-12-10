#!/usr/bin/env python3
"""Icônes et écrans de lancement Layjou Arcade.

À partir de l'icône carrée (1024 px) et de l'illustration de lancement 9:16 d'un jeu, régénère
dans un projet Capacitor (ou Flutter) :
  - l'écran de lancement web : <web>/launch/splash.webp + launch.css (loader circulaire) ;
  - le splash natif iOS (Splash.imageset : une image téléphone + une image iPad, en JPEG) ;
  - le splash natif Android (drawable/splash.png) et la couleur de fond du splash système ;
  - les icônes Android (mipmap-*), iOS (AppIcon) et web, aux tailles des fichiers existants.

    python3 layjou_launch_assets.py <projet> --icon icon-only.png --art splash.webp
            [--icon-bg icon-background.png] [--web public] [--flutter]

Dépendance : Pillow. Le script n'efface rien : la liste des anciens fichiers devenus inutiles
(variantes de splash par densité) est affichée à la fin, à supprimer avec `git rm`.
"""
import argparse, glob, json, os, re, sys
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

LAUNCH_CSS = """/* Écran de lancement Layjou : illustration plein écran + loader circulaire (voir le script de index.html). */
#layjou-launch { position: fixed; inset: 0; z-index: 2147483000; overflow: hidden; background: %(color)s; transition: opacity .4s ease; }
#layjou-launch.out { opacity: 0; pointer-events: none; }
#layjou-launch i { position: absolute; display: block; }
/* fond : la même illustration, floutée, pour les écrans plus larges que l'image */
#layjou-launch .ll-bg { inset: -12%%; background: url("./splash.webp") center / cover no-repeat; filter: blur(26px) brightness(.6); }
/* téléphone : l'illustration 9:16 occupe toute la hauteur, centrée (les bords dépassent sur les écrans étroits) */
#layjou-launch .ll-art { top: 0; left: 50%%; height: 100%%; width: 56.25vh; width: 56.25dvh; transform: translateX(-50%%);
  background: url("./splash.webp") center / 100%% 100%% no-repeat;
  -webkit-mask-image: linear-gradient(90deg, transparent, #000 6%%, #000 94%%, transparent); mask-image: linear-gradient(90deg, transparent, #000 6%%, #000 94%%, transparent); }
/* tablette : cadrage haut de l'illustration, pour garder le logo entier (même cadrage que le splash natif iPad) */
html.tablet #layjou-launch .ll-art { top: -3.334%%; height: 133.34%%; width: 75vh; width: 75dvh; }
#layjou-launch .ll-spin { left: 50%%; bottom: calc(7%% + env(safe-area-inset-bottom, 0px)); width: 50px; height: 50px; margin-left: -25px; box-sizing: border-box;
  border-radius: 50%%; border: 5px solid rgba(255, 255, 255, .28); border-top-color: #fff; background: rgba(12, 10, 40, .62);
  box-shadow: 0 0 0 9px rgba(12, 10, 40, .62), 0 8px 22px rgba(0, 0, 0, .4); animation: ll-spin .85s linear infinite; }
html.tablet #layjou-launch .ll-spin { bottom: calc(4.5%% + env(safe-area-inset-bottom, 0px)); }
@keyframes ll-spin { to { transform: rotate(360deg); } }
"""


def dominant_dark(art):
    """Couleur sombre tirée de l'illustration (fond du splash système Android et de l'écran web)."""
    r, g, b = art.convert('RGB').resize((1, 1), Image.BOX).getpixel((0, 0))
    k = 0.42
    return '#%02x%02x%02x' % (int(r * k), int(g * k), int(b * k))


def blurred_fill(art, n):
    """Illustration recadrée en carré n × n, floutée et assombrie (remplit les côtés)."""
    w = n; h = round(n * art.height / art.width)
    im = art.resize((w, h), Image.LANCZOS).crop((0, (h - n) // 2, n, (h - n) // 2 + n))
    im = im.filter(ImageFilter.GaussianBlur(n * 0.035))
    return ImageEnhance.Brightness(im).enhance(0.6)


def feather(size, edge=0.06):
    """Masque : fondu sur les bords gauche et droit."""
    w, h = size; m = Image.new('L', (w, 1), 255); px = m.load(); e = max(1, int(w * edge))
    for x in range(e):
        px[x, 0] = px[w - 1 - x, 0] = int(255 * x / e)
    return m.resize((w, h))


def square_phone(art, n=1536):
    """Carré « téléphone » : illustration sur toute la hauteur, centrée (affiché recadré au centre, plein écran)."""
    sq = blurred_fill(art, n); w = round(n * art.width / art.height)
    fg = art.resize((w, n), Image.LANCZOS)
    sq.paste(fg, ((n - w) // 2, 0), feather(fg.size)); return sq


def square_tablet(art, n=1536):
    """Carré « tablette » : les 75 % hauts de l'illustration (à partir de 2,5 %), sur toute la hauteur du carré."""
    sq = blurred_fill(art, n); top = round(art.height * 0.025); bot = top + round(art.height * 0.75)
    reg = art.crop((0, top, art.width, bot)); w = round(n * reg.width / reg.height)
    fg = reg.resize((w, n), Image.LANCZOS)
    sq.paste(fg, ((n - w) // 2, 0), feather(fg.size)); return sq


def rounded(im, radius):
    m = Image.new('L', (im.width * 4, im.height * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, m.width - 1, m.height - 1), radius * 4, fill=255)
    out = im.convert('RGBA'); out.putalpha(m.resize(im.size, Image.LANCZOS)); return out


def circle(im):
    m = Image.new('L', (im.width * 4, im.height * 4), 0)
    ImageDraw.Draw(m).ellipse((0, 0, m.width - 1, m.height - 1), fill=255)
    out = im.convert('RGBA'); out.putalpha(m.resize(im.size, Image.LANCZOS)); return out


def padded(im, n, ratio):
    """Image réduite à `ratio` de n, centrée sur un carré transparent n × n."""
    s = round(n * ratio); out = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    out.paste(im.convert('RGBA').resize((s, s), Image.LANCZOS), ((n - s) // 2, (n - s) // 2)); return out


def save(im, path, **kw):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    ext = os.path.splitext(path)[1].lower()
    if ext in ('.jpg', '.jpeg'): im.convert('RGB').save(path, quality=kw.get('quality', 88), optimize=True, progressive=True)
    elif ext == '.webp': im.save(path, quality=kw.get('quality', 90), method=6)
    else: im.save(path, optimize=True)


def size_of(path):
    with Image.open(path) as im: return im.size


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('project'); ap.add_argument('--icon', required=True); ap.add_argument('--art', required=True)
    ap.add_argument('--icon-bg'); ap.add_argument('--web'); ap.add_argument('--flutter', action='store_true')
    a = ap.parse_args()
    P = os.path.abspath(a.project); rel = lambda p: os.path.relpath(p, P)
    icon = Image.open(a.icon).convert('RGB'); art = Image.open(a.art).convert('RGB')
    icon_bg = Image.open(a.icon_bg).convert('RGB') if a.icon_bg else ImageEnhance.Brightness(
        icon.resize((1536, 1536), Image.LANCZOS).crop((256, 256, 1280, 1280)).filter(ImageFilter.GaussianBlur(40))).enhance(0.9)
    color = dominant_dark(art); stale = []; done = []

    # ---------- écran de lancement web ----------
    if a.web:
        d = os.path.join(P, a.web, 'launch')
        save(art, os.path.join(d, 'splash.webp'), quality=86)
        open(os.path.join(d, 'launch.css'), 'w').write(LAUNCH_CSS % {'color': color}); done.append(rel(d) + '/')

    # ---------- sources (assets/, resources/) ----------
    for name, im in (('icon-only.png', icon), ('icon-foreground.png', icon), ('icon-background.png', icon_bg), ('icon.png', icon)):
        for d in ('assets', 'resources'):
            f = os.path.join(P, d, name)
            if os.path.exists(f): save(im.resize(size_of(f), Image.LANCZOS), f); done.append(rel(f))

    # ---------- Android ----------
    res = os.path.join(P, 'android/app/src/main/res')
    if os.path.isdir(res):
        xml = os.path.join(res, 'mipmap-anydpi-v26/ic_launcher.xml')
        inset = os.path.exists(xml) and 'android:inset' in open(xml).read()
        for f in sorted(glob.glob(res + '/mipmap-*/ic_launcher*.png')):
            n = size_of(f)[0]; base = os.path.basename(f)
            if base == 'ic_launcher.png':          # icône classique (avant Android 8) : carré arrondi, légère marge
                inner = round(n * 0.89); im = Image.new('RGBA', (n, n), (0, 0, 0, 0))
                im.paste(rounded(icon.resize((inner, inner), Image.LANCZOS), inner * 0.2), ((n - inner) // 2,) * 2)
            elif base == 'ic_launcher_round.png': im = circle(icon.resize((n, n), Image.LANCZOS))
            elif base == 'ic_launcher_foreground.png':  # icône adaptative : l'image doit tenir dans les 2/3 centraux
                im = icon.resize((n, n), Image.LANCZOS).convert('RGBA') if inset else padded(icon, n, 2 / 3)
            elif base == 'ic_launcher_background.png': im = icon_bg.resize((n, n), Image.LANCZOS)
            else: continue
            save(im, f); done.append(rel(f))
        # splash natif (Android 11 et moins ; Android 12+ affiche l'icône sur la couleur de fond)
        sp = os.path.join(res, 'drawable/splash.png')
        if os.path.exists(sp) and not a.flutter:
            save(art, sp); done.append(rel(sp))
            stale += [rel(f) for f in sorted(glob.glob(res + '/drawable-*/splash.png'))]
        for f in sorted(glob.glob(res + '/drawable-*/splash_logo.png')):  # Flutter : logo centré du splash
            n = size_of(f)[0]; save(rounded(icon.resize((n, n), Image.LANCZOS), n * 0.22), f); done.append(rel(f))
        st = os.path.join(res, 'values/styles.xml')
        if os.path.exists(st) and not a.flutter:
            s = open(st).read(); item = '<item name="windowSplashScreenBackground">%s</item>' % color
            if 'windowSplashScreenBackground' in s: s = re.sub(r'<item name="windowSplashScreenBackground">[^<]*</item>', item, s)
            else: s = re.sub(r'(\n(\s*)<item name="android:background">@drawable/splash</item>)', lambda m: m.group(1) + '\n' + m.group(2) + item, s)
            open(st, 'w').write(s); done.append(rel(st))
        cl = os.path.join(res, 'values/colors.xml')
        if a.flutter and os.path.exists(cl):
            s = open(cl).read()
            s = re.sub(r'(<color name="(?:splash_background|ic_launcher_background)">)[^<]*(</color>)', lambda m: m.group(1) + color.upper() + m.group(2), s)
            open(cl, 'w').write(s); done.append(rel(cl))

    # ---------- iOS ----------
    for xc in glob.glob(P + '/ios/*/*/Assets.xcassets') + glob.glob(P + '/ios/*/Assets.xcassets'):
        for f in sorted(glob.glob(xc + '/AppIcon.appiconset/*.png')):
            n = size_of(f)[0]; save(icon.resize((n, n), Image.LANCZOS), f); done.append(rel(f))
        sd = os.path.join(xc, 'Splash.imageset')
        if os.path.isdir(sd):
            old = sorted(glob.glob(sd + '/*.png'))
            save(square_phone(art), os.path.join(sd, 'launch-phone.jpg')); save(square_tablet(art), os.path.join(sd, 'launch-tablet.jpg'))
            json.dump({'images': [
                {'idiom': 'universal', 'filename': 'launch-phone.jpg', 'scale': '1x'}, {'idiom': 'universal', 'scale': '2x'}, {'idiom': 'universal', 'scale': '3x'},
                {'idiom': 'ipad', 'filename': 'launch-tablet.jpg', 'scale': '1x'}, {'idiom': 'ipad', 'scale': '2x'},
            ], 'info': {'author': 'xcode', 'version': 1}}, open(os.path.join(sd, 'Contents.json'), 'w'), indent=2)
            done.append(rel(sd) + '/'); stale += [rel(f) for f in old]

    # ---------- icônes web ----------
    if a.web:
        pats = ['favicon.png', 'icon.png', 'img/icon.png', 'assets/icon.png', 'icons/icon-*.png']
        files = sum((glob.glob(os.path.join(P, a.web, p)) for p in pats), []) + glob.glob(P + '/icons/icon-*.webp') + glob.glob(P + '/icons/icon-*.png')
        for f in sorted(set(files)):
            n = size_of(f)[0]; im = icon.resize((n, n), Image.LANCZOS)
            save(rounded(im, n * 0.22) if os.path.basename(f) == 'favicon.png' else im, f); done.append(rel(f))

    print('couleur', color); print('écrits :', len(done))
    for f in done: print('  +', f)
    if stale:
        print('à supprimer (git rm) :', len(stale))
        for f in stale: print('  -', f)


if __name__ == '__main__':
    main()
