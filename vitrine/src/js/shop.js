// Boutique du site vitrine : catalogue, filtres par catégorie, panier (stocké sur l'appareil) et paiement Paddle.
// Les commandes ne sont enregistrées que par le webhook signé de Paddle (serveur), jamais par cette page.
const root = document.getElementById('shop');
const lang = ['fr', 'en', 'es'].includes(root?.dataset.lang) ? root.dataset.lang : 'fr';
const CART_KEY = 'layjou-shop-cart';
const MAX_QTY = 10;

const T = {
  fr: {
    all: 'Tout', cats: { vetements: 'Vêtements enfants', mascottes: 'Mascottes', jouets: 'Jouets en bois' },
    badges: { nouveau: 'Nouveau', 'coup-de-coeur': 'Coup de cœur', 'best-seller': 'Best-seller', 'petit-prix': 'Petit prix' },
    add: 'Ajouter au panier', added: 'Ajouté au panier', soldout: 'Épuisé', cart: 'Panier', close: 'Fermer',
    empty: 'Votre panier est vide.', total: 'Total', remove: 'Retirer', less: 'Un de moins', more: 'Un de plus',
    pay: 'Payer', notOpen: 'Le paiement sera possible à l’ouverture de la boutique, d’ici un mois. Votre panier reste enregistré sur cet appareil.',
    noPrice: 'Un article n’a pas encore de prix de paiement : le paiement est indisponible pour le moment.',
    error: 'La boutique ne répond pas. Réessayez dans un instant.', payError: 'Le paiement n’a pas pu s’ouvrir. Réessayez dans un instant.',
    thanks: 'Merci pour votre commande. Vous allez recevoir un e-mail de confirmation.', qty: 'Quantité', filter: 'Catégories',
    secure: 'Paiement sécurisé par Paddle', count: (n) => n > 1 ? `${n} articles` : `${n} article`,
    view: 'Voir le produit', size: 'Taille', chooseSize: 'Choisissez une taille avant d’ajouter au panier.', oneSize: 'Taille unique, réglable',
    zoomIn: 'Cliquez sur la photo pour zoomer, puis déplacez la souris ou le doigt.', zoomOut: 'Cliquez à nouveau pour dézoomer.',
    sizeGuide: 'Guide des tailles', age: 'Âge', height: 'Taille de l’enfant', years: (n) => `${n} ans`, inStock: 'En stock',
    category: 'Catégorie', availability: 'Disponibilité',
  },
  en: {
    all: 'All', cats: { vetements: 'Kids clothes', mascottes: 'Mascots', jouets: 'Wooden toys' },
    badges: { nouveau: 'New', 'coup-de-coeur': 'Favourite', 'best-seller': 'Best seller', 'petit-prix': 'Small price' },
    add: 'Add to cart', added: 'Added to cart', soldout: 'Sold out', cart: 'Cart', close: 'Close',
    empty: 'Your cart is empty.', total: 'Total', remove: 'Remove', less: 'One less', more: 'One more',
    pay: 'Pay', notOpen: 'Payment will be possible when the shop opens, within a month. Your cart stays saved on this device.',
    noPrice: 'An item has no payment price yet: payment is unavailable for now.',
    error: 'The shop is not responding. Please try again shortly.', payError: 'Payment could not open. Please try again shortly.',
    thanks: 'Thank you for your order. A confirmation email is on its way.', qty: 'Quantity', filter: 'Categories',
    secure: 'Secure payment by Paddle', count: (n) => n > 1 ? `${n} items` : `${n} item`,
    view: 'View product', size: 'Size', chooseSize: 'Choose a size before adding to cart.', oneSize: 'One size, adjustable',
    zoomIn: 'Click the photo to zoom, then move your mouse or finger.', zoomOut: 'Click again to zoom out.',
    sizeGuide: 'Size guide', age: 'Age', height: 'Child height', years: (n) => `${n} yrs`, inStock: 'In stock',
    category: 'Category', availability: 'Availability',
  },
  es: {
    all: 'Todo', cats: { vetements: 'Ropa infantil', mascottes: 'Mascotas', jouets: 'Juguetes de madera' },
    badges: { nouveau: 'Nuevo', 'coup-de-coeur': 'Favorito', 'best-seller': 'Más vendido', 'petit-prix': 'Precio mini' },
    add: 'Añadir al carrito', added: 'Añadido al carrito', soldout: 'Agotado', cart: 'Carrito', close: 'Cerrar',
    empty: 'Tu carrito está vacío.', total: 'Total', remove: 'Quitar', less: 'Uno menos', more: 'Uno más',
    pay: 'Pagar', notOpen: 'El pago será posible cuando abra la tienda, dentro de un mes. Tu carrito queda guardado en este dispositivo.',
    noPrice: 'Un artículo aún no tiene precio de pago: el pago no está disponible por ahora.',
    error: 'La tienda no responde. Inténtalo de nuevo en un momento.', payError: 'No se pudo abrir el pago. Inténtalo de nuevo en un momento.',
    thanks: 'Gracias por tu pedido. Recibirás un correo de confirmación.', qty: 'Cantidad', filter: 'Categorías',
    secure: 'Pago seguro con Paddle', count: (n) => n > 1 ? `${n} artículos` : `${n} artículo`,
    view: 'Ver el producto', size: 'Talla', chooseSize: 'Elige una talla antes de añadir al carrito.', oneSize: 'Talla única, ajustable',
    zoomIn: 'Haz clic en la foto para ampliar y mueve el ratón o el dedo.', zoomOut: 'Haz clic de nuevo para reducir.',
    sizeGuide: 'Guía de tallas', age: 'Edad', height: 'Altura del niño', years: (n) => `${n} años`, inStock: 'Disponible',
    category: 'Categoría', availability: 'Disponibilidad',
  },
}[lang];

const money = new Intl.NumberFormat({ fr: 'fr-FR', en: 'en-IE', es: 'es-ES' }[lang], { style: 'currency', currency: 'EUR' });
const fmt = (cents) => money.format(cents / 100);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const loc = (o) => (o && (o[lang] || o.fr)) || '';

// ---------- Visuels SVG : Jou, le robot de Layjou, sur chaque produit ----------
const K = { teal: '#1fb8c4', tealDark: '#139aa6', pink: '#ef5f95', white: '#fbfdff', visor: '#0f3a8a', iris: '#8fd3ff', wood: '#e5bb80', woodDark: '#c48c4c', mint: '#8fe0c6', navy: '#2f4f8f', sun: '#ffd25e' };
function jou(x, y, s = 1, { body = false, wave = false } = {}) {
  const b = body ? `<rect x="-22" y="20" width="44" height="34" rx="14" fill="${K.white}" stroke="#cddbea" stroke-width="3"/><circle cx="0" cy="37" r="6" fill="${K.pink}"/>`
    + (wave ? `<path d="M-22 30q-16-6-18-22M22 30q16-6 18-22" stroke="#cddbea" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="-40" cy="7" r="6" fill="${K.teal}"/><circle cx="40" cy="7" r="6" fill="${K.teal}"/>` : '') : '';
  return `<g transform="translate(${x} ${y}) scale(${s})">${b}`
    + `<path d="M0 -30v-10" stroke="${K.tealDark}" stroke-width="4" stroke-linecap="round"/><circle cx="0" cy="-42" r="6" fill="${K.pink}"/>`
    + `<rect x="-30" y="-30" width="60" height="52" rx="20" fill="${K.white}" stroke="#cddbea" stroke-width="3"/>`
    + `<rect x="-22" y="-20" width="44" height="28" rx="12" fill="${K.visor}"/>`
    + `<circle cx="-10" cy="-6" r="5.5" fill="${K.iris}"/><circle cx="10" cy="-6" r="5.5" fill="${K.iris}"/>`
    + `<path d="M-7 2q7 6 14 0" stroke="${K.iris}" stroke-width="3" fill="none" stroke-linecap="round"/>`
    + `<circle cx="-34" cy="-4" r="6" fill="${K.teal}"/><circle cx="34" cy="-4" r="6" fill="${K.teal}"/></g>`;
}
const tee = (fill, extra = '') => `<path d="M62 40l-36 20 14 30 16-8v84h88V82l16 8 14-30-36-20q-12 14-38 14T62 40z" fill="${fill}" stroke="rgba(0,0,0,.12)" stroke-width="3" stroke-linejoin="round"/>${extra}`;
const stars = '<g fill="#fff" opacity=".8"><circle cx="70" cy="140" r="3"/><circle cx="130" cy="150" r="3"/><circle cx="118" cy="98" r="2.5"/><circle cx="76" cy="104" r="2.5"/></g>';
const VIS = {
  tshirt: () => tee(K.pink, jou(100, 118, 0.75)),
  'tshirt-mint': () => tee(K.mint, jou(100, 118, 0.75)),
  hoodie: () => tee(K.teal, `<path d="M72 44q28 34 56 0" stroke="${K.tealDark}" stroke-width="8" fill="none"/><rect x="76" y="140" width="48" height="22" rx="8" fill="${K.tealDark}"/>${jou(100, 108, 0.6)}`),
  pyjama: () => tee(K.navy, stars + `<path d="M96 56v12M104 56v12" stroke="#fff" stroke-width="3"/>${jou(100, 120, 0.7)}`),
  pants: () => `<path d="M58 34h84l10 140h-38l-14-96-14 96H48z" fill="#5a7fc4" stroke="rgba(0,0,0,.12)" stroke-width="3" stroke-linejoin="round"/><rect x="58" y="34" width="84" height="14" fill="#4769ad"/>${jou(76, 104, 0.42)}`,
  cap: () => `<path d="M40 120q0-62 60-62t60 62z" fill="${K.pink}" stroke="rgba(0,0,0,.12)" stroke-width="3"/><path d="M100 120h82q-6 18-40 18h-42z" fill="#d9457d"/><circle cx="100" cy="56" r="7" fill="#d9457d"/>${jou(96, 98, 0.5)}`,
  plush: () => `<ellipse cx="100" cy="176" rx="54" ry="8" fill="rgba(0,0,0,.08)"/>${jou(100, 96, 1.35, { body: true })}`,
  'plush-big': () => `<ellipse cx="100" cy="182" rx="70" ry="8" fill="rgba(0,0,0,.08)"/>${jou(100, 92, 1.6, { body: true, wave: true })}`,
  figurine: () => `<ellipse cx="100" cy="170" rx="50" ry="12" fill="${K.teal}"/><ellipse cx="100" cy="166" rx="50" ry="12" fill="${K.tealDark}"/>${jou(100, 94, 1.15, { body: true, wave: true })}`,
  'figurine-set': () => `<rect x="20" y="160" width="160" height="14" rx="7" fill="${K.tealDark}"/>${jou(52, 118, 0.7, { body: true })}${jou(148, 118, 0.7, { body: true })}${jou(100, 96, 0.9, { body: true, wave: true })}`,
  keyring: () => `<circle cx="100" cy="36" r="20" fill="none" stroke="#9aa7b8" stroke-width="6"/><path d="M100 56v14" stroke="#9aa7b8" stroke-width="5"/>${jou(100, 120, 1.05)}`,
  puzzle: () => `<rect x="30" y="30" width="140" height="140" rx="10" fill="${K.wood}" stroke="${K.woodDark}" stroke-width="4"/><path d="M100 30v40q14 0 14 14t-14 14v72M30 100h40q0-14 14-14t14 14h72" stroke="${K.woodDark}" stroke-width="3" fill="none"/>${jou(100, 108, 1.1)}`,
  'puzzle-peg': () => `<rect x="24" y="40" width="152" height="120" rx="12" fill="${K.wood}" stroke="${K.woodDark}" stroke-width="4"/><circle cx="56" cy="74" r="16" fill="${K.woodDark}"/><rect x="40" y="112" width="34" height="30" rx="6" fill="${K.pink}"/><circle cx="57" cy="100" r="5" fill="#8a5a2b"/>${jou(126, 104, 0.95)}`,
  blocks: () => `<rect x="24" y="110" width="70" height="70" rx="8" fill="${K.wood}" stroke="${K.woodDark}" stroke-width="4"/><text x="59" y="160" text-anchor="middle" font-size="44" font-weight="800" font-family="system-ui" fill="${K.pink}">L</text><rect x="106" y="110" width="70" height="70" rx="8" fill="${K.wood}" stroke="${K.woodDark}" stroke-width="4"/><text x="141" y="160" text-anchor="middle" font-size="44" font-weight="800" font-family="system-ui" fill="${K.teal}">J</text><rect x="65" y="36" width="70" height="70" rx="8" fill="${K.wood}" stroke="${K.woodDark}" stroke-width="4"/>${jou(100, 76, 0.75)}`,
  memory: () => [[30, 30], [110, 30], [30, 110], [110, 110]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="62" height="62" rx="10" fill="${i === 3 ? K.white : K.teal}" stroke="${i === 3 ? '#cddbea' : K.tealDark}" stroke-width="4"/>` + (i === 3 ? jou(141, 145, 0.62) : `<circle cx="${x + 31}" cy="${y + 31}" r="10" fill="${K.white}" opacity=".5"/>`)).join(''),
  abacus: () => `<rect x="30" y="60" width="140" height="110" rx="8" fill="none" stroke="${K.woodDark}" stroke-width="8"/>${[88, 114, 140].map((y, r) => `<path d="M34 ${y}h132" stroke="#9aa7b8" stroke-width="3"/>` + [0, 1, 2, 3].map((i) => `<circle cx="${50 + i * 20 + r * 10}" cy="${y}" r="9" fill="${[K.pink, K.teal, K.sun][r]}"/>`).join('')).join('')}${jou(100, 34, 0.55)}`,
};
// Photos produit disponibles ; les autres visuels restent dessinés en attendant leur photo.
const PHOTOS = new Set(['tshirt', 'tshirt-mint', 'hoodie', 'pyjama', 'pants', 'cap', 'plush', 'plush-big', 'figurine', 'figurine-set', 'keyring', 'puzzle', 'puzzle-peg', 'blocks', 'memory', 'abacus']);
const art = (key, label) => PHOTOS.has(key)
  ? `<img src="../assets/img/boutique/${key}.webp?v=3" alt="${esc(label)}" width="800" height="800" loading="lazy" decoding="async">`
  : `<svg viewBox="0 0 200 200" role="img" aria-label="${esc(label)}">${(VIS[key] || VIS.plush)()}</svg>`;

// Tailles enfant des vêtements (la casquette est en taille unique).
const SIZES = ['2', '3', '4', '6', '8', '10'];
const HEIGHTS = { 2: '86-92 cm', 3: '98 cm', 4: '104 cm', 6: '116 cm', 8: '128 cm', 10: '140 cm' };
const sized = (p) => p?.category === 'vetements' && p.visual !== 'cap';

// ---------- Panier : { "productId" ou "productId|taille": quantité }, gardé sur l'appareil ----------
function readCart() {
  try { const c = JSON.parse(localStorage.getItem(CART_KEY) || '{}'); return c && typeof c === 'object' ? c : {}; } catch { return {}; }
}
function writeCart(c) { try { localStorage.setItem(CART_KEY, JSON.stringify(c)); } catch { /* stockage indisponible : le panier vit le temps de la page */ } }

let data = null;
let cart = readCart();
let filter = 'all';
const byId = () => Object.fromEntries((data?.products || []).map((p) => [String(p.id), p]));

function cartLines() {
  const m = byId();
  return Object.entries(cart).map(([key, q]) => {
    const [id, size = ''] = key.split('|');
    return { key, p: m[id], size, q: Math.min(MAX_QTY, Math.max(0, q | 0)) };
  }).filter((l) => l.p && l.q > 0 && (!sized(l.p) || SIZES.includes(l.size)));
}
function setQty(key, q) {
  q = Math.min(MAX_QTY, Math.max(0, q | 0));
  if (q) cart[key] = q; else delete cart[key];
  writeCart(cart);
  renderCart();
}

// ---------- Rendu ----------
function renderShop() {
  const cats = data.categories || [];
  const list = data.products.filter((p) => filter === 'all' || p.category === filter);
  root.innerHTML = `<div class="s-shop-filters" role="group" aria-label="${esc(T.filter)}">`
    + ['all', ...cats].map((c) => `<button type="button" data-cat="${c}" aria-pressed="${c === filter}">${esc(c === 'all' ? T.all : T.cats[c] || c)}</button>`).join('')
    + `</div><ul class="s-shop-grid">${list.map((p) => {
      const name = loc(p.name);
      return `<li class="s-shop-card"><div class="s-shop-art s-shop-art-${esc(p.category)}"><button type="button" class="s-shop-view" data-view="${esc(p.id)}" aria-label="${esc(`${T.view} : ${name}`)}">${art(p.visual, '')}</button>${p.badge ? `<span class="s-shop-badge s-shop-badge-${esc(p.badge)}">${esc(T.badges[p.badge] || p.badge)}</span>` : ''}</div>`
        + `<h2><button type="button" class="s-shop-name" data-view="${esc(p.id)}">${esc(name)}</button></h2><p>${esc(loc(p.desc))}</p><div class="s-shop-buy"><strong>${fmt(p.price)}</strong>`
        + (p.available ? `<button type="button" class="s-shop-add" data-add="${p.id}">${esc(T.add)}</button>` : `<span class="s-shop-out">${esc(T.soldout)}</span>`)
        + '</div></li>';
    }).join('')}</ul>`;
}

const fab = document.createElement('button');
fab.type = 'button';
fab.className = 's-cart-fab';
const drawer = document.createElement('dialog');
drawer.className = 's-cart';
drawer.setAttribute('aria-labelledby', 's-cart-title');

function renderCart() {
  const lines = cartLines();
  const n = lines.reduce((s, l) => s + l.q, 0);
  const total = lines.reduce((s, l) => s + l.q * l.p.price, 0);
  fab.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.4 11h11l2-8H6.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="9" cy="19.5" r="1.6" fill="currentColor"/><circle cx="17" cy="19.5" r="1.6" fill="currentColor"/></svg><span>${esc(T.cart)}</span>${n ? `<b>${n}</b>` : ''}`;
  fab.setAttribute('aria-label', `${T.cart}, ${T.count(n)}`);

  const ready = data?.checkout && data.open && lines.length && lines.every((l) => l.p.priceId && l.p.available);
  const why = !data?.open || !data?.checkout ? T.notOpen : lines.some((l) => !l.p.priceId) ? T.noPrice : '';
  drawer.innerHTML = `<div class="s-cart-head"><h2 id="s-cart-title">${esc(T.cart)}</h2><button type="button" class="s-cart-x" data-close aria-label="${esc(T.close)}">×</button></div>`
    + (lines.length ? `<ul class="s-cart-lines">${lines.map(({ key, p, size, q }) => `<li><div class="s-cart-art">${art(p.visual, '')}</div><div class="s-cart-info"><strong>${esc(loc(p.name))}</strong>`
      + (size ? `<span class="s-cart-size">${esc(T.size)} : ${esc(T.years(size))}</span>` : '') + `<span>${fmt(p.price)}</span>`
      + `<div class="s-cart-qty" role="group" aria-label="${esc(T.qty)}"><button type="button" data-dec="${esc(key)}" aria-label="${esc(T.less)}">−</button><output>${q}</output><button type="button" data-inc="${esc(key)}" aria-label="${esc(T.more)}" ${q >= MAX_QTY ? 'disabled' : ''}>+</button>`
      + `<button type="button" class="s-cart-rm" data-rm="${esc(key)}">${esc(T.remove)}</button></div></div><strong class="s-cart-sub">${fmt(p.price * q)}</strong></li>`).join('')}</ul>`
      + `<div class="s-cart-foot"><p class="s-cart-total"><span>${esc(T.total)}</span><strong>${fmt(total)}</strong></p>`
      + (why ? `<p class="s-cart-why">${esc(why)}</p>` : '')
      + `<button type="button" class="s-cart-pay" data-pay ${ready ? '' : 'disabled'}>${esc(T.pay)} ${fmt(total)}</button><p class="s-cart-secure">${esc(T.secure)}</p></div>`
      : `<p class="s-cart-empty">${esc(T.empty)}</p>`);
}

function flash(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = msg;
  document.body.append(el);
  setTimeout(() => el.remove(), 2600);
}

// ---------- Paddle : chargé seulement quand la boutique est ouverte et configurée ----------
let paddleReady = null;
function loadPaddle() {
  if (paddleReady) return paddleReady;
  paddleReady = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.paddle.com/paddle/v2/paddle.js';
    s.onload = () => {
      try {
        if (data.checkout.environment === 'sandbox') window.Paddle.Environment.set('sandbox');
        window.Paddle.Initialize({
          token: data.checkout.clientToken,
          eventCallback: (e) => {
            if (e?.name === 'checkout.completed') { cart = {}; writeCart(cart); renderCart(); flash(T.thanks); }
          },
        });
        resolve(window.Paddle);
      } catch (err) { reject(err); }
    };
    s.onerror = reject;
    document.head.append(s);
  });
  paddleReady.catch(() => { paddleReady = null; });
  return paddleReady;
}
async function pay() {
  const lines = cartLines();
  if (!data?.checkout || !data.open || !lines.length || lines.some((l) => !l.p.priceId)) return;
  try {
    const P = await loadPaddle();
    drawer.close();
    // Paddle veut un prix par ligne : on regroupe les tailles d'un même produit et on transmet le détail des tailles.
    const qty = new Map();
    for (const l of lines) qty.set(l.p.priceId, (qty.get(l.p.priceId) || 0) + l.q);
    const sizes = lines.filter((l) => l.size).map((l) => `${l.p.slug || l.p.id}:${l.size}x${l.q}`).join(',');
    P.Checkout.open({
      items: [...qty].map(([priceId, quantity]) => ({ priceId, quantity })),
      customData: sizes ? { shop: '1', sizes } : { shop: '1' },
      settings: { locale: lang, displayMode: 'overlay' },
    });
  } catch { flash(T.payError); }
}

// ---------- Fiche produit : photo agrandie avec zoom, détails, taille et quantité ----------
const sheet = document.createElement('dialog');
sheet.className = 's-product';
sheet.setAttribute('aria-labelledby', 's-product-title');
let current = null; // { id, size, q }

function openProduct(id) {
  const p = byId()[String(id)];
  if (!p) return;
  current = { id: String(p.id), size: '', q: 1 };
  const name = loc(p.name);
  const needSize = sized(p);
  sheet.innerHTML = `<button type="button" class="s-cart-x s-product-x" data-close aria-label="${esc(T.close)}">×</button>`
    + `<div class="s-product-media s-shop-art-${esc(p.category)}"><div class="s-product-zoom" data-zoom role="button" tabindex="0" aria-pressed="false" aria-label="${esc(T.zoomIn)}">${art(p.visual, name).replace('loading="lazy"', 'loading="eager"')}</div>`
    + `<p class="s-product-hint">${esc(T.zoomIn)}</p></div>`
    + `<div class="s-product-info">${p.badge ? `<span class="s-shop-badge s-shop-badge-${esc(p.badge)}">${esc(T.badges[p.badge] || p.badge)}</span>` : ''}`
    + `<h2 id="s-product-title">${esc(name)}</h2><p class="s-product-price">${fmt(p.price)}</p><p class="s-product-desc">${esc(loc(p.desc))}</p>`
    + `<dl class="s-product-facts"><div><dt>${esc(T.category)}</dt><dd>${esc(T.cats[p.category] || p.category)}</dd></div><div><dt>${esc(T.availability)}</dt><dd>${esc(p.available ? T.inStock : T.soldout)}</dd></div></dl>`
    + (needSize ? `<fieldset class="s-product-sizes"><legend>${esc(T.size)}</legend><div>${SIZES.map((s) => `<label><input type="radio" name="s-product-size" value="${s}"><span>${esc(T.years(s))}</span></label>`).join('')}</div></fieldset>`
      + `<details class="s-product-guide"><summary>${esc(T.sizeGuide)}</summary><table><thead><tr><th scope="col">${esc(T.age)}</th><th scope="col">${esc(T.height)}</th></tr></thead><tbody>${SIZES.map((s) => `<tr><td>${esc(T.years(s))}</td><td>${HEIGHTS[s]}</td></tr>`).join('')}</tbody></table></details>`
      : p.category === 'vetements' ? `<p class="s-product-onesize">${esc(T.oneSize)}</p>` : '')
    + (p.available ? `<div class="s-product-buy"><div class="s-cart-qty" role="group" aria-label="${esc(T.qty)}"><button type="button" data-q="-1" aria-label="${esc(T.less)}">−</button><output>1</output><button type="button" data-q="1" aria-label="${esc(T.more)}">+</button></div>`
      + `<button type="button" class="s-shop-add s-product-add" data-put>${esc(T.add)}</button></div>` : `<p class="s-shop-out">${esc(T.soldout)}</p>`)
    + `<p class="s-product-need" role="status" aria-live="polite"></p></div>`;
  syncSheet();
  if (!sheet.open) sheet.showModal();
}
function syncSheet() {
  if (!current) return;
  const p = byId()[current.id];
  const put = sheet.querySelector('[data-put]');
  if (put) put.setAttribute('aria-disabled', String(sized(p) && !current.size));
  const out = sheet.querySelector('.s-product-buy output');
  if (out) out.textContent = String(current.q);
  const dec = sheet.querySelector('[data-q="-1"]'); if (dec) dec.disabled = current.q <= 1;
  const inc = sheet.querySelector('[data-q="1"]'); if (inc) inc.disabled = current.q >= MAX_QTY;
}
function toggleZoom(z) {
  const on = !z.classList.contains('is-zoomed');
  z.classList.toggle('is-zoomed', on);
  z.setAttribute('aria-pressed', String(on));
  z.setAttribute('aria-label', on ? T.zoomOut : T.zoomIn);
  const hint = sheet.querySelector('.s-product-hint');
  if (hint) hint.textContent = on ? T.zoomOut : T.zoomIn;
}
function moveZoom(z, e) {
  const r = z.getBoundingClientRect();
  const x = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
  const y = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100));
  z.style.setProperty('--zx', `${x}%`);
  z.style.setProperty('--zy', `${y}%`);
}
sheet.addEventListener('click', (e) => {
  if (e.target === sheet || e.target.closest('[data-close]')) { sheet.close(); return; }
  const z = e.target.closest('[data-zoom]');
  if (z) { if (e.clientX || e.clientY) moveZoom(z, e); toggleZoom(z); return; }
  const qb = e.target.closest('[data-q]');
  if (qb && current) { current.q = Math.min(MAX_QTY, Math.max(1, current.q + Number(qb.dataset.q))); syncSheet(); return; }
  if (e.target.closest('[data-put]') && current) {
    const p = byId()[current.id];
    if (sized(p) && !current.size) {
      sheet.querySelector('.s-product-need').textContent = T.chooseSize;
      sheet.querySelector('input[name="s-product-size"]')?.focus();
      return;
    }
    const key = sized(p) ? `${current.id}|${current.size}` : current.id;
    setQty(key, (cart[key] || 0) + current.q);
    sheet.close();
    flash(T.added);
  }
});
sheet.addEventListener('change', (e) => {
  if (e.target.name === 's-product-size' && current) {
    current.size = e.target.value;
    sheet.querySelector('.s-product-need').textContent = '';
    syncSheet();
  }
});
sheet.addEventListener('pointermove', (e) => {
  const z = e.target.closest('[data-zoom].is-zoomed');
  if (z) moveZoom(z, e);
});
sheet.addEventListener('keydown', (e) => {
  const z = e.target.closest?.('[data-zoom]');
  if (z && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggleZoom(z); }
});
sheet.addEventListener('close', () => { current = null; });

// ---------- Événements ----------
root.addEventListener('click', (e) => {
  const cat = e.target.closest('[data-cat]');
  if (cat) { filter = cat.dataset.cat; renderShop(); return; }
  const v = e.target.closest('[data-view]');
  if (v) { openProduct(v.dataset.view); return; }
  const add = e.target.closest('[data-add]');
  if (add) {
    const id = add.dataset.add;
    // Un vêtement à tailles passe par la fiche produit pour choisir la taille.
    if (sized(byId()[id])) { openProduct(id); return; }
    setQty(id, (cart[id] || 0) + 1);
    flash(T.added);
  }
});
fab.addEventListener('click', () => { renderCart(); drawer.showModal(); });
drawer.addEventListener('click', (e) => {
  if (e.target === drawer || e.target.closest('[data-close]')) { drawer.close(); return; }
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.inc) setQty(b.dataset.inc, (cart[b.dataset.inc] || 0) + 1);
  else if (b.dataset.dec) setQty(b.dataset.dec, (cart[b.dataset.dec] || 0) - 1);
  else if (b.dataset.rm) setQty(b.dataset.rm, 0);
  else if ('pay' in b.dataset) pay();
});

// Compte à rebours « Ouverture prochaine » : indépendant du catalogue, il tourne même si l'API ne répond pas.
function countdown() {
  const box = document.querySelector('.s-cd');
  const end = Date.parse(box?.dataset.until ?? '');
  if (!box || Number.isNaN(end)) return;
  const cells = [...box.querySelectorAll('[data-cd]')];
  let timer = 0;
  const tick = () => {
    const left = Math.max(0, Math.floor((end - Date.now()) / 1000));
    const parts = [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60];
    cells.forEach((c, i) => { c.textContent = String(parts[i]).padStart(2, '0'); });
    if (!left) {
      clearInterval(timer);
      box.querySelector('.s-cd-cells').replaceWith(Object.assign(document.createElement('p'), { className: 's-cd-done', textContent: box.dataset.done }));
    }
  };
  tick();
  if (end > Date.now()) timer = setInterval(tick, 1000);
}
countdown();

async function start() {
  if (!root) return;
  try {
    const r = await fetch(root.dataset.api, { headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error(String(r.status));
    data = await r.json();
    if (!Array.isArray(data.products)) throw new Error('format');
  } catch {
    root.innerHTML = `<p class="s-shop-error">${esc(T.error)}</p>`;
    return;
  }
  // Le panier ne garde que les produits encore au catalogue.
  const m = byId();
  for (const key of Object.keys(cart)) if (!m[key.split('|')[0]]) delete cart[key];
  writeCart(cart);
  renderShop();
  document.body.append(fab, drawer, sheet);
  renderCart();
}
start();
