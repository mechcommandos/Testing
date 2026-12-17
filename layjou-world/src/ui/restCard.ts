let styled = false;
function style(): void {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = `
.lw-rest{position:fixed;inset:0;z-index:35;display:grid;place-items:center;padding:16px;background:#123c61cc;-webkit-user-select:none;user-select:none}
.lw-rest[hidden]{display:none}
.lw-rest-box{display:grid;justify-items:center;gap:10px;max-width:min(92vw,460px);padding:20px 24px 22px;border-radius:28px;background:#fff8ebf5;color:#123c61;text-align:center;box-shadow:0 8px 0 #123c6133,0 18px 40px #0c3a5a66}
.lw-rest-moon{font-size:clamp(64px,22vmin,120px);line-height:1}
.lw-rest-box h2{margin:0;font:800 calc(22px*var(--lw-scale))/1.2 system-ui,sans-serif}
.lw-rest-box p{margin:0;font:600 calc(16px*var(--lw-scale))/1.4 system-ui,sans-serif}
.lw-rest-box button{margin-top:6px;min-height:56px;padding:0 26px;border:3px solid #fff;border-radius:28px;background:linear-gradient(#ffc2d6,#f27fa9);color:#7a1f48;font:800 calc(17px*var(--lw-scale)) system-ui,sans-serif;box-shadow:0 4px 0 #b94f78}
.lw-rest-box button:focus-visible{outline:4px solid #16c3c6}
`;
  document.head.append(s);
}

/**
 * The break card: a moon, a sentence (read aloud by the game) and one button that only an adult
 * can use (the parental gate is asked before the game goes on).
 */
export class RestCard {
  private readonly root = document.createElement('div');
  private readonly title = document.createElement('h2');
  private readonly text = document.createElement('p');
  private readonly button = document.createElement('button');
  /** The adult's "continue" button was touched. */
  onContinue: () => void = () => undefined;

  constructor(host: HTMLElement) {
    style();
    this.root.className = 'lw-rest';
    this.root.hidden = true;
    this.root.setAttribute('role', 'alertdialog');
    this.root.setAttribute('aria-labelledby', 'lw-rest-title');
    const box = document.createElement('div');
    box.className = 'lw-rest-box';
    const moon = document.createElement('div');
    moon.className = 'lw-rest-moon';
    moon.textContent = '🌙';
    moon.setAttribute('aria-hidden', 'true');
    this.title.id = 'lw-rest-title';
    this.button.type = 'button';
    this.button.dataset.rest = 'continue';
    this.button.addEventListener('click', () => this.onContinue());
    box.append(moon, this.title, this.text, this.button);
    this.root.append(box);
    host.append(this.root);
  }

  get isOpen(): boolean {
    return !this.root.hidden;
  }

  open(title: string, text: string, button: string): void {
    this.title.textContent = title;
    this.text.textContent = text;
    this.button.textContent = button;
    this.root.hidden = false;
  }

  close(): void {
    this.root.hidden = true;
  }
}
