#!/usr/bin/env python3
"""Construit le site vitrine Layjou (dossier dist/) à partir des pages d'origine (src/) et du nouveau thème (theme/).

- Toutes les pages publiques gardent leur contenu ; l'en-tête et le pied de page sont remplacés par les nouveaux,
  et le thème (CSS + mouvement) est ajouté par-dessus la feuille d'origine.
- Les pages d'accueil (FR, EN, ES) sont recomposées : même contenu, nouvelle mise en scène (templates/home.html.j2).
- app.html (l'application) n'est pas touchée.

Usage : python3 build.py
"""
from __future__ import annotations

import re
import shutil
from pathlib import Path

from bs4 import BeautifulSoup, NavigableString
from jinja2 import Environment, FileSystemLoader

ROOT = Path(__file__).resolve().parent
SRC, DIST, THEME, TPL = ROOT / 'src', ROOT / 'dist', ROOT / 'theme', ROOT / 'templates'
SKIP = {'app.html'}
VERSION = '2'

UI = {
    'fr': {'menu': 'Menu', 'explore': 'Explorer', 'follow': 'Suivre Layjou', 'legal': 'Informations légales', 'drag': 'Glisser',
           'see': 'Voir', 'stats': 'Layjou en chiffres', 'close': 'Fermer le menu'},
    'en': {'menu': 'Menu', 'explore': 'Explore', 'follow': 'Follow Layjou', 'legal': 'Legal', 'drag': 'Drag',
           'see': 'View', 'stats': 'Layjou in numbers', 'close': 'Close menu'},
    'es': {'menu': 'Menú', 'explore': 'Explorar', 'follow': 'Seguir a Layjou', 'legal': 'Información legal', 'drag': 'Arrastra',
           'see': 'Ver', 'stats': 'Layjou en cifras', 'close': 'Cerrar el menú'},
}

COL_COLORS = {'perception': 'sun', 'logic': 'mint', 'math': 'coral', 'world': 'leaf', 'language': 'cobalt',
              'social': 'lilac', 'arts': 'pink'}

# Pictogrammes dessinés pour les quatre engagements (sans publicité, sans inscription, sans chronomètre, suivi).
ICONS = [
    '<svg viewBox="0 0 96 96" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">'
    '<path class="lj-draw" d="M18 40h12l26-16v48L30 56H18z"/><path class="lj-draw" d="M66 38q8 10 0 20"/>'
    '<path class="lj-draw lj-cross" d="M12 84 84 12"/></svg>',
    '<svg viewBox="0 0 96 96" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">'
    '<rect class="lj-draw" x="22" y="14" width="52" height="68" rx="8"/><path class="lj-draw" d="M34 34h28M34 48h28M34 62h14"/>'
    '<path class="lj-draw lj-cross" d="M12 84 84 12"/></svg>',
    '<svg viewBox="0 0 96 96" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">'
    '<circle class="lj-draw" cx="48" cy="54" r="28"/><path class="lj-draw" d="M48 54V38M40 14h16M48 14v12"/>'
    '<path class="lj-draw lj-cross" d="M12 84 84 12"/></svg>',
    '<svg viewBox="0 0 96 96" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">'
    '<path class="lj-draw" d="M14 80h68"/><path class="lj-draw" d="M24 68V52M40 68V40M56 68V46M72 68V28"/>'
    '<path class="lj-draw" d="M48 22c-4-6-14-4-12 4 1 5 12 10 12 10s11-5 12-10c2-8-8-10-12-4z"/></svg>',
]

PLAY_ICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>'


def soup_of(path: Path) -> BeautifulSoup:
    return BeautifulSoup(path.read_text(encoding='utf-8'), 'html.parser')


def text(el) -> str:
    return ' '.join(el.get_text(' ', strip=True).split()) if el else ''


def inner(el) -> str:
    return ''.join(str(c) for c in el.contents) if el else ''


def frag(html: str):
    return BeautifulSoup(html, 'html.parser')


# ---------------------------------------------------------------- en-tête et pied de page

def build_shell(soup: BeautifulSoup, lang: str):
    ui = UI.get(lang, UI['fr'])
    old_head = soup.select_one('header.s-header')
    old_foot = soup.select_one('footer.s-footer')
    if not old_head or not old_foot:
        return None
    brand = old_head.select_one('.s-brand')
    base = brand['href']                        # chemin vers la racine, depuis cette page ("./", "../../"…)
    wordmark = brand.img['src']
    brand_alt = brand.img.get('alt', 'Layjou')
    nav = old_head.select_one('.s-nav')
    langs = old_head.select_one('.s-langs')
    play = old_head.select_one('.s-header-row > .s-btn')

    links = []
    for a in nav.find_all('a'):
        cur = ' aria-current="page"' if a.has_attr('aria-current') else ''
        t = text(a)
        links.append((a['href'], t, cur))
    nav_html = ''.join(f'<a href="{h}"{c}><span data-text="{t}">{t}</span></a>' for h, t, c in links)
    menu_html = ''.join(f'<a href="{h}"{c}>{t}</a>' for h, t, c in links)
    langs_html = str(langs).replace('class="s-langs"', 'class="lj-langs"')

    asset_base = re.sub(r'assets/img/wordmark\.png$', '', wordmark)
    mascot = f'{asset_base}assets/img/mascot-bravo.png'

    header = frag(f'''
<header class="lj-header">
  <div class="lj-header-in">
    <a class="lj-brand" href="{base}"><img src="{wordmark}" alt="{brand_alt}" width="140" height="40"></a>
    <nav class="lj-nav" aria-label="{nav.get('aria-label', '')}">{nav_html}</nav>
    {langs_html}
    <a class="lj-btn lj-play" href="{play['href']}" data-magnetic>{PLAY_ICO}<span>{text(play)}</span></a>
    <button class="lj-burger" type="button" aria-expanded="false" aria-controls="lj-menu"><i></i><i></i><span class="sr-only">{ui['menu']}</span></button>
  </div>
</header>
<div class="lj-menu" id="lj-menu">
  <img class="lj-menu-mascot" src="{mascot}" alt="" width="325" height="420" loading="lazy">
  <nav class="lj-menu-nav" aria-label="{nav.get('aria-label', '')}">{menu_html}</nav>
  <div class="lj-menu-foot">{langs_html}<a class="lj-btn" href="{play['href']}">{PLAY_ICO}<span>{text(play)}</span></a></div>
</div>
<div class="lj-cursor is-hidden" aria-hidden="true"><div class="lj-cursor-ring"><span></span></div><div class="lj-cursor-dot"></div></div>
<div class="lj-curtain" aria-hidden="true"><i></i><i></i><i></i><img src="{asset_base}assets/img/icon-192.png" alt=""></div>
''')

    # Pied de page
    foot_links = old_foot.select_one('.s-foot-links')
    theme = old_foot.select_one('.s-theme')
    social = old_foot.select_one('.s-social')
    legal = old_foot.select_one('.s-legal')
    copy = old_foot.select_one('.s-foot-bottom p')
    copy_txt = text(copy)
    m = re.match(r'©\s*\d{4}\s*\S+\s*·\s*(.+)', copy_txt)
    tagline = m.group(1) if m else copy_txt
    parts = re.split(r'(?<=\.)\s+', tagline, maxsplit=1)
    title = parts[0].rstrip('.')
    rest = parts[1] if len(parts) > 1 else ''
    words = title.split(' ')
    title_html = ' '.join(words[:-1]) + f' <em>{words[-1]}</em>' if len(words) > 1 else title
    theme['class'] = ['lj-foot-theme']
    social_html = inner(social)
    footer = frag(f'''
<footer class="lj-footer">
  <div class="lj-foot-in">
    <div class="lj-foot-grid">
      <div>
        <p class="lj-foot-title">{title_html}</p>
        <p class="lj-foot-rest">{rest}</p>
        {str(theme)}
      </div>
      <nav aria-label="{foot_links.get('aria-label', '')}">
        <p class="lj-foot-label">{ui['explore']}</p>
        <div class="lj-foot-links">{inner(foot_links)}</div>
      </nav>
      <nav aria-label="{social.get('aria-label', '')}">
        <p class="lj-foot-label">{ui['follow']}</p>
        <div class="lj-foot-social">{social_html}</div>
      </nav>
    </div>
    <a class="lj-foot-word" href="{base}" aria-label="{brand_alt}"><span>L</span><span>a</span><span>y</span><span>j</span><span>o</span><span>u</span></a>
    <div class="lj-foot-bottom">
      <p>{copy_txt}</p>
      <nav aria-label="{legal.get('aria-label', '')}">{inner(legal)}</nav>
    </div>
  </div>
</footer>
''')
    old_head.replace_with(header)
    old_foot.replace_with(footer)
    return base


HEAD_INLINE = '''<script>
/* Mouvement : activé avant le premier affichage, retiré si le script n'a pas démarré en 4 s. */
(function(){var r=document.documentElement;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
r.classList.add('lj-motion');try{if(sessionStorage.getItem('lj-curtain')){r.classList.add('lj-entering');r.dataset.entered='1';sessionStorage.removeItem('lj-curtain');}}catch(e){}
setTimeout(function(){if(!(window.LJ&&window.LJ.ready)){r.classList.remove('lj-motion','lj-entering');}},4000);})();
</script>'''


def add_theme_assets(soup: BeautifulSoup, base: str, home: bool):
    head = soup.head
    t = f'{base}theme/'
    site_css = head.find('link', rel='stylesheet', href=re.compile(r'site\.css'))
    preload = ''.join(
        f'<link rel="preload" href="{t}fonts/{f}" as="font" type="font/woff2" crossorigin>'
        for f in ('unbounded-latin-wght-normal.woff2', 'instrument-sans-latin-wght-normal.woff2'))
    css = frag(f'{preload}<link rel="stylesheet" href="{t}layjou.css?v={VERSION}">'
               + (f'<link rel="stylesheet" href="{t}home.css?v={VERSION}">' if home else '') + HEAD_INLINE)
    if site_css:
        site_css.insert_after(css)
    else:
        head.append(css)
    vendor = ['gsap', 'ScrollTrigger', 'SplitText', 'CustomEase'] + (['Draggable', 'InertiaPlugin'] if home else [])
    scripts = ''.join(f'<script src="{t}vendor/{v}.min.js" defer></script>' for v in vendor)
    scripts += f'<script src="{t}vendor/lenis.min.js" defer></script><script src="{t}motion.js?v={VERSION}" defer></script>'
    if home:
        scripts += f'<script src="{t}home.js?v={VERSION}" defer></script>'
    head.append(frag(scripts))
    tc = head.find('meta', attrs={'name': 'theme-color'})
    if tc:
        tc['content'] = '#fff8ee'
    cs = head.find('meta', attrs={'name': 'color-scheme'})
    if cs:
        cs['content'] = 'light dark'


# ---------------------------------------------------------------- page d'accueil

def home_context(soup: BeautifulSoup, lang: str) -> dict:
    ui = UI.get(lang, UI['fr'])
    hero = soup.select_one('.s-app-hero')
    h1 = hero.h1
    span = h1.find('span')
    h1b = text(span)
    span.extract()
    stores = hero.select_one('.s-stores')
    tag = hero.select_one('.s-app-tag')
    social = hero.select_one('.s-social-hero')
    mascot = hero.select_one('.s-app-mascot')

    stats = [{'num': text(s.strong), 'label': text(s).replace(text(s.strong), '', 1).strip()}
             for s in soup.select('.s-app-stats > span')]

    shots = soup.select_one('ul.s-shots')

    sections = soup.select('section.s-app-section')
    feat = next(s for s in sections if s.select_one('.s-app-features'))
    features = {'h2': text(feat.h2), 'sub': text(feat.select_one('.s-app-sub')),
                'list': [{'title': text(li.strong), 'text': text(li.find_all('span')[-1])} for li in feat.select('.s-app-features > li')]}

    cart = soup.select_one('.s-home-cartoon')
    cartoon = {'h2': text(cart.h2), 'sub': text(cart.select_one('.s-app-sub')),
               'cards': [{'href': a['href'], 'img': a.img['src'], 'ep': text(a.select_one('.s-cartoon-ep')),
                          'new': bool(a.select_one('.s-cartoon-new')), 'cap': text(a.select_one('.s-cartoon-cap'))}
                         for a in cart.select('.s-cartoon-card')],
               'cta': text(cart.select_one('.s-cartoon-cta')), 'cta_href': cart.select_one('.s-cartoon-cta')['href']}

    jeux = soup.select_one('section#jeux')
    groups = []
    for d in jeux.select('details.s-app-group'):
        key = next(c for c in d['class'] if c.startswith('s-col-'))[6:]
        h3 = d.summary.h3
        name = text(h3.span)
        count = text(h3.small)
        sub = text(h3).replace(name, '', 1).replace(count, '').strip()
        games = [{'href': a['href'], 'img': a.select_one('.s-app-icon')['src'], 'name': text(a.strong),
                  'desc': text(a.select_one('.s-app-text > span')), 'age': text(a.em)} for a in d.select('a.s-app-row')]
        groups.append({'key': key, 'name': name, 'sub': sub, 'count': count, 'games': games, 'color': COL_COLORS.get(key, 'cobalt')})
    cols = {'h2': text(jeux.h2), 'sub': text(jeux.select_one('.s-app-sub')), 'groups': groups}

    off = soup.select_one('section.s-offers')
    items = []
    for o in off.select('.s-offer'):
        btn = o.select_one('.s-btn')
        items.append({'family': 's-offer-family' in o['class'], 'badge': text(o.select_one('.s-offer-badge')),
                      'title': text(o.h3), 'price': inner(o.select_one('.s-offer-price')),
                      'points': [text(li) for li in o.select('ul > li')], 'btn': text(btn), 'btn_href': btn['href'],
                      'note': text(o.select_one('.s-offer-note'))})
    offers = {'h2': text(off.h2), 'sub': text(off.select_one('.s-app-sub')), 'noads': text(off.select_one('.s-noads')), 'list': items}

    c = soup.select_one('.s-app-cta')
    cta = {'img': c.img['src'], 'h2': text(c.h2), 'p': text(c.find('p')), 'stores': inner(c.select_one('.s-stores'))}

    arc = soup.select_one('.s-home-arcade')
    arcade = None
    if arc:
        btn = arc.select_one('.s-btn')
        arcade = {'label': arc.get('aria-label', ''), 'art': 'assets/img/layjou-console-arcade.png',
                  'games': [{'href': a['href'], 'img': a.img['src'], 'label': text(a)} for a in arc.select('li a')],
                  'btn': text(btn), 'btn_href': btn['href']}
        arcade['art'] = re.sub(r'assets/.*', '', arcade['games'][0]['img']) + 'assets/img/layjou-console-arcade.png'

    all_games = [g for grp in groups for g in grp['games']]
    pick = ['robot-labyrinthes', 'marche-nombres', 'orchestre', 'astronaute', 'pizzeria-fractions', 'animaux-sons']
    floats = [next((g for g in all_games if p in g['img']), all_games[i]) for i, p in enumerate(pick)]

    dialog = soup.select_one('dialog.s-install')
    pool = soup.select_one('#s-shots-pool')

    return {
        'ui': ui, 'stats_label': ui['stats'], 'icons': ICONS, 'floats': floats,
        'ring': '  ✱  '.join(f['title'] for f in features['list']) + '  ✱  ',
        'hero': {'tag': text(tag), 'h1a': text(h1), 'h1b': h1b, 'lead': text(hero.select_one('.s-lead')),
                 'stores': inner(stores), 'note': text(hero.select_one('.s-app-note')),
                 'bubble': text(hero.select_one('.s-app-bubble')), 'mascot_src': mascot['src'], 'mascot_alt': mascot.get('alt', ''),
                 'social': inner(social), 'social_label': social.get('aria-label', '')},
        'stats': stats, 'shots': str(shots) + (str(pool) if pool else ''), 'features': features, 'cartoon': cartoon,
        'cols': cols, 'offers': offers, 'cta': cta, 'arcade': arcade, 'dialog': str(dialog) if dialog else '',
    }


def build_home(soup: BeautifulSoup, lang: str, env: Environment):
    ctx = home_context(soup, lang)
    html = env.get_template('home.html.j2').render(**ctx)
    soup.select_one('main#contenu').replace_with(frag(html))
    soup.body['class'] = ['s-home', 'lj-home']
    # Les captures tournantes restent pilotées par js/shots-site.js (même structure de liste).


# ---------------------------------------------------------------- assemblage

def main():
    if DIST.exists():
        shutil.rmtree(DIST)
    shutil.copytree(SRC, DIST)
    shutil.copytree(THEME, DIST / 'theme')
    env = Environment(loader=FileSystemLoader(TPL), autoescape=True, trim_blocks=False)
    count = 0
    for page in sorted(DIST.rglob('*.html')):
        rel = page.relative_to(DIST).as_posix()
        if rel in SKIP:
            continue
        soup = soup_of(page)
        lang = (soup.html.get('lang') or 'fr')[:2]
        base = build_shell(soup, lang)
        if base is None:
            continue
        home = rel in ('index.html', 'en/index.html', 'es/index.html')
        if home:
            build_home(soup, lang, env)
        add_theme_assets(soup, '../' * rel.count('/'), home)
        page.write_text('<!doctype html>\n' + str(soup).replace('<!DOCTYPE html>', '').replace('<!doctype html>', '').lstrip(), encoding='utf-8')
        count += 1
    print(f'{count} pages construites dans {DIST}')


if __name__ == '__main__':
    main()
