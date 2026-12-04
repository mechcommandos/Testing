import type { BiomeId, Interface, StoreProduct } from '../data/schemas';
import type { ManifestIndex } from '../core/manifest';
import type { InputManager } from '../game/input/input';
import type { EntitlementService, StoreOffer } from '../core/store';
import { t } from '../core/i18n';
import { drawQuestion, GateGuard, spell, type GateQuestion } from '../core/store/parentalGate';
import { Modal } from './itemsUi';

const css = `
.lw-store .lw-panel{max-width:min(94vw,640px)}
.lw-store .lw-panel h2{font-family:Marcellus,Georgia,serif;font-weight:400}
.lw-store-tabs{display:flex;gap:6px;margin:2px 0 10px}
.lw-store-tabs button{flex:1;border:0;border-radius:999px;padding:8px 10px;background:#e4f7f5;color:#123c61;font:700 calc(14px*var(--lw-scale)) system-ui,sans-serif;cursor:pointer}
.lw-store-tabs button[aria-selected=true]{background:#16c3c6;color:#fff}
.lw-store-note{margin:6px 0;color:#123c61;font:600 calc(13px*var(--lw-scale))/1.35 system-ui,sans-serif}
.lw-store-note.lw-soft{background:#fff3c4;border-radius:12px;padding:8px 10px}
.lw-store-note.lw-test{background:#ffe3ef;border-radius:12px;padding:6px 10px;font-weight:800}
.lw-offer{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;align-items:center;background:#fffdf6;border-radius:18px;padding:12px;margin:6px 0;box-shadow:0 2px 0 #f0e2c4}
.lw-offer img,.lw-offer .lw-offer-art{grid-row:span 3;width:calc(72px*var(--lw-scale));height:calc(72px*var(--lw-scale));object-fit:contain;border-radius:14px;background:radial-gradient(circle at 35% 30%,#fff7d6,#ffd36e 70%,#f2a93b);display:grid;place-items:center;font-size:calc(34px*var(--lw-scale))}
.lw-offer h3{margin:0;color:#123c61;font:400 calc(18px*var(--lw-scale)) Marcellus,Georgia,serif}
.lw-offer p{margin:0;color:#3b5a75;font:500 calc(13px*var(--lw-scale))/1.35 system-ui,sans-serif}
.lw-offer .lw-buy{justify-self:start;border:0;border-radius:999px;padding:9px 18px;background:#f268ac;color:#fff;font:800 calc(15px*var(--lw-scale)) system-ui,sans-serif;cursor:pointer;box-shadow:0 3px 0 #b94f78}
.lw-offer .lw-buy[disabled]{background:#c9d6dd;box-shadow:none;cursor:default}
.lw-offer .lw-buy.lw-owned{background:#5fc493;box-shadow:0 3px 0 #3c8f68}
.lw-offer small{grid-column:2;color:#6b7d8c;font:500 calc(11px*var(--lw-scale))/1.3 system-ui,sans-serif}
.lw-store-foot{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.lw-store-foot button{border:0;border-radius:999px;padding:8px 14px;background:#e4f7f5;color:#123c61;font:700 calc(13px*var(--lw-scale)) system-ui,sans-serif;cursor:pointer}
.lw-gate{position:fixed;inset:0;z-index:40;display:grid;place-items:center;background:#123c6166;padding:16px}
.lw-gate[hidden]{display:none}
.lw-gate-box{width:min(92vw,420px);background:#fff8eb;border-radius:22px;padding:18px 20px;box-shadow:0 10px 30px #123c6155;color:#123c61;font:600 calc(15px*var(--lw-scale))/1.4 system-ui,sans-serif}
.lw-gate-box h2{margin:0 0 6px;font:400 calc(22px*var(--lw-scale)) Marcellus,Georgia,serif}
.lw-gate-q{margin:8px 0;font-size:calc(19px*var(--lw-scale));font-weight:800}
.lw-gate-box input{width:100%;box-sizing:border-box;padding:10px 12px;border:3px solid #16c3c6;border-radius:12px;font:800 calc(20px*var(--lw-scale)) system-ui,sans-serif;color:#123c61;background:#fff}
.lw-gate-msg{min-height:1.4em;margin:6px 0;color:#b94f78;font-size:calc(13px*var(--lw-scale))}
.lw-gate-row{display:flex;gap:8px;justify-content:flex-end}
.lw-gate-row button{border:0;border-radius:999px;padding:9px 18px;font:800 calc(15px*var(--lw-scale)) system-ui,sans-serif;cursor:pointer;background:#e4f7f5;color:#123c61}
.lw-gate-row button.lw-primary{background:#16c3c6;color:#fff}
.lw-gate-box.lw-shake{animation:lw-shake .35s}
@keyframes lw-shake{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
@media (prefers-reduced-motion:reduce){.lw-gate-box.lw-shake{animation:none}}
`;
let styled = false;
function style(): void {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = css;
  document.head.append(s);
}

/**
 * Parental gate: an adult answers a multiplication written in words before a purchase, a restore,
 * an external link or a data setting. It sits above any open panel and resolves true only when
 * the answer is right.
 */
export class ParentalGate {
  private readonly root = document.createElement('div');
  private readonly box = document.createElement('div');
  private readonly question = document.createElement('p');
  private readonly input = document.createElement('input');
  private readonly message = document.createElement('p');
  private readonly guard = new GateGuard();
  private q: GateQuestion = { a: 3, b: 3 };
  private resolve: ((ok: boolean) => void) | null = null;

  constructor(host: HTMLElement, private readonly random: () => number = Math.random) {
    style();
    this.root.className = 'lw-gate';
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-labelledby', 'lw-gate-title');
    this.box.className = 'lw-gate-box';
    const title = document.createElement('h2');
    title.id = 'lw-gate-title';
    const ask = document.createElement('p');
    this.question.className = 'lw-gate-q';
    this.question.setAttribute('aria-live', 'polite');
    this.input.type = 'text';
    this.input.inputMode = 'numeric';
    this.input.autocomplete = 'off';
    this.input.setAttribute('pattern', '[0-9]*');
    this.message.className = 'lw-gate-msg';
    this.message.setAttribute('role', 'status');
    const row = document.createElement('div');
    row.className = 'lw-gate-row';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.dataset.gate = 'cancel';
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'lw-primary';
    ok.dataset.gate = 'ok';
    row.append(cancel, ok);
    this.box.append(title, ask, this.question, this.input, this.message, row);
    this.root.append(this.box);
    host.append(this.root);
    const texts = () => {
      title.textContent = t('gate.title');
      ask.textContent = t('gate.ask');
      this.input.setAttribute('aria-label', t('gate.answer'));
      this.input.placeholder = t('gate.answer');
      cancel.textContent = t('gate.cancel');
      ok.textContent = t('gate.ok');
    };
    this.refreshTexts = texts;
    cancel.addEventListener('click', () => this.finish(false));
    ok.addEventListener('click', () => this.submit());
    this.input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') this.submit();
      if (e.key === 'Escape') this.finish(false);
    });
    this.root.addEventListener('pointerdown', (e) => e.stopPropagation());
  }

  private refreshTexts: () => void;

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  /** Resolves true when an adult answered correctly, false when cancelled. */
  ask(): Promise<boolean> {
    this.resolve?.(false);
    this.refreshTexts();
    this.next();
    this.message.textContent = '';
    this.root.hidden = false;
    this.input.focus();
    return new Promise((resolve) => (this.resolve = resolve));
  }

  /** Test store only (e2e): the expected answer while the gate is open. */
  answerForTests(): number | null {
    return this.isOpen ? this.q.a * this.q.b : null;
  }

  private next(): void {
    this.q = drawQuestion(this.random, undefined, this.q);
    this.question.textContent = t('gate.question', { q: spell(this.q, t('gate.numbers').split(','), t('gate.times')) });
    this.input.value = '';
  }

  private submit(): void {
    if (this.guard.answer(this.q, this.input.value)) return this.finish(true);
    const wait = this.guard.wait();
    this.message.textContent = wait > 0 ? t('gate.wait', { s: Math.ceil(wait / 1000) }) : t('gate.wrong');
    this.box.classList.remove('lw-shake');
    void this.box.offsetWidth;
    this.box.classList.add('lw-shake');
    this.next();
  }

  private finish(ok: boolean): void {
    this.root.hidden = true;
    const r = this.resolve;
    this.resolve = null;
    r?.(ok);
  }
}

type Tab = StoreProduct['kind'];
const TABS: readonly Tab[] = ['full_game', 'dlc', 'cosmetic_pack'];

/**
 * The shop: full game, packs and cosmetics. Prices are the store's localized ones; owned and
 * pending products are shown as such; "Restore purchases" and the privacy link sit behind the gate.
 */
export class StorePanel extends Modal {
  /** Short message for the HUD toast (purchase result). */
  onMessage: (text: string) => void = () => undefined;
  private tab: Tab = 'full_game';
  private offers = new Map<string, StoreOffer>();
  private offersState: 'loading' | 'ready' | 'failed' = 'loading';
  private lockedZone: BiomeId | null = null;
  private busy = false;

  constructor(
    host: HTMLElement,
    ui: Interface,
    private readonly manifest: ManifestIndex,
    input: InputManager,
    private readonly ent: EntitlementService,
    private readonly gate: ParentalGate,
    private readonly openLink: (url: string) => void,
  ) {
    super(host, ui, manifest, input, 'lw-store');
    style();
    ent.onChange(() => this.isOpen && this.render());
  }

  /** Opens the shop; `zone`: the locked island the player tried to reach (soft message on top). */
  open(zone: BiomeId | null = null, tab: Tab = 'full_game'): void {
    this.lockedZone = zone;
    this.tab = tab;
    this.render();
    this.show();
    void this.loadOffers();
  }

  private async loadOffers(): Promise<void> {
    const ids = this.ent.catalog.products.map((p) => this.ent.productId(p));
    this.offersState = 'loading';
    try {
      this.offers = new Map((await this.ent.service.offers(ids)).map((o) => [o.productId, o]));
      this.offersState = 'ready';
    } catch {
      this.offersState = 'failed';
    }
    if (this.isOpen) this.render();
  }

  private note(text: string, cls = ''): HTMLParagraphElement {
    const p = document.createElement('p');
    p.className = `lw-store-note ${cls}`;
    p.textContent = text;
    return p;
  }

  render(): void {
    this.panel.replaceChildren();
    this.header('store.title');
    const kind = this.ent.service.kind;
    if (kind === 'mock') this.panel.append(this.note(t('store.test'), 'lw-test'));
    if (this.lockedZone) this.panel.append(this.note(`${t('store.lockedZone', { zone: t(`zoneName.${this.lockedZone}`) })} ${t('store.keep')}`, 'lw-soft'));

    const tabs = document.createElement('div');
    tabs.className = 'lw-store-tabs';
    tabs.setAttribute('role', 'tablist');
    for (const tab of TABS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.dataset.tab = tab;
      b.setAttribute('aria-selected', String(tab === this.tab));
      b.textContent = t(`store.tab.${tab}`);
      b.addEventListener('click', () => {
        this.tab = tab;
        this.render();
      });
      tabs.append(b);
    }
    this.panel.append(tabs);

    const list = document.createElement('div');
    list.setAttribute('role', 'tabpanel');
    const products = this.ent.catalog.products.filter((p) => p.kind === this.tab);
    if (!products.length) list.append(this.note(t('store.empty')));
    for (const p of products) list.append(this.card(p));
    if (kind === 'unavailable') list.append(this.note(t('store.unavailable'), 'lw-soft'));
    this.panel.append(list);

    this.panel.append(this.note(t('store.noSync')));
    const foot = document.createElement('div');
    foot.className = 'lw-store-foot';
    const restore = document.createElement('button');
    restore.type = 'button';
    restore.dataset.store = 'restore';
    restore.textContent = t('store.restore');
    restore.disabled = kind === 'unavailable';
    restore.addEventListener('click', () => void this.restore());
    const privacy = document.createElement('button');
    privacy.type = 'button';
    privacy.dataset.store = 'privacy';
    privacy.textContent = t('store.privacy');
    privacy.addEventListener('click', () => void this.gate.ask().then((ok) => ok && this.openLink(this.ent.catalog.links.privacy)));
    foot.append(restore, privacy);
    this.panel.append(foot);
  }

  private card(p: StoreProduct): HTMLElement {
    const card = document.createElement('div');
    card.className = 'lw-offer';
    card.dataset.product = p.id;
    if (p.icon) {
      const img = document.createElement('img');
      img.src = this.manifest.get(p.icon).url;
      img.alt = '';
      card.append(img);
    } else {
      const art = document.createElement('div');
      art.className = 'lw-offer-art';
      art.setAttribute('aria-hidden', 'true');
      art.textContent = p.kind === 'full_game' ? '🏝️' : '🎁';
      card.append(art);
    }
    const lang = document.documentElement.lang === 'en' ? 'en' : 'fr';
    const h = document.createElement('h3');
    h.textContent = p.title[lang];
    const d = document.createElement('p');
    d.textContent = p.description[lang];
    const buy = document.createElement('button');
    buy.type = 'button';
    buy.className = 'lw-buy';
    buy.dataset.buy = p.id;
    const offer = this.offers.get(this.ent.productId(p));
    if (this.ent.ownsProduct(p)) {
      buy.textContent = `✓ ${t('store.owned')}`;
      buy.classList.add('lw-owned');
      buy.disabled = true;
    } else if (this.ent.pending.has(p.entitlement)) {
      buy.textContent = `⏳ ${t('store.pending')}`;
      buy.disabled = true;
    } else if (offer) {
      buy.textContent = t('store.buy', { price: offer.priceString });
      buy.addEventListener('click', () => void this.buy(p));
    } else {
      buy.textContent = this.offersState === 'loading' ? t('store.priceLoading') : t('store.priceUnavailable');
      buy.disabled = true;
    }
    card.append(h, d, buy);
    if (!this.ent.ownsProduct(p)) {
      const small = document.createElement('small');
      small.textContent = t('store.withdrawal');
      card.append(small);
    }
    return card;
  }

  private async buy(p: StoreProduct): Promise<void> {
    if (this.busy) return;
    if (!(await this.gate.ask())) return;
    this.busy = true;
    try {
      const r = await this.ent.purchase(p);
      if (r.status === 'purchased') this.onMessage(p.kind === 'full_game' ? t('store.thanks') : t('store.owned'));
      else if (r.status === 'pending') this.onMessage(t('store.pendingToast'));
      else if (r.status === 'cancelled') this.onMessage(t('store.cancelled'));
      else this.onMessage(r.reason === 'network' ? t('store.failedNetwork') : r.reason === 'not-allowed' ? t('store.failedNotAllowed') : t('store.failed'));
    } finally {
      this.busy = false;
      if (this.isOpen) this.render();
    }
  }

  private async restore(): Promise<void> {
    if (this.busy || !(await this.gate.ask())) return;
    this.busy = true;
    try {
      const r = await this.ent.restore();
      if (r.status === 'restored') this.onMessage(r.entitlements.active.length ? t('store.restored') : t('store.restoreNothing'));
      else this.onMessage(r.reason === 'network' ? t('store.failedNetwork') : t('store.restoreFailed'));
    } finally {
      this.busy = false;
      if (this.isOpen) this.render();
    }
  }
}
