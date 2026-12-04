/* Layjou — chorégraphie de la page d'accueil. Dépend de motion.js (chargé avant, même ordre "defer"). */
(() => {
  'use strict';
  const root = document.documentElement;
  const LJ = window.LJ || {};
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* Navigation des collections : utile même sans animation. */
  const colLinks = [...document.querySelectorAll('.lj-cols-nav a')];
  const setActive = (key) => colLinks.forEach((a) => {
    const on = a.dataset.col === key;
    a.classList.toggle('is-active', on);
    if (on && a.parentElement.parentElement.scrollWidth > a.parentElement.parentElement.clientWidth) {
      a.parentElement.parentElement.parentElement.scrollTo({ left: a.offsetLeft - 20, behavior: still ? 'auto' : 'smooth' });
    }
  });

  if (typeof gsap === 'undefined' || still) {
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setActive(e.target.dataset.col)), { rootMargin: '-40% 0px -55% 0px' });
      document.querySelectorAll('.lj-col').forEach((c) => io.observe(c));
    }
    return;
  }
  const mm = gsap.matchMedia();

  /* ---------- Héros : entrée ---------- */
  const title = document.querySelector('.lj-hero-title');
  const tl = gsap.timeline({ delay: root.dataset.entered ? 0.45 : 0.15 });
  if (window.SplitText && title) {
    SplitText.create(title, {
      type: 'chars,words,lines', linesClass: 'lj-line', mask: 'lines', autoSplit: true,
      onSplit: (self) => {
        title.classList.add('lj-split-ready');
        return gsap.from(self.chars, { yPercent: 120, rotate: 12, duration: 1.3, stagger: 0.022, ease: 'expo.out', delay: tl.delay() });
      },
    });
  } else if (title) { gsap.set(title, { opacity: 1 }); }
  tl.from('.lj-shape', { scale: 0, rotate: -90, duration: 1.4, stagger: 0.07, ease: 'elastic.out(1, .6)' }, 0.1)
    .from('.lj-float', { scale: 0.3, opacity: 0, y: 80, duration: 1.2, stagger: 0.08, ease: 'back.out(1.6)' }, 0.35)
    .fromTo('.lj-mascot', { opacity: 0, y: 160, rotate: -16, scale: 0.7 }, { opacity: 1, y: 0, rotate: 0, scale: 1, duration: 1.4, ease: 'elastic.out(1, .55)' }, 0.3)
    .from('.lj-ring', { scale: 0.4, opacity: 0, duration: 1.3 }, 0.4)
    .fromTo('.lj-bubble', { opacity: 0, scale: 0, rotate: -40 }, { opacity: 1, scale: 1, rotate: -8, duration: 0.9, ease: 'back.out(2.4)' }, 0.95)
    .fromTo('[data-hero-in]', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1, stagger: 0.08 }, 0.5)
    .from('.lj-hero-social a', { scale: 0, duration: 0.7, stagger: 0.06, ease: 'back.out(2)' }, 1);

  /* La mascotte flotte, puis suit le pointeur ; la bulle répond. */
  gsap.to('.lj-mascot', { y: -14, duration: 2.2, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.8 });
  const art = document.querySelector('.lj-hero-art');
  if (fine && art) {
    const rx = gsap.quickTo(art, 'rotationY', { duration: 1, ease: 'power3' });
    const ry = gsap.quickTo(art, 'rotationX', { duration: 1, ease: 'power3' });
    const depthEls = [...document.querySelectorAll('.lj-hero [data-depth]')].map((el) => ({
      d: Number(el.dataset.depth), x: gsap.quickTo(el, 'x', { duration: 1.2, ease: 'power3' }), y: gsap.quickTo(el, 'y', { duration: 1.2, ease: 'power3' }),
    }));
    gsap.set(art, { transformPerspective: 900 });
    document.querySelector('.lj-hero').addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - 0.5; const ny = e.clientY / innerHeight - 0.5;
      rx(nx * 18); ry(-ny * 12);
      depthEls.forEach((o) => { o.x(nx * 60 * o.d); o.y(ny * 40 * o.d); });
    });
    const bubble = document.querySelector('.lj-bubble');
    document.querySelector('.lj-mascot')?.addEventListener('pointerenter', () => {
      gsap.fromTo(bubble, { scale: 0.7, rotate: -20 }, { scale: 1, rotate: -8, duration: 0.8, ease: 'elastic.out(1.2, .4)' });
    });
  }

  /* Au défilement : le décor s'éparpille, le titre s'éloigne. */
  gsap.timeline({ scrollTrigger: { trigger: '.lj-hero', start: 'top top', end: 'bottom top', scrub: 1 } })
    .to('.lj-hero-shapes', { yPercent: 30, ease: 'none' }, 0)
    .to('.lj-float', { y: (i) => -120 - i * 40, rotate: (i) => (i % 2 ? 20 : -20), ease: 'none' }, 0)
    .to('.lj-hero-art', { yPercent: 18, scale: 0.9, ease: 'none' }, 0)
    .to('.lj-hero-title', { yPercent: -20, ease: 'none' }, 0);

  /* ---------- Titres de section ---------- */
  document.querySelectorAll('[data-split]').forEach((h) => LJ.splitLines?.(h, { stagger: 0.06 }));
  gsap.utils.toArray('[data-reveal]').forEach((el) => gsap.fromTo(el, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1.1, scrollTrigger: { trigger: el, start: 'top 90%', once: true } }));
  gsap.utils.toArray('.lj-kicker').forEach((k) => gsap.from(k.children.length ? [k, k.querySelector('span')] : k, {
    scale: 0, rotate: -180, duration: 1.2, ease: 'back.out(1.8)', scrollTrigger: { trigger: k, start: 'top 90%', once: true },
  }));

  /* ---------- Chiffres ---------- */
  document.querySelectorAll('[data-count]').forEach((el) => {
    const end = parseInt(el.dataset.count, 10);
    if (Number.isNaN(end)) return;
    const o = { v: 0 };
    el.textContent = '0';
    gsap.to(o, { v: end, duration: 2, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%', once: true },
      onUpdate: () => { el.textContent = String(Math.round(o.v)); } });
  });
  gsap.from('.lj-stats-list li', { y: 80, opacity: 0, stagger: 0.1, duration: 1.2, scrollTrigger: { trigger: '.lj-stats', start: 'top 75%', once: true } });

  /* Bandeau défilant : avance tout seul, accélère et s'incline avec la vitesse du défilement. */
  const track = document.querySelector('.lj-marquee-track');
  if (track) {
    const loop = gsap.to(track, { xPercent: -50, ease: 'none', duration: 30, repeat: -1 });
    const skew = gsap.quickTo(track, 'skewX', { duration: 0.5, ease: 'power3' });
    ScrollTrigger.create({ trigger: '.lj-stats', start: 'top bottom', end: 'bottom top', onUpdate: (self) => {
      const v = self.getVelocity();
      loop.timeScale(gsap.utils.clamp(-6, 6, 1 + v / 300) || 1);
      skew(gsap.utils.clamp(-12, 12, -v / 200));
    } });
    ScrollTrigger.addEventListener('scrollEnd', () => { gsap.to(loop, { timeScale: 1, duration: 0.8 }); skew(0); });
  }

  /* ---------- Téléphones en éventail ---------- */
  mm.add('(min-width: 761px)', () => {
    const phones = gsap.utils.toArray('.lj-shots .s-shots > li');
    if (!phones.length) return;
    const mid = (phones.length - 1) / 2;
    gsap.timeline({ scrollTrigger: { trigger: '.lj-shots', start: 'top top', end: '+=120%', scrub: 1, pin: '.lj-shots-pin', anticipatePin: 1 } })
      .from(phones, {
        x: (i, el) => (window.innerWidth / 2 - (el.getBoundingClientRect().left + el.offsetWidth / 2)),
        rotate: (i) => (i - mid) * 14, y: (i) => Math.abs(i - mid) * 60 + 80, scale: 0.8, ease: 'power2.inOut', stagger: 0.02,
      })
      .from('.lj-shots figcaption', { opacity: 0, y: 30, stagger: 0.05 }, '-=.3');
  });

  /* ---------- Engagements : cartes qui s'empilent ---------- */
  const cards = gsap.utils.toArray('.lj-feature');
  cards.forEach((card, i) => {
    const inner = card.querySelector('.lj-feature-in');
    gsap.from(inner, { y: 120, rotate: i % 2 ? 4 : -4, duration: 1.2, scrollTrigger: { trigger: card, start: 'top 95%', once: true } });
    const paths = card.querySelectorAll('.lj-draw');
    paths.forEach((p) => { const l = p.getTotalLength(); gsap.set(p, { strokeDasharray: l, strokeDashoffset: l }); });
    gsap.to(paths, { strokeDashoffset: 0, duration: 1.4, stagger: 0.18, ease: 'power2.inOut', scrollTrigger: { trigger: card, start: 'top 75%', once: true } });
    if (i < cards.length - 1) {
      gsap.to(inner, { scale: 0.92, rotate: i % 2 ? 1.5 : -1.5, ease: 'none',
        scrollTrigger: { trigger: cards[i + 1], start: 'top bottom', end: 'top 30%', scrub: true } });
    }
  });

  /* ---------- Bobine du dessin animé ---------- */
  const reel = document.querySelector('.lj-reel');
  const reelTrack = document.querySelector('.lj-reel-track');
  if (reel && reelTrack) {
    gsap.from('.lj-ep', { x: 300, opacity: 0, rotate: 6, stagger: 0.08, duration: 1.3, scrollTrigger: { trigger: reel, start: 'top 85%', once: true } });
    const bounds = () => ({ minX: Math.min(0, reel.clientWidth - reelTrack.scrollWidth), maxX: 0 });
    if (window.Draggable) {
      gsap.registerPlugin(Draggable, ...(window.InertiaPlugin ? [InertiaPlugin] : []));
      let moved = false;
      const tilt = gsap.quickTo('.lj-ep', 'rotate', { duration: 0.6, ease: 'power3' });
      const [drag] = Draggable.create(reelTrack, {
        type: 'x', bounds: bounds(), inertia: !!window.InertiaPlugin, edgeResistance: 0.85, dragClickables: true, allowContextMenu: true,
        onPress() { moved = false; },
        onDrag() { moved = true; tilt(gsap.utils.clamp(-6, 6, this.deltaX * 0.4)); },
        onThrowUpdate() { tilt(0); }, onRelease() { tilt(0); },
      });
      reelTrack.addEventListener('click', (e) => { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
      addEventListener('resize', () => drag.applyBounds(bounds()));
      // Au défilement, la bobine glisse un peu d'elle-même pour inviter au geste.
      gsap.fromTo(reelTrack, { x: 0 }, { x: () => Math.max(bounds().minX, -160), ease: 'none',
        scrollTrigger: { trigger: reel, start: 'top bottom', end: 'bottom top', scrub: 1, onUpdate: () => drag.update() } });
    }
  }

  /* ---------- Collections : index collant, couleur de fond qui suit ---------- */
  const colsSec = document.querySelector('.lj-cols');
  gsap.utils.toArray('.lj-col').forEach((col) => {
    ScrollTrigger.create({ trigger: col, start: 'top 55%', end: 'bottom 55%',
      onToggle: (self) => { if (self.isActive) { setActive(col.dataset.col); colsSec.style.backgroundColor = `color-mix(in srgb, ${getComputedStyle(col).getPropertyValue('--c')} 14%, var(--paper))`; } } });
    gsap.from(col.querySelectorAll('.lj-game'), { y: 70, opacity: 0, rotate: () => gsap.utils.random(-3, 3), stagger: 0.06, duration: 1.1,
      scrollTrigger: { trigger: col, start: 'top 80%', once: true } });
    const h = col.querySelector('.lj-col-head h3 span');
    if (h) gsap.fromTo(h, { backgroundSize: '0% .3em' }, { backgroundSize: '100% .3em', duration: 1.2, ease: 'power3.inOut', scrollTrigger: { trigger: col, start: 'top 75%', once: true } });
  });
  ScrollTrigger.create({ trigger: colsSec, start: 'top 40%', end: 'bottom 40%', onLeave: () => { colsSec.style.backgroundColor = ''; }, onLeaveBack: () => { colsSec.style.backgroundColor = ''; } });

  /* ---------- Offres ---------- */
  gsap.from('.lj-offer', { y: 100, rotate: (i) => (i ? 4 : -4), opacity: 0, stagger: 0.15, duration: 1.3, scrollTrigger: { trigger: '.lj-offer-grid', start: 'top 80%', once: true } });
  const strike = document.querySelector('.lj-offer-price s');
  if (strike) {
    gsap.fromTo(strike, { '--strike': 0 }, { '--strike': 1, duration: 0.9, ease: 'power3.inOut', delay: 0.6, scrollTrigger: { trigger: strike, start: 'top 85%', once: true } });
    gsap.from('.lj-offer-price em', { scale: 0, rotate: -30, duration: 1, ease: 'elastic.out(1, .5)', delay: 1.3, scrollTrigger: { trigger: strike, start: 'top 85%', once: true } });
  }
  gsap.from('.lj-offer-badge', { scale: 0, rotate: -60, duration: 1.1, ease: 'back.out(2)', delay: 0.8, scrollTrigger: { trigger: '.lj-offer-grid', start: 'top 80%', once: true } });

  /* ---------- Appel final : le disque rose s'ouvre, la mascotte saute ---------- */
  gsap.fromTo('.lj-cta-bg', { clipPath: 'circle(8% at 50% 50%)' }, { clipPath: 'circle(75% at 50% 50%)', ease: 'none',
    scrollTrigger: { trigger: '.lj-cta', start: 'top bottom', end: 'center center', scrub: 1 } });
  gsap.from('.lj-cta-mascot', { y: 260, rotate: -25, duration: 1.6, ease: 'elastic.out(1, .5)', scrollTrigger: { trigger: '.lj-cta', start: 'top 55%', once: true } });
  const ctaTitle = document.querySelector('.lj-cta h2');
  if (window.SplitText && ctaTitle) {
    SplitText.create(ctaTitle, { type: 'words,chars', autoSplit: true, onSplit: (self) => gsap.from(self.chars, {
      y: -140, opacity: 0, rotate: () => gsap.utils.random(-40, 40), stagger: 0.04, duration: 1.4, ease: 'bounce.out',
      scrollTrigger: { trigger: ctaTitle, start: 'top 80%', once: true } }) });
  }
  gsap.from('.lj-cta p, .lj-cta .lj-stores', { y: 30, opacity: 0, stagger: 0.1, duration: 1, scrollTrigger: { trigger: ctaTitle, start: 'top 75%', once: true } });

  /* ---------- Arcade ---------- */
  gsap.from('.lj-arcade-art', { scale: 0.5, rotate: -20, opacity: 0, duration: 1.4, ease: 'elastic.out(1, .6)', scrollTrigger: { trigger: '.lj-arcade', start: 'top 80%', once: true } });
  gsap.from('.lj-arcade-list li', { y: 90, opacity: 0, rotate: (i) => (i % 2 ? 15 : -15), stagger: 0.07, duration: 1.2, ease: 'back.out(1.7)',
    scrollTrigger: { trigger: '.lj-arcade-list', start: 'top 90%', once: true } });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
