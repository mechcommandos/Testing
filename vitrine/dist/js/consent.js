// Mesure d'audience (Google Tag Manager) avec accord préalable.
// Rien n'est chargé ni déposé tant que le visiteur n'a pas cliqué sur « Accepter ». Le choix est gardé 6 mois sur
// l'appareil (localStorage « layjou-consent »), puis redemandé. « Refuser » est aussi simple qu'« Accepter ».
// Sur le site vitrine, Google Ads mesure les campagnes si le visiteur l’accepte. La personnalisation reste désactivée.
// Un élément [data-consent-open] (page Cookies) rouvre le choix.
// À part, sans cookie ni accord nécessaire : un signal de visite interne (page vue, plateforme), compté côté serveur
// sous forme d'empreinte quotidienne, jamais envoyé dans les applications des stores.
(() => {
  // Applications des stores (Android, iOS) : jamais de mesure d'audience (applications pour enfants : règles d'Apple
  // et du programme Familles de Google). Même détection que js/core/native.js.
  try {
    if (/Layjou(?:IOS|Android)\//.test(navigator.userAgent)) return;
    if (document.referrer.indexOf('android-app://com.layjou.games') === 0) sessionStorage.setItem('layjou-twa', '1');
    if (sessionStorage.getItem('layjou-twa') === '1') return;
  } catch { /* stockage indisponible : site */ }
  const GTM_ID = 'GTM-KZ7FKVDT';
  const ADS_ID = 'AW-18602297563';
  const script = document.currentScript;
  const path = location.pathname;
  const isGame = /\/app(?:\.html)?\/?$/.test(path);
  // Ces écrans réutilisent le consentement enregistré dans la vitrine.
  const NO_BANNER = script?.dataset.banner === 'off' || isGame
    || /\/(?:espace-parent|parent-area|area-padres)(?:\.html)?\/?$/.test(path);
  const ADS_ON_SITE = !NO_BANNER && !/\/dashboard\.html\/?$/.test(path);
  // Racine du site, déduite de l'adresse de ce script (…/js/consent.js), sur toutes les pages et dans l'application.
  const BASE = (document.currentScript?.src || `${location.origin}/js/consent.js`).replace(/js\/consent\.js.*$/, '');
  // Mesure interne sans cookie (espace admin), indépendante de Google et du choix ci-dessous : une visite par page.
  try {
    let page = location.pathname.slice(new URL(BASE).pathname.length).replace(/(index)?\.html$/, '').replace(/\/+$/, '');
    page = page.toLowerCase().replace(/[^a-z0-9/-]/g, '').replace(/\//g, '-').slice(0, 40) || 'accueil';
    if (document.querySelector('meta[name="layjou-page"]')) page = document.querySelector('meta[name="layjou-page"]').content;
    // L'application enregistre déjà sa visite interne dans app.js.
    if (!isGame && /^[a-z0-9-]{1,40}$/.test(page) && typeof fetch === 'function') {
      fetch(`${BASE}api/analytics/event`, {
        method: 'POST', keepalive: true, credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-Layjou': '1' },
        body: JSON.stringify({ type: 'visit', page, platform: 'web' }),
      }).catch(() => {});
    }
  } catch { /* mesure facultative */ }
  const KEY = 'layjou-consent';
  const MAX_AGE = 183 * 24 * 3600 * 1000;
  const lang = (document.documentElement.lang || 'fr').slice(0, 2);
  const translations = {
    fr: { audience: 'Google Analytics mesure la fréquentation du site.', ads: 'Google Ads mesure l’efficacité de nos campagnes. Aucune publicité personnalisée.', accept: 'Accepter', both: 'Tout accepter', only: 'Audience uniquement', refuse: 'Tout refuser', more: 'En savoir plus', aria: 'Choix des cookies' },
    en: { audience: 'Google Analytics measures website traffic.', ads: 'Google Ads measures how our campaigns perform. No personalized ads.', accept: 'Accept', both: 'Accept all', only: 'Analytics only', refuse: 'Decline all', more: 'Learn more', aria: 'Cookie choices' },
    es: { audience: 'Google Analytics mide las visitas al sitio.', ads: 'Google Ads mide la eficacia de nuestras campañas. Sin anuncios personalizados.', accept: 'Aceptar', both: 'Aceptar todo', only: 'Solo audiencia', refuse: 'Rechazar todo', more: 'Más información', aria: 'Opciones de cookies' },
  };
  const t = translations[lang] ?? translations.fr;
  const read = () => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || 'null');
      return v && Date.now() - v.at < MAX_AGE ? v : null;
    } catch { return null; }
  };
  const save = (choice, ads) => { try { localStorage.setItem(KEY, JSON.stringify({ choice, ads, at: Date.now() })); } catch { /* choix pour cette visite seulement */ } };

  let loaded = false;
  let adsLoaded = false;
  function loadGtm() {
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    if (NO_BANNER) {
      // Les paramètres et fragments peuvent contenir des informations de navigation ou de connexion.
      window.gtag('set', { page_location: location.origin + path, page_referrer: '' });
    }
    window.gtag('js', new Date());
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const s = document.createElement('script');
    s.async = true;
    s.referrerPolicy = 'no-referrer';
    s.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
    document.head.append(s);
  }

  function loadAds() {
    if (!ADS_ON_SITE || adsLoaded) return;
    adsLoaded = true;
    window.gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'denied' });
    window.gtag('config', ADS_ID, { allow_ad_personalization_signals: false });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + ADS_ID;
    document.head.append(script);
  }

  /** Efface les cookies de mesure refusés, sur le domaine courant et le domaine parent. */
  function clearCookies(keepAnalytics) {
    const host = location.hostname;
    const domains = ['', host, `.${host}`, `.${host.split('.').slice(-2).join('.')}`];
    for (const c of document.cookie.split(';')) {
      const name = c.split('=')[0].trim();
      if (!/^_gcl/.test(name) && (keepAnalytics || !/^(_ga|_gid|_gat)/.test(name))) continue;
      for (const d of domains) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d ? `; domain=${d}` : ''}`;
    }
  }

  function style() {
    if (document.getElementById('consent-style')) return;
    const st = document.createElement('style');
    st.id = 'consent-style';
    st.textContent = '.cookie-consent{position:fixed;left:12px;right:12px;bottom:12px;z-index:60;max-width:640px;margin:0 auto;background:#fff;color:#23324d;border:1px solid #d8e1ec;border-radius:18px;box-shadow:0 10px 40px rgba(10,20,40,.25);padding:16px 18px;font:15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif}'
      + '.cookie-consent p{margin:0 0 12px}.cookie-consent a{color:#1a56b8}.cookie-consent-actions{display:flex;gap:10px;flex-wrap:wrap}'
      + '.cookie-consent button{flex:1 1 140px;min-height:44px;border-radius:12px;font:inherit;font-weight:700;cursor:pointer;border:2px solid #1a56b8}'
      + '.cookie-consent .c-yes{background:#1a56b8;color:#fff}.cookie-consent .c-no{background:#fff;color:#1a56b8}'
      + 'html[data-theme="dark"] .cookie-consent{background:#1f2733;color:#e8eef7;border-color:#323d4d}html[data-theme="dark"] .cookie-consent .c-no{background:transparent;color:#9cc2ff;border-color:#9cc2ff}html[data-theme="dark"] .cookie-consent a{color:#9cc2ff}';
    document.head.append(st);
  }

  function banner() {
    if (NO_BANNER || document.querySelector('.cookie-consent')) return;
    style();
    const cookiesUrl = BASE + ({ en: 'en/cookies/', es: 'es/cookies/' }[lang] ?? 'cookies/');
    const box = document.createElement('div');
    box.className = 'cookie-consent';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', t.aria);
    const p = document.createElement('p');
    p.textContent = t.audience + (ADS_ON_SITE ? ' ' + t.ads : '') + ' ';
    const a = document.createElement('a');
    a.href = cookiesUrl;
    a.textContent = t.more;
    p.append(a);
    const actions = document.createElement('div');
    actions.className = 'cookie-consent-actions';
    const no = document.createElement('button');
    no.type = 'button'; no.className = 'c-no'; no.textContent = t.refuse;
    const yes = document.createElement('button');
    yes.type = 'button'; yes.className = 'c-yes'; yes.textContent = ADS_ON_SITE ? t.both : t.accept;
    function choose(choice, ads) {
      save(choice, ads);
      box.remove();
      if (!ads) clearCookies(choice === 'granted');
      if ((loaded && choice === 'denied') || (adsLoaded && !ads)) {
        location.reload();
        return;
      }
      if (choice === 'granted') loadGtm();
      if (ads) loadAds();
    }
    no.addEventListener('click', () => choose('denied', false));
    yes.addEventListener('click', () => choose('granted', ADS_ON_SITE));
    actions.append(no);
    if (ADS_ON_SITE) {
      const analytics = document.createElement('button');
      analytics.type = 'button'; analytics.className = 'c-no'; analytics.textContent = t.only;
      analytics.addEventListener('click', () => choose('granted', false));
      actions.append(analytics);
    }
    actions.append(yes);
    box.append(p, actions);
    document.body.append(box);
  }

  const start = () => {
    const consent = read();
    if (consent?.choice === 'granted') {
      loadGtm();
      if (consent.ads === true) loadAds();
    }
    if (!NO_BANNER && (consent?.choice == null || (ADS_ON_SITE && consent.choice === 'granted' && typeof consent.ads !== 'boolean'))) banner();
    if (NO_BANNER) return;
    document.addEventListener('click', (e) => {
      if (!e.target.closest?.('[data-consent-open], a[href$="#gerer-cookies"]')) return;
      e.preventDefault();
      banner();
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
