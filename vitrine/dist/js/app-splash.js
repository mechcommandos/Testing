(() => {
  const root = document.documentElement;
  const installed = location.protocol === 'app:'
    || document.referrer.startsWith('android-app://com.layjou.games')
    || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches
    || navigator.standalone === true;
  if (!installed && !matchMedia('(pointer: coarse)').matches) return;

  try {
    if (sessionStorage.getItem('layjou-splash-animated')) return;
  } catch {
    // L’accès au stockage peut être désactivé.
  }

  const screen = document.createElement('dialog');
  if (typeof screen.showModal !== 'function' || !root.classList.contains('booting')) return;
  screen.className = 'layjou-splash';
  screen.setAttribute('aria-label', 'Bienvenue dans Layjou');
  screen.innerHTML = `
    <div class="layjou-splash-scene">
      <img class="layjou-splash-logo" src="assets/img/wordmark.png" width="360" height="102" alt="Layjou.com">
      <div class="layjou-splash-character">
        <button type="button" class="layjou-splash-robot" aria-label="Dire coucou à Layjou">
          <img src="assets/img/splash-mascot.png" width="267" height="360" alt="">
          <span class="layjou-splash-antenna" aria-hidden="true"></span>
          <span class="layjou-splash-wink" aria-hidden="true"></span>
        </button>
        <span class="layjou-splash-greeting" role="status"></span>
      </div>
      <button type="button" class="layjou-splash-skip" autofocus>Passer</button>
    </div>`;

  const started = performance.now();
  const observer = new MutationObserver(closeWhenReady);
  let endTimer;
  let maxTimer;
  function dismiss() {
    observer.disconnect();
    clearTimeout(endTimer);
    clearTimeout(maxTimer);
    // close() restaure le focus d'avant l'ouverture, y compris après le routage.
    const focus = document.activeElement;
    screen.close();
    screen.remove();
    if (!root.classList.contains('booting') && screen.contains(focus)) {
      document.getElementById('main')?.focus({ preventScroll: true });
    }
  }

  function closeWhenReady() {
    if (root.classList.contains('booting')) return;
    observer.disconnect();
    const reduced = root.classList.contains('reduced-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const remaining = 1050 - (performance.now() - started);
    if (reduced || remaining <= 0) dismiss();
    else endTimer = setTimeout(dismiss, remaining);
  }

  screen.addEventListener('cancel', event => {
    event.preventDefault();
    dismiss();
  });
  screen.querySelector('.layjou-splash-skip').addEventListener('click', dismiss);
  screen.querySelector('.layjou-splash-robot').addEventListener('click', () => {
    const greeting = screen.querySelector('.layjou-splash-greeting');
    if (greeting.textContent) return;
    greeting.textContent = 'Coucou !';
    document.dispatchEvent(new Event('layjou:splash-greeting'));
  });

  document.body.append(screen);
  screen.showModal();
  observer.observe(root, { attributes: true, attributeFilter: ['class'] });
  maxTimer = setTimeout(dismiss, 2400);
  try {
    sessionStorage.setItem('layjou-splash-animated', '1');
  } catch {
    // L’animation reste utilisable sans stockage.
  }
})();
