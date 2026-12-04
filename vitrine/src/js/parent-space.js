/**
 * Espace parent en ligne (espace-parent.html) : connexion par Google, Apple, Facebook, Microsoft ou e-mail,
 * gestion des appareils où l'application est connectée et de leurs consignes (jeux en pause, jeux désactivés,
 * réglages imposés), offre Famille (abonnement Paddle, bilan par e-mail, blocage momentané), fournisseurs de connexion.
 * Les mêmes fonctions existent dans l'espace parent de l'application (onglets Appareils et Compte).
 * Tout passe par l'API ; aucune donnée n'est gardée dans la page. Aucune donnée bancaire ne passe par Layjou :
 * le paiement s'ouvre dans la fenêtre de Paddle.
 */
import { api as request, errorText as defaultErrorText } from './core/api.js';
import { messages } from './parent-space-i18n.js';
import { BLOCKS, blockedLabel, blockUntil, openCheckout, planStatusText, REMOTE_SETTINGS, since, withSetting } from './core/parent-remote.js';
import { h, toast, confirmDialog } from './ui/dom.js';
import { feedbackWidget, identifyFeedback } from './feedback.js';
import { PHOTO_IDS } from './ui/photo-thumbs.js';
import { brandLogo } from './ui/brand-logos.js';

const root = document.getElementById('ps-root');
const lang = ['en', 'es'].includes(document.documentElement.lang) ? document.documentElement.lang : 'fr';
const copy = messages[lang];
const t = (key, ...args) => (copy[key] ?? messages.fr[key]).replace(/\{(\d+)\}/g, (_, i) => String(args[i] ?? ''));
const site = new URL('../', import.meta.url);
const apiBase = new URL('api/', site);
const api = (path, options = {}) => request(path, { ...options, apiBase });
const errorText = (result) => copy.errors ? copy.errors[result?.data?.error] ?? copy.errors.server_error : defaultErrorText(result);
const oauth = (provider, options) => {
  const url = new URL('oauth/' + provider + '/start', apiBase);
  url.search = new URLSearchParams({ return: lang === 'fr' ? 'space' : 'space-' + lang, ...options });
  return url.href;
};

function formatBlocked(until) {
  if (lang === 'fr') return blockedLabel(until);
  const when = new Date(until);
  return (when.toDateString() === new Date().toDateString() ? '' : t('tomorrow'))
    + when.toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' });
}

function lastSeen(datetime) {
  if (lang === 'fr') return 'vu ' + since(datetime);
  const date = new Date(datetime.replace(' ', 'T') + 'Z');
  const minutes = Math.round((Date.now() - date) / 60000);
  const relative = minutes < 2 ? t('now') : minutes < 60 ? t('minutesAgo', minutes)
    : minutes < 2880 ? t('hoursAgo', Math.round(minutes / 60)) : t('seenOn', date.toLocaleDateString(lang, { day: 'numeric', month: 'long' }));
  return t('seen', relative);
}

function planStatus(account, price) {
  if (lang === 'fr') return planStatusText(account, price);
  const date = account.planUntil && new Date(account.planUntil.replace(' ', 'T') + 'Z').toLocaleDateString(lang, { dateStyle: 'long' });
  if (account.planStatus === 'gratuite') return t('planFree');
  if (account.planStatus === 'offert') return t('planOffered');
  if (account.planStatus === 'canceling' && date) return t('planCanceling', date);
  if (account.planStatus === 'past_due') return t('planPastDue');
  return date ? t('planRenewal', date, price) : t('planActive');
}
const LABELS = { google: 'Google', microsoft: 'Microsoft', facebook: 'Facebook', apple: 'Apple', demo: t("demo") };
const OAUTH_ERRORS = {
  annule: t("oauthCancelled"),
  session_expiree: t("oauthExpired"),
  consentement_requis: t("oauthConsent"),
  email_deja_utilise: t("oauthEmailUsed"),
  identite_deja_liee: t("oauthAlreadyLinked"),
  fournisseur: t("oauthProviderError"),
};
function render(...nodes) {
  root.replaceChildren(...nodes.flat().filter(Boolean));
}

async function boot() {
  const params = new URLSearchParams(location.hash.slice(1));
  const error = params.get('erreur');
  if (params.get('bilan') === 'arrete') toast(t("reportStopped"));
  if (error || params.get('bilan')) history.replaceState(null, '', location.pathname);
  const health = await api('health');
  if (health.ok && health.data.feedback) feedbackWidget(health.data.feedback);
  if (!health.ok || !health.data.accounts) {
    render(h('p', { class: 's-lead' }, health.status === 0 ? t("serverUnavailable") : t("parentNotOpen")),
      h('p', {}, t("withoutAccount")));
    return;
  }
  const me = await api('account');
  identifyFeedback(me.ok);
  if (me.status === 401) return signIn(error, health.data.oauth ?? []);
  if (!me.ok) return render(h('p', { class: 's-note' }, errorText(me)));
  return dashboard(me.data, health.data.oauth ?? []);
}

// ---------- Connexion ----------

function signIn(error, providers) {
  const message = h('p', { role: 'alert', class: error ? 's-note' : '' }, error ? (OAUTH_ERRORS[error] ?? errorText({ data: { error } })) : '');
  const consent = h('input', { type: 'checkbox', id: 'ps-consent' });
  const links = providers.map((id) => h('a', { class: `ps-provider ps-${id}`, href: '#', 'data-provider': id }, brandLogo(h, id), t("continueWith", LABELS[id] ?? id)));
  const updateLinks = () => links.forEach((a) => { a.href = oauth(a.dataset.provider, { consent: consent.checked ? 1 : 0 }); });
  consent.addEventListener('change', updateLinks);
  updateLinks();

  const email = h('input', { type: 'email', id: 'ps-email', autocomplete: 'username', required: true });
  const password = h('input', { type: 'password', id: 'ps-password', autocomplete: 'current-password', required: true });
  const form = h('form', {
    class: 'ps-form',
    onsubmit: async (e) => {
      e.preventDefault();
      const r = await api('account/login', { method: 'POST', body: { email: email.value, password: password.value } });
      if (!r.ok) { message.className = 's-note'; message.textContent = errorText(r); return; }
      boot();
    },
  }, h('label', { for: 'ps-email' }, t("email")), email, h('label', { for: 'ps-password' }, t("password")), password, h('button', { class: 's-btn' }, t("signIn")));

  render(
    h('p', { class: 's-lead' }, t("signInIntro")),
    message,
    providers.length ? h('section', { class: 'ps-card' },
      h('h2', {}, t("signInWith")),
      h('div', { class: 'ps-providers' }, links),
      h('label', { class: 'ps-check', for: 'ps-consent' }, consent, t("consent")),
      h('p', { class: 's-small' }, t("providerPrivacy"))) : null,
    h('section', { class: 'ps-card' }, h('h2', {}, t("signInByEmail")), form,
      h('p', { class: 's-small' }, t("createInApp"))));
}

// ---------- Tableau de bord ----------

async function dashboard(account, providers) {
  const [devicesRes, catalogue, billingRes, names] = await Promise.all([api('devices'), fetch(new URL('content/games.json', site)).then((r) => r.json()), api('billing/config'),
    lang === 'fr' ? {} : fetch(new URL('content/parent-games-' + lang + '.json', site)).then((r) => r.ok ? r.json() : {})]);
  const billing = billingRes.ok ? billingRes.data : { enabled: false, price: '2,99 €' };
  const family = account.plan === 'famille';
  const playable = catalogue.games.filter((g) => g.status === 'available').map(g => ({ ...g, name: names[g.id] ?? g.name }));
  const devices = devicesRes.ok ? devicesRes.data.devices : [];
  const who = account.email ?? t("providerAccount", account.providers.map((p) => LABELS[p] ?? p).join(', '));

  render(
    h('div', { class: 'ps-bar' }, h('p', {}, t("signedIn"), h('strong', {}, who)),
      h('button', { class: 's-btn s-btn-ghost', onclick: async () => { await api('account/logout', { method: 'POST' }); boot(); } }, t("signOut"))),
    offerSection(account, billing),
    h('section', {}, h('h2', {}, t("devices")),
      devices.length
        ? h('div', { class: 'ps-devices' }, devices.map((d) => deviceCard(d, playable, family)))
        : h('div', { class: 'ps-card' }, h('p', {}, t("noDevices")),
          h('p', { class: 's-small' }, t("connectDevice")))),
    accountSection(account, providers),
  );
}

function blockControls(device, family, save) {
  const box = h('div', { class: 'ps-block' });
  const draw = () => {
    const until = device.blockedUntil && device.blockedUntil > Date.now() ? device.blockedUntil : null;
    if (!family) {
      box.replaceChildren(h('p', { class: 's-small' }, h('strong', {}, t("familyShort")), t("blockPreview")));
      return;
    }
    if (until) {
      box.replaceChildren(h('p', {}, t("blockedUntil", formatBlocked(until))),
        h('button', { class: 's-btn s-btn-ghost', onclick: async () => { await save({ blockedUntil: 0 }, t("deviceUnblocked")); draw(); } }, t("unblockNow")));
      return;
    }
    const select = h('select', { 'aria-label': t("blockDuration") }, BLOCKS.map(([v, label], i) => h('option', { value: v }, copy.duration?.[i] ?? label)));
    box.replaceChildren(h('label', { class: 'ps-setting' }, h('span', {}, t("blockTemporarily")), select),
      h('button', { class: 's-btn s-btn-ghost', onclick: async () => {
        const v = select.value === 'matin' ? 'matin' : Number(select.value);
        await save({ blockedUntil: blockUntil(v) }, t("deviceBlocked"));
        draw();
      } }, t("block")));
  };
  draw();
  return box;
}

function deviceCard(device, playable, family = false) {
  const gamesSummary = h('summary', {}, t("allowedCount", playable.length - device.blockedGames.length, playable.length));
  let card = null;
  const save = async (changes, note = t("saved")) => {
    const r = await api('devices/update', { method: 'POST', body: { deviceId: device.deviceId, ...changes } });
    toast(r.ok ? note : errorText(r));
    if (r.ok) {
      Object.assign(device, r.data);
      card.classList.toggle('paused', !device.gamesEnabled);
      gamesSummary.textContent = t("allowedCount", playable.length - device.blockedGames.length, playable.length);
    }
  };
  const name = h('input', { value: device.name, maxlength: 60, 'aria-label': t("deviceName") });
  name.addEventListener('change', () => save({ name: name.value }, t("nameSaved")));
  const enabled = h('input', { type: 'checkbox', checked: device.gamesEnabled, role: 'switch' });
  enabled.addEventListener('change', () => save({ gamesEnabled: enabled.checked }, enabled.checked ? t("gamesEnabled") : t("gamesPaused")));

  const settings = REMOTE_SETTINGS.map((s, i) => {
    const labels = copy.settings?.[i];
    const label = labels?.[0] ?? s.label;
    const current = device.settings?.[s.key];
    const select = h('select', { 'aria-label': label }, s.options.map(([v, option], j) => h('option', { value: v, selected: String(current ?? '') === v }, labels?.[j + 1] ?? option)));
    select.addEventListener('change', () => {
      save({ settings: withSetting(device.settings, s.key, select.value) });
    });
    return h('label', { class: 'ps-setting' }, h('span', {}, label), select);
  });

  const games = playable.map((g) => {
    const box = h('input', { type: 'checkbox', checked: !device.blockedGames.includes(g.id) });
    box.addEventListener('change', () => {
      const blocked = new Set(device.blockedGames);
      box.checked ? blocked.delete(g.id) : blocked.add(g.id);
      save({ blockedGames: [...blocked] });
    });
    return h('label', { class: 'ps-game' }, box, h('img', { src: new URL(`assets/img/jeux/${g.id}.${PHOTO_IDS.has(g.id) ? 'webp' : 'svg'}`, site).href, alt: '', width: 64, height: 36 }), g.name);
  });

  card = h('article', { class: `ps-card ps-device${device.gamesEnabled ? '' : ' paused'}` },
    h('div', { class: 'ps-device-head' }, name,
      h('span', { class: 's-small' }, `${device.platform ?? ''}${device.platform ? ' · ' : ''}${lastSeen(device.lastSeenAt)}${device.current ? t("thisBrowser") : ''}`)),
    h('label', { class: 'ps-switch' }, enabled, h('span', {}, t("allowGames"))),
    blockControls(device, family, save),
    h('details', {}, h('summary', {}, t("enforcedSettings")), h('div', { class: 'ps-settings' }, settings),
      h('p', { class: 's-small' }, t("deviceChoiceHint"))),
    h('details', {}, gamesSummary, h('div', { class: 'ps-games' }, games)),
    h('button', { class: 's-btn s-btn-ghost ps-revoke', onclick: async () => {
      if (!(await confirmDialog({ title: t("disconnectTitle", device.name), text: t("disconnectNote"), confirm: t("disconnect"), cancel: lang === "fr" ? "Annuler" : t("cancel"), danger: true }))) return;
      const r = await api('devices/revoke', { method: 'POST', body: { deviceId: device.deviceId } });
      toast(r.ok ? t("disconnected") : errorText(r));
      boot();
    } }, t("disconnectDevice")));
  return card;
}

const PERKS = [
  t("perkChildren"),
  t("perkLimit"),
  t("perkBlock"),
  t("perkGoal"),
  t("perkDaily"),
  t("perkSchool"),
  t("perkReports"),
  t("perkHistory"),
];

function offerSection(account, billing) {
  const family = account.plan === 'famille';
  const weekly = h('input', { type: 'checkbox', role: 'switch', checked: account.weeklyReport });
  weekly.addEventListener('change', async () => {
    const r = await api('account/preferences', { method: 'POST', body: { weeklyReport: weekly.checked } });
    toast(r.ok ? (weekly.checked ? t("reportOn") : t("reportOff")) : errorText(r));
  });
  const alerts = h('input', { type: 'checkbox', role: 'switch', checked: account.alerts });
  alerts.addEventListener('change', async () => {
    const r = await api('account/preferences', { method: 'POST', body: { alerts: alerts.checked } });
    toast(r.ok ? (alerts.checked ? t("alertsOn") : t("alertsOff")) : errorText(r));
  });
  if (family) {
    const status = planStatus(account, billing.price);
    return h('section', { id: 'offre' }, h('h2', {}, t("plan")),
      h('div', { class: 'ps-card ps-offer on' },
        h('p', {}, h('strong', {}, t("familyActive")), t("thanks")),
        h('p', { class: 's-small' }, status),
        h('label', { class: 'ps-switch' }, weekly, h('span', {}, t("emailReport"), account.email ? '' : t("addEmail"))),
        h('label', { class: 'ps-switch' }, alerts, h('span', {}, t("emailAlerts"))),
        h('p', { class: 's-small' }, t("profileOptions")),
        h('p', { class: 'ps-offer-links' },
          account.planPaymentUrl ? h('a', { class: 'ps-link', href: account.planPaymentUrl, rel: 'noopener' }, t("paymentMethod")) : null,
          account.planCancelUrl && account.planStatus !== 'canceling' ? h('a', { class: 'ps-link', href: account.planCancelUrl, rel: 'noopener' }, t("cancelPlan")) : null),
        ['offert', 'gratuite'].includes(account.planStatus) ? null : h('p', { class: 's-small' }, t("paddleBilling"))));
  }
  const message = h('p', { class: 's-small', role: 'status' });
  // Paiement pas encore configuré : l'offre Famille s'active sans paiement (voir server/src/Billing.php).
  const button = billing.enabled
    ? h('button', { class: 's-btn s-btn-big', onclick: () => openCheckout(account, billing, { locale: lang, request: api, messages: copy, say: (t) => { message.textContent = t; }, done: () => { toast(t("familyThanks")); boot(); } }) }, t("subscribe", billing.price))
    : h('button', { class: 's-btn s-btn-big', onclick: async () => {
      const r = await api('billing/activate', { method: 'POST' });
      if (!r.ok) { message.textContent = errorText(r); return; }
      toast(t("familyActivated"));
      boot();
    } }, t("activateFamily"));
  return h('section', { id: 'offre' }, h('h2', {}, t("plan")),
    h('div', { class: 'ps-card ps-offer' },
      h('p', {}, h('strong', {}, t("freePlan")), t("freePlanDetails")),
      h('h3', {}, t("familyPrice", billing.price)),
      h('ul', { class: 'ps-perks' }, PERKS.map((p) => h('li', {}, p))),
      h('p', { class: 'ps-noads' }, t("alwaysAdFree")),
      button, message,
      billing.enabled ? h('p', { class: 's-small' }, t("paymentTerms"))
        : h('p', { class: 's-small' }, t("paymentLater", billing.price))));
}

function accountSection(account, providers) {
  const linked = new Set(account.providers);
  const others = providers.filter((p) => !linked.has(p));
  return h('section', {}, h('h2', {}, t("account")),
    h('div', { class: 'ps-card' },
      h('p', {}, account.providers.length
        ? t('signInMethods', account.providers.map((p) => LABELS[p] ?? p).join(', '), account.hasPassword ? t('andPassword') : '')
        : t('emailPassword')),
      others.length ? h('p', {}, t("alsoLink"), others.map((p) => h('a', { class: 'ps-link', href: oauth(p, { link: 1 }) }, LABELS[p] ?? p))) : null,
      null),
    deleteSection(account));
}

function deleteSection(account) {
  const confirmInput = h('input', { 'aria-label': account.hasPassword ? t("password") : t("typeDelete"), type: account.hasPassword ? 'password' : 'text', autocomplete: 'off' });
  const message = h('p', { role: 'alert', class: 's-small' });
  return h('details', { class: 'ps-card', id: 'suppression' }, h('summary', {}, t("deleteAccount")),
    h('p', {}, t("deleteNote")),
    h('p', { class: 's-small' }, account.hasPassword ? t("confirmPassword") : t("confirmDelete")),
    confirmInput, message,
    h('button', { class: 's-btn ps-danger', onclick: async () => {
      const body = account.hasPassword ? { password: confirmInput.value } : { confirm: confirmInput.value.trim() };
      const r = await api('account/delete', { method: 'POST', body });
      if (!r.ok) { message.textContent = r.data?.error === 'confirmation_required' ? t("deleteRequired") : errorText(r); return; }
      toast(t("accountDeleted"));
      boot();
    } }, t("deleteForever")));
}


boot();
