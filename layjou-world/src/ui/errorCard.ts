let styled = false;
function style(): void {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = `
.lw-errorcard{display:grid;justify-items:center;gap:10px;max-width:min(92vw,460px);padding:20px 24px 22px;border-radius:28px;background:#fff8eb;color:#123c61;text-align:center;box-shadow:0 8px 0 #123c6133,0 18px 40px #0c3a5a55;-webkit-user-select:none;user-select:none}
.lw-errorcard .pic{font-size:clamp(56px,18vmin,104px);line-height:1}
.lw-errorcard h2{margin:0;font:800 22px/1.2 system-ui,sans-serif}
.lw-errorcard p{margin:0;font:600 16px/1.4 system-ui,sans-serif}
.lw-errorcard small{max-width:100%;overflow-wrap:anywhere;font:500 11px/1.3 ui-monospace,monospace;opacity:.6}
.lw-errorcard button{margin-top:6px;min-height:56px;padding:0 28px;border:3px solid #fff;border-radius:28px;background:linear-gradient(#a8e8c2,#5fc493);color:#0d4a2c;font:800 18px system-ui,sans-serif;box-shadow:0 4px 0 #3f9f70}
.lw-errorcard button:focus-visible{outline:4px solid #16c3c6}
.lw-stuck{position:fixed;inset:0;z-index:50;display:grid;place-items:center;padding:16px;background:#123c61cc}
`;
  document.head.append(s);
}

export interface ErrorCardText {
  title: string;
  text: string;
  button: string;
  /** For the adult: the technical message, small. */
  details?: string;
}

/**
 * A friendly stop: a cloud, one sentence, one big button that tries again, and the technical message
 * in small letters for the adult. Used when the game cannot start and when it gets stuck.
 */
export function errorCard(text: ErrorCardText, onRetry: () => void): HTMLDivElement {
  style();
  const card = document.createElement('div');
  card.className = 'lw-errorcard';
  card.setAttribute('role', 'alert');
  const pic = document.createElement('div');
  pic.className = 'pic';
  pic.setAttribute('aria-hidden', 'true');
  pic.textContent = '☁️';
  const title = document.createElement('h2');
  title.textContent = text.title;
  const body = document.createElement('p');
  body.textContent = text.text;
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.retry = '';
  button.textContent = text.button;
  button.addEventListener('click', onRetry);
  card.append(pic, title, body, button);
  if (text.details) {
    const small = document.createElement('small');
    small.dataset.details = '';
    small.textContent = text.details;
    card.append(small);
  }
  return card;
}

/** The card over the whole game, for a game that runs but cannot go on. */
export function stuckOverlay(host: HTMLElement, text: ErrorCardText, onRetry: () => void): HTMLDivElement {
  const over = document.createElement('div');
  over.className = 'lw-stuck';
  over.append(errorCard(text, onRetry));
  host.append(over);
  return over;
}
