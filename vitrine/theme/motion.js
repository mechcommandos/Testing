/* Layjou — couche de mouvement commune à toutes les pages publiques.
   Défilement doux (Lenis), apparitions au défilement (GSAP ScrollTrigger + SplitText), curseur, boutons aimantés,
   menu plein écran, transitions entre pages. Rien de tout ça ne tourne si le visiteur a demandé moins de mouvement :
   la page reste alors entièrement lisible et utilisable. */
(() => {
  'use strict';
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = typeof window.gsap !== 'undefined';
  const LJ = (window.LJ = window.LJ || {});

  /* ---------- Menu plein écran ---------- */
  const burger = document.querySelector('.lj-burger');
  const menu = document.getElementById('lj-menu');
  const setMenu = (open) => {
    if (!burger || !menu) return;
    burger.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
    menu.inert = !open;
    root.classList.toggle('lj-menu-open', open);
    if (LJ.lenis) open ? LJ.lenis.stop() : LJ.lenis.start();
    else document.body.style.overflow = open ? 'hidden' : '';
    if (open) menu.querySelector('.lj-menu-nav a')?.focus({ preventScroll: true });
  };
  if (burger && menu) {
    menu.inert = true;
    menu.querySelectorAll('.lj-menu-nav a').forEach((a, i) => { a.style.transitionDelay = `${0.12 + i * 0.05}s`; });
    burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); burger.focus(); } });
  }

  /* ---------- En-tête : fond au défilement, masqué en descendant ---------- */
  const header = document.querySelector('.lj-header');
  let lastY = 0;
  const onScroll = (y) => {
    if (!header) return;
    header.classList.toggle('is-scrolled', y > 24);
    const down = y > lastY && y > 320 && !root.classList.contains('lj-menu-open');
    header.classList.toggle('is-hidden', down);
    lastY = y;
  };
  addEventListener('scroll', () => onScroll(scrollY), { passive: true });
  onScroll(scrollY);

  /* ---------- Transitions entre pages ---------- */
  const curtain = document.querySelector('.lj-curtain');
  const KEY = 'lj-curtain';
  const internal = (a) => {
    if (!a || a.target || a.hasAttribute('download') || a.dataset.noTransition !== undefined) return false;
    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return false;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return false;
    if (url.pathname === location.pathname && url.search === location.search) return false;
    return true;
  };
  if (curtain && hasGsap && !still) {
    const bars = curtain.querySelectorAll('i');
    const logo = curtain.querySelector('img');
    const leave = () => {
      if (!root.classList.contains('lj-entering')) return;
      gsap.set(curtain, { visibility: 'visible' });
      gsap.set(bars, { scaleY: 1, transformOrigin: 'top' });
      gsap.set(logo, { opacity: 1 });
      root.classList.remove('lj-entering');
      gsap.timeline({ onComplete: () => gsap.set(curtain, { visibility: 'hidden' }) })
        .to(logo, { opacity: 0, scale: .8, duration: .25, ease: 'power2.in' })
        .to([...bars].reverse(), { scaleY: 0, duration: .7, ease: 'expo.inOut', stagger: .08 }, '<.05');
    };
    leave();
    addEventListener('pageshow', (e) => { if (e.persisted) { gsap.set(bars, { scaleY: 0 }); gsap.set(curtain, { visibility: 'hidden' }); } });
    document.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest('a');
      if (!internal(a)) return;
      e.preventDefault();
      try { sessionStorage.setItem(KEY, '1'); } catch { /* sans stockage : pas de rideau à l'arrivée */ }
      gsap.set(curtain, { visibility: 'visible' });
      gsap.set(bars, { transformOrigin: 'bottom' });
      gsap.timeline({ onComplete: () => { location.href = a.href; } })
        .fromTo(bars, { scaleY: 0 }, { scaleY: 1, duration: .6, ease: 'expo.inOut', stagger: .08 })
        .fromTo(logo, { opacity: 0, scale: .6, rotate: -12 }, { opacity: 1, scale: 1, rotate: 0, duration: .35, ease: 'back.out(2)' }, '-=.2');
    });
  } else {
    root.classList.remove('lj-entering');
  }

  if (!hasGsap || still) { root.classList.remove('lj-motion'); LJ.ready = true; return; }

  gsap.registerPlugin(ScrollTrigger, ...(window.SplitText ? [SplitText] : []), ...(window.CustomEase ? [CustomEase] : []));
  if (window.CustomEase) CustomEase.create('lj', 'M0,0 C0.16,1 0.3,1 1,1');
  gsap.defaults({ ease: 'expo.out', duration: 1.1 });

  /* ---------- Défilement doux ---------- */
  if (window.Lenis) {
    const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true });
    LJ.lenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    lenis.on('scroll', (e) => onScroll(e.scroll));
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || a.getAttribute('href').length < 2) return;
      const target = document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: -100, duration: 1.4 });
      history.replaceState(null, '', a.getAttribute('href'));
    });
  }

  /* ---------- Curseur ---------- */
  const cursor = document.querySelector('.lj-cursor');
  if (cursor && fine) {
    const dot = cursor.querySelector('.lj-cursor-dot');
    const ring = cursor.querySelector('.lj-cursor-ring');
    const label = ring.querySelector('span');
    const xd = gsap.quickTo(dot, 'x', { duration: .15, ease: 'power3' });
    const yd = gsap.quickTo(dot, 'y', { duration: .15, ease: 'power3' });
    const xr = gsap.quickTo(ring, 'x', { duration: .55, ease: 'power3' });
    const yr = gsap.quickTo(ring, 'y', { duration: .55, ease: 'power3' });
    addEventListener('pointermove', (e) => { xd(e.clientX); yd(e.clientY); xr(e.clientX); yr(e.clientY); cursor.classList.remove('is-hidden'); }, { passive: true });
    document.addEventListener('pointerleave', () => cursor.classList.add('is-hidden'));
    document.addEventListener('pointerover', (e) => {
      const lab = e.target.closest('[data-cursor]');
      const link = e.target.closest('a, button, summary, label, [role="button"]');
      cursor.classList.toggle('has-label', !!lab);
      cursor.classList.toggle('is-link', !!link && !lab);
      if (lab) label.textContent = lab.dataset.cursor;
    });
  }

  /* ---------- Boutons aimantés ---------- */
  if (fine) {
    document.querySelectorAll('[data-magnetic], .s-btn, .lj-foot-social a').forEach((el) => {
      const strength = Number(el.dataset.magnetic) || 0.3;
      const x = gsap.quickTo(el, 'x', { duration: .8, ease: 'elastic.out(1, .4)' });
      const y = gsap.quickTo(el, 'y', { duration: .8, ease: 'elastic.out(1, .4)' });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        x((e.clientX - r.left - r.width / 2) * strength);
        y((e.clientY - r.top - r.height / 2) * strength);
      });
      el.addEventListener('pointerleave', () => { x(0); y(0); });
    });
  }

  /* ---------- Titres découpés en lignes ---------- */
  LJ.splitLines = (el, opts = {}) => {
    if (!window.SplitText || !el) return null;
    const split = SplitText.create(el, { type: 'lines,words', linesClass: 'lj-line', autoSplit: true, mask: 'lines',
      onSplit: (self) => gsap.from(self.words, {
        yPercent: 110, rotate: 4, duration: 1.2, stagger: opts.stagger ?? 0.04, delay: opts.delay ?? 0, ease: 'expo.out',
        scrollTrigger: opts.scroll === false ? undefined : { trigger: el, start: 'top 88%', once: true },
      }) });
    el.classList.add('lj-split-ready');
    return split;
  };

  /* ---------- Pages intérieures : apparitions ---------- */
  const isHome = document.body.classList.contains('lj-home');
  if (!isHome) {
    const main = document.querySelector('main');
    const h1 = main?.querySelector('h1');
    if (h1) LJ.splitLines(h1, { scroll: false, delay: root.dataset.entered ? 0.35 : 0.15 });
    main?.querySelectorAll('h2').forEach((h) => LJ.splitLines(h));
    const fade = main ? main.querySelectorAll('.s-crumbs, .s-lead, .s-meta, .s-actions, .s-small, section > p, section > h3, .s-game-img, .s-doc-mascot, .s-about-mascots, .s-contact-mascot, .s-arcade-mascot, .s-share, form.s-card, .s-note') : [];
    gsap.set(fade, { opacity: 0, y: 28 });
    ScrollTrigger.batch(fade, { start: 'top 92%', once: true, onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, stagger: .07, duration: 1 }) });
    const items = main ? main.querySelectorAll('.s-card, section > ul:not([class]) > li, section > ol:not([class]) > li, .s-article li, .s-links li, .s-arcade-game, .s-doc-pager a') : [];
    gsap.set(items, { opacity: 0, y: 50, rotate: () => gsap.utils.random(-2, 2) });
    ScrollTrigger.batch(items, { start: 'top 94%', once: true, onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, rotate: 0, stagger: .08, duration: 1.1 }) });
    const img = main?.querySelector('.s-game-img');
    if (img) gsap.fromTo(img, { rotate: 6, scale: .92 }, { rotate: -2, scale: 1, ease: 'none', scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom top', scrub: 1 } });
  }

  /* ---------- Cartes : légère inclinaison en 3D sous le pointeur ---------- */
  if (fine) {
    document.querySelectorAll('.s-card, [data-tilt]').forEach((card) => {
      gsap.set(card, { transformPerspective: 900 });
      const rx = gsap.quickTo(card, 'rotationX', { duration: .6, ease: 'power3' });
      const ry = gsap.quickTo(card, 'rotationY', { duration: .6, ease: 'power3' });
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        ry(((e.clientX - r.left) / r.width - .5) * 8);
        rx(-((e.clientY - r.top) / r.height - .5) * 8);
      });
      card.addEventListener('pointerleave', () => { rx(0); ry(0); });
    });
  }

  /* ---------- Pied de page : le grand mot rebondit ---------- */
  const word = document.querySelector('.lj-foot-word');
  if (word) {
    const letters = word.querySelectorAll('span');
    gsap.from(letters, { y: 160, opacity: 0, rotate: 20, transformOrigin: '50% 100%', stagger: .06, duration: 1.4, ease: 'elastic.out(1, .55)',
      scrollTrigger: { trigger: word, start: 'top 95%', once: true } });
    letters.forEach((l) => l.addEventListener('pointerenter', () => {
      gsap.fromTo(l, { y: 0 }, { y: -40, duration: .35, ease: 'power2.out', yoyo: true, repeat: 1 });
    }));
  }

  /* Les images qui arrivent tard changent la hauteur de page : on recalcule. */
  addEventListener('load', () => ScrollTrigger.refresh());
  LJ.ready = true;
})();
