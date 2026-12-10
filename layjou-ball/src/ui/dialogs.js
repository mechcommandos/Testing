/* Dialogues : cadeau du jour, missions, réglages (portage de lib/ui/dialogs.dart). */
import { S } from '../core/store.js';
import { Flow } from '../core/retention.js';
import { Ads } from '../core/ads.js';
import { Purchases } from '../core/iap.js';
import { Sfx } from '../core/sfx.js';
import { AppConfig } from '../core/config.js';
import { Lang, t, tx, fmt, short } from '../core/i18n.js';
import { dailyRewards, missionDefs } from '../data/catalog.js';
import { pop, rewardPop, jelly, glass, coin, gem, toast, esc, C } from './dom.js';
import { icon } from './icons.js';

/* ------------------------------ cadeau du jour ------------------------------ */
export function showDaily(onChange = () => {}) {
  const st = Flow.dailyStatus();
  const day = (i) => {
    const r = dailyRewards[i];
    const done = st.claimable ? i < st.index : i <= st.index;
    const today = st.claimable && i === st.index;
    return `<div class="day${today ? ' today' : done ? ' done' : ''}${i === 6 ? ' wide' : ''}">
      <small>${fmt(t('Jour {n}', 'Day {n}'), { n: i + 1 })}</small>
      <span class="day-ic">${r.coins ? coin(22) : gem(22)}${r.chest ? `<span class="chest-mini">${icon('chest')}</span>` : ''}</span>
      <b>${r.coins ? short(r.coins) : r.credits}</b>${done ? `<i class="day-ok">${icon('check')}</i>` : ''}</div>`;
  };
  return pop({
    title: t('Cadeau du jour', 'Daily gift'), color: C.pink,
    body: `<p class="pop-text">${t('Reviens chaque jour : le 7e jour cache un coffre !', 'Come back every day: day 7 hides a chest!')}</p>
      <div class="days">${[0, 1, 2, 3, 4, 5, 6].map(day).join('')}</div>
      ${jelly({ label: st.claimable ? t('Récupérer', 'Claim') : t('Reviens demain !', 'Come back tomorrow!'), act: 'claim', color: C.green, expand: true, pulse: st.claimable, disabled: !st.claimable })}`,
    actions: {
      async claim(p) {
        const r = Flow.claimDaily();
        if (!r) return;
        Sfx.play('coin');
        p.close();
        onChange();
        await rewardPop(fmt(t('Jour {n}', 'Day {n}'), { n: r.index + 1 }), { coins: r.coins + (r.chest ? r.chest.coins : 0), credits: (r.r.credits || 0) + (r.chest ? r.chest.credits : 0) });
        onChange();
      },
    },
  }).done;
}

/* -------------------------------- missions -------------------------------- */
export function showMissions(onChange = () => {}) {
  Flow.ensureDaily();
  const body = () => {
    const bonus = Flow.missionsBonusReady();
    const rows = S.d.missions.map((m, i) => {
      const def = missionDefs.find((d) => d.id === m.id);
      const k = Math.min(1, m.p / m.n), done = m.p >= m.n;
      return glass(`<div class="mission"><div class="m-info"><b>${esc(fmt(tx(def.text), { n: m.n }))}</b>
        <div class="bar"><i style="width:${k * 100}%;--c:${done ? C.green : C.teal}"></i></div><small>${m.p}/${m.n}</small></div>
        ${jelly({ html: m.c ? icon('check') : `${coin(20)}<span>${m.r}</span>`, act: 'claim', data: { i }, h: 46, fs: 15, color: m.c ? C.off : C.green, pulse: done && !m.c, disabled: !done || m.c })}</div>`, { cls: 'pad10' });
    }).join('');
    return `${rows}${glass(`<div class="mission"><span class="m-chest">${icon('chest')}</span><b class="m-info">${t('Termine les 3 missions : coffre + 10 crédits', 'Finish all 3: chest + 10 credits')}</b>
      ${jelly({ label: S.d.bonusClaimed ? '✓' : t('Ouvrir', 'Open'), act: 'bonus', h: 42, fs: 16, color: C.goldDark, pulse: bonus, disabled: !bonus })}</div>`, { tint: C.gold, cls: 'pad10' })}
      <p class="pop-small">${t('Nouvelles missions chaque jour à minuit.', 'New missions every day at midnight.')}</p>`;
  };
  const p = pop({
    title: t('Missions du jour', 'Daily missions'), color: C.violet, body: body(),
    actions: {
      claim(api, b) {
        const m = S.d.missions[+b.dataset.i];
        if (Flow.claimMission(m) == null) return;
        Sfx.play('coin');
        api.el.querySelector('.pop-card').innerHTML = body();
        onChange();
      },
      bonus(api) {
        const loot = Flow.claimMissionsBonus();
        if (!loot) return;
        Sfx.play('win');
        api.el.querySelector('.pop-card').innerHTML = body();
        onChange();
        rewardPop(t('Coffre des missions', 'Mission chest'), loot);
      },
    },
  });
  return p.done;
}

/* -------------------------------- réglages -------------------------------- */
export function showSettings(onChange = () => {}) {
  const row = (label, key, on) => `<div class="set-row"><span>${label}</span><button class="switch tap${on ? ' on' : ''}" data-act="toggle" data-k="${key}"><i></i></button></div>`;
  const body = () => `${row(t('Sons', 'Sounds'), 'sound', S.d.sound)}${row(t('Vibrations', 'Haptics'), 'haptics', S.d.haptics)}${row('Français', 'lang', Lang.fr)}
    <div class="gap10"></div>${jelly({ label: t('Restaurer mes achats', 'Restore purchases'), icon: 'restore', act: 'restore', color: C.violet, expand: true, fs: 18 })}
    ${Ads.privacyOptionsRequired() ? `<div class="gap10"></div>${jelly({ label: t('Confidentialité des pubs', 'Ad privacy'), icon: 'privacy', act: 'privacy', color: C.teal, expand: true, fs: 18 })}` : ''}
    <p class="pop-small">${AppConfig.appName} ${AppConfig.version}${Purchases.sandbox ? ' · DEMO' : ''}<br>${fmt(t('{r} parties · {k} monstres vaincus', '{r} runs · {k} monsters defeated'), { r: S.d.runs, k: S.d.kills })}</p>`;
  return pop({
    title: t('Réglages', 'Settings'), body: body(),
    actions: {
      toggle(api, b) {
        const k = b.dataset.k;
        if (k === 'lang') { Lang.fr = !Lang.fr; S.d.lang = Lang.fr ? 'fr' : 'en'; } else S.d[k] = !S.d[k];
        S.save();
        api.el.querySelector('.pop-card').innerHTML = body();
        api.el.querySelector('.pop-title').textContent = t('Réglages', 'Settings');
        onChange();
      },
      async restore() { const n = await Purchases.restore(); toast(n ? t('Achats restaurés.', 'Purchases restored.') : t('Restauration demandée au store.', 'Restore requested from the store.')); },
      privacy() { Ads.showPrivacyOptions(); },
    },
  }).done;
}
