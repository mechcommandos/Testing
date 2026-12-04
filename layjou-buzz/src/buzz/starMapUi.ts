import type { Interface } from '../data/schemas';
import type { ManifestIndex } from '../core/manifest';
import type { InputManager } from '../game/input/input';
import { t } from '../core/i18n';
import { Modal } from '../ui/itemsUi';
import type { StarMapEntry } from './progress';

const css = `
.lb-starmap .lw-panel{width:min(94vw,680px)}
.lb-starmap .planets{display:grid;grid-template-columns:repeat(3,1fr);gap:12px 10px;margin:6px 0 4px}
@media (orientation:landscape) and (min-width:640px){.lb-starmap .planets{grid-template-columns:repeat(6,1fr)}}
.lb-starmap .planet{display:flex;flex-direction:column;align-items:center;gap:6px;min-height:44px;padding:6px 2px;border:0;border-radius:16px;background:none;color:#123c61;font:700 calc(14px*var(--lw-scale)) system-ui,sans-serif;cursor:pointer;touch-action:manipulation}
.lb-starmap .planet:focus-visible{outline:3px solid #f268ac;outline-offset:2px}
.lb-starmap .globe{position:relative;width:clamp(58px,12vw,84px);aspect-ratio:1;border-radius:50%;background:#6d79c9 center/cover;box-shadow:inset -10px -8px 0 #1d235040,0 0 0 3px #1d235022}
.lb-starmap .planet[aria-current=true] .globe{box-shadow:inset -10px -8px 0 #1d235055,0 0 0 4px #f5a93a}
.lb-starmap .planet[data-status=locked]{cursor:default;opacity:.62}
.lb-starmap .planet[data-status=locked] .globe{background:#8d8fb5}
.lb-starmap .planet[data-status=locked] .globe::after{content:'';position:absolute;inset:32%;border-radius:6px;background:no-repeat center/contain url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23fff8eb' stroke-width='2.6' stroke-linecap='round'%3E%3Crect x='5' y='11' width='14' height='10' rx='2'/%3E%3Cpath d='M8 11V8a4 4 0 0 1 8 0v3'/%3E%3C/svg%3E")}
.lb-starmap .note{margin:6px 0 0;text-align:center;color:#123c61;font:600 calc(14px*var(--lw-scale)) system-ui,sans-serif;min-height:1.4em}
`;
let styled = false;

/**
 * The star map, opened from the cockpit console: the six planets in universe order. Locked ones
 * show a padlock and a hint; the current one is highlighted and lands the ship without a trip.
 */
export class StarMapPanel extends Modal {
  onChoose: (planet: string) => void = () => undefined;
  private readonly note = document.createElement('p');

  constructor(
    host: HTMLElement,
    ui: Interface,
    private readonly manifest: ManifestIndex,
    input: InputManager,
  ) {
    super(host, ui, manifest, input, 'lb-starmap');
    if (!styled) {
      styled = true;
      const s = document.createElement('style');
      s.textContent = css;
      document.head.append(s);
    }
    this.note.className = 'note';
    this.note.setAttribute('aria-live', 'polite');
  }

  /** `maps` gives each planet's thumbnail texture id (zone map), when its pack is indexed. */
  open(entries: readonly StarMapEntry[], current: string, maps: ReadonlyMap<string, string>): void {
    this.panel.replaceChildren();
    this.header('starmap.title');
    const grid = document.createElement('div');
    grid.className = 'planets';
    for (const e of entries) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'planet';
      b.dataset.planet = e.planet;
      b.dataset.status = e.status;
      const globe = document.createElement('span');
      globe.className = 'globe';
      const map = maps.get(e.planet);
      if (e.status === 'open' && map && this.manifest.has(map)) globe.style.backgroundImage = `url("${this.manifest.get(map).url}")`;
      const name = document.createElement('span');
      name.textContent = t(`zoneName.${e.planet}`);
      b.append(globe, name);
      if (e.planet === current) {
        b.setAttribute('aria-current', 'true');
        b.setAttribute('aria-label', `${t(`zoneName.${e.planet}`)} · ${t('starmap.here')}`);
      }
      if (e.status === 'locked') {
        b.setAttribute('aria-disabled', 'true');
        b.setAttribute('aria-label', `${t(`zoneName.${e.planet}`)} · ${t('starmap.locked')}`);
        b.addEventListener('click', () => (this.note.textContent = t('starmap.locked')));
      } else {
        b.addEventListener('click', () => this.onChoose(e.planet));
      }
      grid.append(b);
    }
    this.note.textContent = t('starmap.hint');
    this.panel.append(grid, this.note);
    this.show();
  }
}
