// Génère les visuels : node social-posts/build.cjs  → social-posts/out/*.png (1080 × 1350)
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const posts = require('./posts.cjs');

const A = 'file://' + path.join(__dirname, 'assets');
const OUT = path.join(__dirname, 'out');

const THEMES = {
  blue:   { bg: 'linear-gradient(170deg,#e3f5ff 0%,#bfe6fb 55%,#a6dbf6 100%)', blob1: '#ffe68a', blob2: '#9fe8e4', tagA: '#9ff0ea', tagB: '#ffe27a', dot: '#22cbc3' },
  mint:   { bg: 'linear-gradient(170deg,#dffbf6 0%,#b8f1e8 55%,#9fe9de 100%)', blob1: '#ffe68a', blob2: '#ffd1e6', tagA: '#ffe27a', tagB: '#c9f3ff', dot: '#ff5fa2' },
  yellow: { bg: 'linear-gradient(170deg,#fffbe5 0%,#fff1b8 55%,#ffe78f 100%)', blob1: '#a9ecef', blob2: '#ffc4dd', tagA: '#a9ecef', tagB: '#ffc9e0', dot: '#22cbc3' },
  lilac:  { bg: 'linear-gradient(170deg,#f3ecff 0%,#e3d6ff 55%,#d4c2fb 100%)', blob1: '#a9ecef', blob2: '#ffe68a', tagA: '#ffe27a', tagB: '#a9ecef', dot: '#ff5fa2' },
  pink:   { bg: 'linear-gradient(170deg,#fff0f8 0%,#fcdcef 55%,#f6c9e6 100%)', blob1: '#b9f0f5', blob2: '#d9c6ff', tagA: '#8fe8e0', tagB: '#8fe8e0', dot: '#ff5fa2' },
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/« /g, '«\u00a0').replace(/ ([»?!:;])/g, '\u00a0$1').replace(/(\d) ans/g, '$1\u00a0ans');

function cardsHtml(p, t) {
  if (p.layout === 'age') {
    return `<div class="grid">${p.cards.map((c, i) => `
      <div class="card">
        <div class="tag" style="background:${[0, 3].includes(i) ? t.tagA : t.tagB}">${esc(c.tag)}</div>
        <ul class="fit">${c.items.map((x) => `<li>${p.quote ? esc('« ' + x + ' »') : esc(x)}</li>`).join('')}</ul>
      </div>`).join('')}</div>`;
  }
  if (p.layout === 'icon') {
    return `<div class="grid">${p.cards.map((c) => `
      <div class="card icon-card">
        <div class="ihead"><div class="icon" style="background:${t.blob1}55">${c.icon}<span class="spark">✦</span></div>
        <div class="ititle">${esc(c.title)}</div></div>
        <div class="itext fit">${esc(c.text)}</div>
      </div>`).join('')}</div>`;
  }
  if (p.layout === 'promo') {
    return `<div class="grid promo">${p.games.map((g) => `
      <div class="card game">
        <div class="thumb" style="background-image:url(${A}/img/${g.img}.webp)"><span class="agebadge">${g.age}</span></div>
        <div class="gname">${esc(g.name)}</div>
      </div>`).join('')}</div>
      <div class="checks">${p.checks.map((c) => `<span class="check"><b style="background:${t.dot}">✓</b>${esc(c)}</span>`).join('')}</div>`;
  }
  if (p.layout === 'quiz') {
    return `<div class="quiz">${p.rows.map((r, i) => `
      <div class="card qrow">
        <div class="tag" style="background:${i % 2 ? t.tagB : t.tagA}">${r.tag.split(' · ').map((x, k) => k ? `<small>${esc(x)}</small>` : esc(x)).join('<br>')}</div>
        <div class="tiles">${r.tiles.map((x, j) => `<div class="tile"><span class="letter">${'ABCD'[j]}</span><span class="${/^\d+$/.test(x) ? 'num' : 'emo'}">${x}</span></div>`).join('')}</div>
      </div>`).join('')}</div>`;
  }
}

function html(p) {
  const t = THEMES[p.theme];
  const mascot = p.mascot === 'pouce' ? 'mascot-pouce.png' : 'mascot-classic.webp';
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face{font-family:F;font-weight:600;src:url(${A}/fonts/fredoka-latin-600-normal.woff2)}
@font-face{font-family:F;font-weight:700;src:url(${A}/fonts/fredoka-latin-700-normal.woff2)}
@font-face{font-family:N;font-weight:700;src:url(${A}/fonts/nunito-latin-700-normal.woff2)}
@font-face{font-family:N;font-weight:800;src:url(${A}/fonts/nunito-latin-800-normal.woff2)}
*{box-sizing:border-box;margin:0;padding:0}
body{width:1080px;height:1350px;overflow:hidden;background:${t.bg};font-family:N,'Noto Color Emoji',sans-serif;color:#0d1b4c;position:relative}
.blob{position:absolute;border-radius:50%}
.b1{width:420px;height:420px;right:-170px;top:-190px;background:${t.blob1};opacity:.85}
.b2{width:300px;height:300px;left:-140px;bottom:-150px;background:${t.blob2};opacity:.8}
.b3{width:220px;height:220px;right:-90px;bottom:-110px;background:${t.blob1};opacity:.7}
.dots{position:absolute;inset:0;background-image:radial-gradient(#ffffff66 2px,transparent 2.5px);background-size:46px 46px;mask-image:linear-gradient(180deg,#000 0,transparent 45%)}
.logo{position:absolute;left:62px;top:52px;width:250px}
.spk{position:absolute;left:318px;top:44px;font:700 40px F;color:#ffc928;transform:rotate(15deg)}
.head{position:absolute;left:60px;top:140px;width:640px;height:${p.layout === 'promo' ? 440 : 420}px;display:flex;flex-direction:column;justify-content:center}
h1{font-family:F;font-weight:700;line-height:1.02;letter-spacing:-1.5px;color:#0d1b4c;font-size:104px}
.sub{margin-top:18px;font:700 44px F;color:#0d1b4c}
.sub span{background:#fff;border-radius:40px;padding:6px 26px;box-shadow:0 6px 0 #0d1b4c14}
.underline{width:250px;height:14px;border-radius:10px;background:#ffcf2e;margin-top:20px}
.mascot{position:absolute;right:24px;top:40px;height:${p.mascot === 'pouce' ? 520 : 540}px;filter:drop-shadow(0 18px 20px #0d1b4c33)}
.zone{position:absolute;left:44px;right:44px;top:572px;height:600px}
.grid{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:26px;height:100%}
.card{background:#fffffff2;border-radius:42px;box-shadow:0 10px 0 #0d1b4c10,0 18px 40px #0d1b4c1c;padding:30px 30px 26px;overflow:hidden;display:flex;flex-direction:column}
.tag{align-self:flex-start;font:700 42px F;padding:2px 28px 4px;border-radius:40px;margin-bottom:14px;white-space:nowrap}
ul{list-style:none;font-weight:800;font-size:33px;line-height:1.16}
li{position:relative;padding-left:38px;margin-bottom:10px}
li:before{content:'';position:absolute;left:4px;top:12px;width:20px;height:20px;border-radius:50%;background:${t.dot}}
.icon-card{padding:26px 28px}
.ihead{display:flex;align-items:center;gap:18px;margin-bottom:16px}
.icon{flex:none;width:122px;height:122px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:66px;position:relative}
.spark{position:absolute;top:-8px;right:-4px;font-size:30px;color:#ffc928;font-family:F}
.ititle{font:700 42px/1.02 F;letter-spacing:-.5px}
.itext{font-weight:700;font-size:34px;line-height:1.22}
.promo{gap:22px}.zp{top:660px;height:510px}.zp .checks{top:-72px}
.game{padding:16px}
.thumb{flex:1;border-radius:28px;background-size:cover;background-position:center;position:relative}
.agebadge{position:absolute;left:12px;top:12px;background:#ffe27a;font:700 28px F;padding:2px 16px;border-radius:30px}
.gname{font:700 31px F;text-align:center;padding-top:12px}
.checks{position:absolute;left:0;right:0;top:-70px;display:flex;justify-content:center;gap:14px}
.check{background:#fff;border-radius:40px;padding:8px 22px 8px 10px;font-weight:800;font-size:28px;display:flex;align-items:center;gap:10px;box-shadow:0 6px 0 #0d1b4c10}
.check b{color:#fff;width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:24px}
.quiz{display:flex;flex-direction:column;gap:22px;height:100%}
.qrow{flex:1;flex-direction:row;align-items:center;gap:20px;padding:18px 26px}
.qrow .tag small{font-size:26px;font-family:N;font-weight:800}.qrow .tag{margin:0;font-size:36px;width:210px;white-space:normal;text-align:center;line-height:1.05;padding:10px 14px;align-self:center}
.tiles{flex:1;display:flex;gap:16px}
.tile{flex:1;height:128px;border-radius:28px;background:#f4f7ff;border:4px solid #e2e9fb;display:flex;align-items:center;justify-content:center;position:relative}
.letter{position:absolute;top:-14px;left:-10px;width:44px;height:44px;border-radius:50%;background:#0d1b4c;color:#fff;font:700 26px/44px F;text-align:center}
.emo{font-size:70px}.num{font:700 62px F}
.foot{position:absolute;left:0;right:0;bottom:62px;display:flex;justify-content:center}
.pill{background:#ffe27a;border-radius:60px;padding:16px 56px 20px;font:700 48px F;box-shadow:0 8px 0 #e9b92a,0 18px 30px #0d1b4c22;position:relative;white-space:nowrap}
.pill:before,.pill:after{content:'✦';position:absolute;top:14px;font-size:40px;color:#ffc928}
.pill:before{left:-62px}.pill:after{right:-62px}
.meta{position:absolute;left:0;right:0;bottom:20px;text-align:center;font-weight:800;font-size:24px;color:#0d1b4caa}
</style></head><body>
<div class="dots"></div><div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div>
<img class="logo" src="${A}/img/logo.png">
<img class="mascot" src="${A}/img/${mascot}">
<div class="head"><h1 id="t">${esc(p.title)}</h1>${p.subtitle ? `<div class="sub"><span>${esc(p.subtitle)}</span></div>` : '<div class="underline"></div>'}</div>
<div class="zone${p.layout === 'promo' ? ' zp' : ''}">${cardsHtml(p, t)}</div>
<div class="foot"><div class="pill" id="pill">${esc(p.footer)}</div></div>
<div class="meta">📌 Enregistre ce post · Abonne-toi pour plus d’idées</div>
<script>
// Ajuste les tailles pour que tout tienne sans débordement.
document.fonts.ready.then(()=>{
const h=document.querySelector('.head'),t=document.getElementById('t');let s=104;
const need=()=>[...h.children].reduce((a,c)=>a+c.offsetHeight,0)+30;
while((t.scrollWidth>h.clientWidth||need()>h.clientHeight)&&s>56){s-=2;t.style.fontSize=s+'px'}
const cs=[...document.querySelectorAll('.card')].filter(c=>c.querySelector('.fit'));
if(cs.length){let z=parseFloat(getComputedStyle(cs[0].querySelector('.fit')).fontSize);
 const over=()=>cs.some(c=>c.scrollHeight>c.clientHeight+1);
 while(over()&&z>22){z-=1;cs.forEach(c=>c.querySelector('.fit').style.fontSize=z+'px')}}
const p=document.getElementById('pill');let z=48;while(p.offsetWidth>900&&z>30){z-=2;p.style.fontSize=z+'px'}
document.body.dataset.ready=1});
</script></body></html>`;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  const only = process.argv[2];
  for (const p of posts) {
    if (only && !p.id.startsWith(only)) continue;
    const file = path.join(OUT, p.id + '.html');
    fs.writeFileSync(file, html(p));
    await page.goto('file://' + file);
    await page.waitForSelector('body[data-ready]');
    await page.waitForTimeout(100);
    await page.screenshot({ path: path.join(OUT, p.id + '.png') });
    fs.unlinkSync(file);
    console.log('ok', p.id);
  }
  await browser.close();
})();
