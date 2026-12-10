/* Petits outils d'interface : éléments, boutons « gelée », panneaux, dialogues, notifications (cf. lib/ui/theme.dart). */
import { icon } from './icons.js';
import { iconUrl } from '../game/art.js';
import { Haptic } from '../core/haptics.js';
import { Sfx } from '../core/sfx.js';

export const C = {
  teal: '#1cc3d2', tealDark: '#0e9fb3', pink: '#ff5c9d', pinkDark: '#e03a7a', violet: '#7a5cff', gold: '#ffd24a', goldDark: '#e09a10',
  green: '#3ddc97', red: '#ff4f6a', grey: '#7d7fa6', off: '#6b6f8f', ink: '#1a1240', white: '#ffffff',
};

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Crée un élément à partir d'un fragment HTML. */
export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

export const coin = (size = 22) => `<img class="cur" src="${iconUrl('coin', size)}" width="${size}" height="${size}" alt="">`;
export const gem = (size = 22) => `<img class="cur" src="${iconUrl('gem', size)}" width="${size}" height="${size}" alt="">`;
export const badge = (n) => (n > 0 ? `<span class="badge">${n}</span>` : '');

/**
 * Bouton « gelée » : { label, icon, color, act, data, h, fs, expand, pulse, disabled, html }.
 * `act` est le nom d'action intercepté par bind().
 */
export function jelly(o) {
  const content = o.html || `${o.icon ? icon(o.icon) : ''}${o.label ? `<span>${esc(o.label)}</span>` : ''}`;
  const style = `--c:${o.disabled ? C.off : o.color || C.teal};--h:${o.h || 56}px;--fs:${o.fs || 22}px`;
  const data = o.data ? Object.entries(o.data).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('') : '';
  return `<button class="jelly${o.expand ? ' expand' : ''}${o.pulse && !o.disabled ? ' pulse' : ''}${o.disabled ? ' off' : ''}" style="${style}" ${o.act && !o.disabled ? `data-act="${o.act}"` : ''}${data}${o.disabled ? ' disabled' : ''}><i class="shine"></i><span class="in">${content}</span></button>`;
}

export const glass = (inner, o = {}) => `<div class="glass ${o.cls || ''}" style="${o.tint ? `--tint:${o.tint};` : ''}${o.border ? `--bd:${o.border};` : ''}">${inner}</div>`;

/** Branche les actions data-act d'un conteneur (un seul écouteur, délégation). */
export function bind(root, actions) {
  root.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-act]');
    if (!b || !root.contains(b)) return;
    const fn = actions[b.dataset.act];
    if (!fn) return;
    if (b.classList.contains('jelly') || b.classList.contains('tap')) { Haptic.tap(); Sfx.play('click', 0.7); }
    fn(b, ev);
  });
}

/* --------------------------------- dialogues --------------------------------- */
const root = () => $('#pops');

/** Carte de dialogue : en-tête coloré + contenu. Renvoie { el, close, done (promesse) }. */
export function pop({ title, color = C.violet, body, closable = true, dismiss = true, actions = {}, onClose = null }) {
  let resolve;
  const done = new Promise((r) => { resolve = r; });
  const wrap = el(`<div class="pop-wrap"><div class="pop"><div class="pop-card">${body}</div><div class="pop-title" style="--c:${color}">${esc(title)}</div>${closable ? `<button class="pop-x tap" data-act="__close">${icon('close')}</button>` : ''}</div></div>`);
  root().appendChild(wrap);
  requestAnimationFrame(() => wrap.classList.add('in'));
  const api = {
    el: wrap,
    done,
    close(v) {
      if (wrap.classList.contains('out')) return;
      wrap.classList.add('out');
      setTimeout(() => wrap.remove(), 220);
      if (onClose) onClose(v);
      resolve(v);
    },
  };
  bind(wrap, { __close: () => api.close(), ...Object.fromEntries(Object.entries(actions).map(([k, fn]) => [k, (b, ev) => fn(api, b, ev)])) });
  if (dismiss) wrap.addEventListener('click', (ev) => { if (ev.target === wrap) api.close(); });
  return api;
}

/** Récompense simple (pièces / crédits). */
export function rewardPop(title, { text = '', coins = 0, credits = 0 } = {}) {
  const amounts = `${coins > 0 ? `<span class="amt">${coin(40)}+${coins}</span>` : ''}${credits > 0 ? `<span class="amt">${gem(40)}+${credits}</span>` : ''}`;
  return pop({
    title, color: C.goldDark,
    body: `${text ? `<p class="pop-text">${esc(text)}</p>` : ''}<div class="reward-row">${amounts}</div>${jelly({ label: 'OK', act: 'ok', color: C.green, expand: true })}`,
    actions: { ok: (p) => p.close() },
  }).done;
}

/* ------------------------------- notifications ------------------------------- */
export function toast(msg, color = C.violet, ic = 'bulb') {
  const t = el(`<div class="toast" style="--c:${color}">${icon(ic)}<span>${esc(msg)}</span></div>`);
  $('#toasts').appendChild(t);
  requestAnimationFrame(() => t.classList.add('in'));
  setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 300); }, 2400);
}
