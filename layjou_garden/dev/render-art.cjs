// Génère assets/*.png (icône, premier plan adaptatif, fond, splash) : npm run dev (port 5173) puis node dev/render-art.cjs
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const jobs = [['icon', 1024, 'icon-only.png'], ['fg', 1024, 'icon-foreground.png'], ['bg', 1024, 'icon-background.png'], ['splash', 2732, 'splash.png'], ['splashdark', 2732, 'splash-dark.png']];
  for (const [k, s, f] of jobs) {
    const p = await b.newPage({ viewport: { width: s, height: s } });
    await p.goto(`http://127.0.0.1:5173/dev/art.html?k=${k}&s=${s}`); await p.waitForFunction(() => document.title === 'done', null, { timeout: 30000 });
    await (await p.$('#c')).screenshot({ path: path.join(__dirname, '..', 'assets', f), omitBackground: k === 'fg' });
    await p.close(); console.log('ok', f);
  }
  await b.close();
})();
