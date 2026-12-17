/**
 * Calm animations. `<html class="lw-calm">` is set when the player (or an adult) turns on
 * "Reduce animations" in the settings, or when the device itself asks for reduced motion.
 *
 * Calm keeps what the child must still notice (a message, the star, the photo) and removes the
 * movement: buttons stop pulsing, bouncing and shaking, nothing slides, flies or spins, and
 * transitions are instant. Messages and the big star fade in and out in the same time they took before,
 * so a message is never cut short. The photo flash becomes a soft dimming instead of a white flash.
 */
let installed = false;

/** The calm rules (exported for the tests). */
export const CALM_CSS = `
.lw-calm *,.lw-calm *::before,.lw-calm *::after{transition:none !important;scroll-behavior:auto !important}
.lw-calm .lw-play,.lw-calm .lw-bubble.ready::after,.lw-calm .lw-bubble .pop,.lw-calm .lw-tuto-hand,.lw-calm .lw-tuto-ring,
.lw-calm .lw-spinner,.lw-calm .lw-quests .toggle.pulse,.lw-calm .lw-partyhud .bump,.lw-calm .lw-gate-box.lw-shake,
.lw-calm .lw-bite,.lw-calm .lw-underwater::before{animation:none !important}
.lw-calm .lw-bubble.ready::after{opacity:.8}
.lw-calm .lw-toast{animation-name:lw-calm-fade}
.lw-calm .lw-bravo{animation-name:lw-calm-fade}
.lw-calm .lw-photo .shot{animation-name:lw-calm-shot}
.lw-calm .lw-photo .flash.on{animation-name:lw-calm-flash}
@keyframes lw-calm-fade{0%{opacity:0}10%,80%{opacity:1}100%{opacity:0}}
@keyframes lw-calm-shot{0%{opacity:0;transform:translate(-50%,-50%)}12%,70%{opacity:1;transform:translate(-50%,-50%)}100%{opacity:0;transform:translate(-50%,-50%)}}
@keyframes lw-calm-flash{0%{opacity:.3}100%{opacity:0}}
`;

/** Adds the calm rules to the page (once). */
export function installMotionStyles(): void {
  if (installed) return;
  installed = true;
  const s = document.createElement('style');
  s.dataset.motion = 'calm';
  s.textContent = CALM_CSS;
  document.head.append(s);
}

/** True when the page runs with calm animations. */
export const isCalm = (): boolean => document.documentElement.classList.contains('lw-calm');

/**
 * Keeps `<html class="lw-calm">` in step with the setting and with the device's own choice (also
 * when the device's choice changes while the game runs). Returns the function to call when the setting changes.
 */
export function bindCalm(initial: boolean): (setting: boolean) => void {
  installMotionStyles();
  const query = window.matchMedia('(prefers-reduced-motion: reduce)');
  let setting = initial;
  const apply = () => document.documentElement.classList.toggle('lw-calm', setting || query.matches);
  query.addEventListener('change', apply);
  apply();
  return (next) => {
    setting = next;
    apply();
  };
}
