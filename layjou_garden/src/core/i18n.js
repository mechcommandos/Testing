/* LayJou Garden — textes FR / EN. La langue suit l'appareil (modifiable dans les réglages). */
import { S } from './state.js';

const D = {
  ok: ['OK', 'OK'], cancel: ['Annuler', 'Cancel'], close: ['Fermer', 'Close'], later: ['Plus tard', 'Later'], claim: ['Récupérer', 'Claim'],
  cont: ['Continuer', 'Continue'], home: ['Accueil', 'Home'], retry: ['Réessayer', 'Retry'], next_stage: ['Niveau suivant', 'Next stage'],
  free: ['Gratuit', 'Free'], owned: ['Possédé', 'Owned'], equipped: ['Équipé', 'Equipped'], equip: ['Équiper', 'Equip'], buy: ['Acheter', 'Buy'],
  locked: ['Verrouillé', 'Locked'], sk_plain: ['Nouvelle peinture pour Layjou', 'A fresh paint job for Layjou'], sk_rainbow: ['Couleurs animées en continu', 'Colors shift continuously'], sk_stars: ['Visière étoilée scintillante', 'Twinkling starry visor'],
  level: ['Niveau', 'Level'], lv: ['Niv.', 'Lv.'], max: ['MAX', 'MAX'], coins: ['Pièces', 'Coins'], credits: ['Crédits', 'Credits'],
  no_coins: ['Pas assez de pièces', 'Not enough coins'], no_credits: ['Pas assez de crédits', 'Not enough credits'],
  ad_none: ['Aucune vidéo disponible pour le moment', 'No video available right now'], get_more: ['En obtenir', 'Get more'],

  tab_shop: ['Boutique', 'Shop'], tab_hangar: ['Hangar', 'Hangar'], tab_fight: ['Jouer', 'Play'], tab_lab: ['Atelier', 'Workshop'], tab_map: ['Jardins', 'Gardens'],

  play: ['JOUER', 'PLAY'], h_stage: ['Jardin {w} · Niveau {n}', 'Garden {w} · Stage {n}'], h_boss: ['FÊTE', 'PARTY'],
  h_clear: ['Tous les jardins sont en fleurs !', 'Every garden is in bloom!'], h_replay: ['REJOUER', 'REPLAY'],
  h_arena: ['Jardin infini', 'Endless Garden'], h_arena_best: ['Record : {n} emplacements', 'Best: {n} spots'], h_arena_lock: ['Termine la fête du jardin 1', 'Finish the garden 1 party'],
  home_rewards: ['Récompenses', 'Rewards'],
  h_daily: ['Cadeau', 'Gift'], h_wheel: ['Roue', 'Wheel'], h_missions: ['Missions', 'Missions'], h_chest: ['Coffre', 'Chest'], h_ready: ['Prêt !', 'Ready!'],
  h_power: ['Puissance', 'Power'], h_streak: ['Série ×{m}', 'Streak ×{m}'], h_boost: ['Départ boosté', 'Boosted start'],
  h_boost_tip: ['Ta prochaine partie démarre avec une compétence en plus', 'Your next run starts with an extra skill'],

  b_go: ['GO !', 'GO!'], b_perfect: ['PARFAIT !', 'PERFECT!'], b_block: ['BLOQUÉ', 'BLOCKED'], b_dodge: ['ESQUIVE !', 'DODGE!'],
  b_break: ['GARDE BRISÉE', 'GUARD BROKEN'], b_stun: ['SONNÉ !', 'STUNNED!'], b_weak: ['POINT FAIBLE !', 'WEAK SPOT!'],
  b_enrage: ['ENRAGÉ !', 'ENRAGED!'], b_ult: ['SUPER CŒUR !', 'SUPER HEART!'], b_wave: ['VAGUE', 'WAVE'],
  hint_punch: ['Tape pour frapper !', 'Tap to punch!'], hint_block: ['Maintiens le bouclier !', 'Hold the shield!'],
  hint_dodge: ['Attaque rouge : esquive !', 'Red attack: dodge!'], hint_ult: ['Super Cœur prêt !', 'Super Heart ready!'],
  c_punch: ['Frappe', 'Punch'], c_weapon: ['Arme', 'Weapon'], c_ult: ['Super', 'Super'], c_block: ['Parer', 'Block'], c_dodge: ['Esquive', 'Dodge'],
  combo: ['COMBO', 'COMBO'], stun_bar: ['Étourdissement', 'Stun'], wave_n: ['Vague {n}', 'Wave {n}'],
  pause: ['Pause', 'Paused'], resume: ['Reprendre', 'Resume'], quit: ['Abandonner', 'Quit'],

  rv_title: ['Continuer ?', 'Continue?'], rv_sub: ['Reviens avec {pct} % de PV et une onde de choc qui repousse les monstres', 'Come back with {pct}% HP and a shockwave that blasts monsters away'],
  rv_video: ['Vidéo gratuite', 'Free video'], rv_no: ['Non merci', 'No thanks'],

  r_victory: ['JARDIN EN FLEURS !', 'GARDEN IN BLOOM!'], r_defeat: ['DÉFAITE', 'DEFEAT'], r_arena: ['JARDIN INFINI', 'ENDLESS GARDEN'],
  r_waves: ['{n} emplacement(s) débloqué(s)', '{n} spot(s) unlocked'], r_record: ['Nouveau record !', 'New record!'],
  r_double: ['Doubler', 'Double'], r_doubled: ['Doublé !', 'Doubled!'], r_first: ['1re victoire ×2', 'First clear ×2'],
  r_streak: ['Série de session ×{m}', 'Session streak ×{m}'], r_streak_next: ['Encore une partie → ×{m}', 'One more run → ×{m}'],
  r_consolation: ['Lot de consolation', 'Consolation prize'], r_upgrade: ['Améliorer', 'Upgrade'], r_world: ['Nouveau jardin débloqué !', 'New garden unlocked!'],
  r_arena_unlock: ['Jardin infini débloqué !', 'Endless Garden unlocked!'], r_goal: ['Prochain objectif', 'Next goal'],
  r_champion: ['Skin « Champion Glitch » débloqué !', '"Glitch Champion" skin unlocked!'],
  tip_defend: ['Astuce : maintiens le bouclier quand l’icône jaune apparaît, esquive quand elle est rouge.', 'Tip: hold the shield when the yellow icon shows, dodge when it’s red.'],
  tip_weak: ['Astuce : touche les cibles dorées sur le monstre pour des coups critiques.', 'Tip: tap the golden targets on the monster for critical hits.'],
  tip_ult: ['Astuce : remplis la jauge rose puis lance le Super Cœur !', 'Tip: fill the pink gauge, then unleash the Super Heart!'],
  tip_stun: ['Astuce : une parade au dernier moment étourdit l’ennemi.', 'Tip: a last-moment block stuns the enemy.'],
  tip_upgrade: ['Astuce : l’Étal de luxe et le Grand panier du Labo font gagner beaucoup plus.', 'Tip: the Lab’s Fancy Stall and Big Basket earn you much more.'],

  g_mission: ['Mission : plus que {left} !', 'Mission: only {left} to go!'], g_mission_done: ['Mission terminée : récupère ta récompense', 'Mission complete: claim your reward'],
  g_upgrade: ['Plus que {left} pièces pour « {name} »', 'Only {left} coins for “{name}”'], g_upgrade_ready: ['Amélioration « {name} » disponible !', '“{name}” upgrade available!'],
  g_item: ['Plus que {left} pièces pour {name}', 'Only {left} coins to get {name}'], g_item_ready: ['Tu peux t’offrir {name} !', 'You can afford {name}!'],
  g_level: ['Niveau {lvl} dans {left} XP', 'Level {lvl} in {left} XP'], g_boss: ['Grande fête dans {n} niveau(x)', 'Big party in {n} stage(s)'], g_boss_now: ['La grande fête t’attend !', 'The big party awaits!'],
  g_chest: ['Coffre de session dans {n} victoire(s)', 'Session chest in {n} win(s)'],

  s_offers: ['Offres', 'Offers'], s_free: ['Crédits gratuits', 'Free credits'], s_free_left: ['{n} restante(s) aujourd’hui', '{n} left today'],
  s_free_none: ['Reviens demain !', 'Come back tomorrow!'], s_coins: ['Packs de pièces', 'Coin packs'],
  s_starter: ['Pack de Départ', 'Starter Pack'], s_starter_desc: ['Skin Galaxie + Couronne Cosmique + 300 crédits + 5 000 pièces + sans pubs', 'Galaxy skin + Cosmic Crown + 300 credits + 5,000 coins + no ads'],
  s_noads: ['Sans Pubs', 'No Ads'], s_noads_desc: ['Supprime les pubs entre les parties, pour toujours', 'Removes ads between runs, forever'],
  s_popular: ['Populaire', 'Popular'], s_best: ['Meilleure offre', 'Best value'], s_bought: ['Acheté', 'Purchased'],
  s_thanks: ['Merci ! Achat réussi', 'Thank you! Purchase complete'], s_fail: ['Achat impossible pour le moment', 'Purchase unavailable right now'], s_pending: ['Paiement en attente de validation', 'Payment pending approval'],
  s_restore: ['Restaurer les achats', 'Restore purchases'], s_restored: ['{n} achat(s) restauré(s)', '{n} purchase(s) restored'],

  hg_skin: ['Skins', 'Skins'], hg_accessory: ['Accessoires', 'Accessories'], hg_weapon: ['Armes', 'Weapons'],
  hg_watch: ['Regarder ({p}/{n})', 'Watch ({p}/{n})'], hg_stage: ['Termine le dernier jardin', 'Finish the last garden'], hg_unlocked: ['Débloqué !', 'Unlocked!'],
  perk_atk: ['+{n} % prix de vente', '+{n}% selling price'], perk_hp: ['Panier +{n} %', 'Basket +{n}%'], perk_crit: ['Fleurs +{n} % plus rapides', 'Flowers {n}% faster'],
  perk_energy: ['+{n} % vitesse (½)', '+{n}% speed (½)'], perk_dodge: ['+{n} % vitesse', '+{n}% speed'],
  perk_coins: ['+{n} % pièces', '+{n}% coins'], perk_xp: ['+{n} % XP', '+{n}% XP'], perk_none: ['Style pur', 'Pure style'],
  w_dmg: ['Dégâts', 'Damage'], w_cd: ['Cadence', 'Fire rate'], w_stun: ['Zone', 'Area'],

  lab_title: ['Atelier du jardinier', 'Gardener’s Workshop'], lab_cap: ['Niveau joueur {n} requis', 'Player level {n} required'],
  lab_atk: ['VENTE', 'SALES'], lab_hp: ['PANIER', 'BASKET'], lab_crit: ['POUSSE', 'GROWTH'], lab_super: ['VITESSE', 'SPEED'],

  map_title: ['Carte des jardins', 'Garden Map'], map_locked: ['Termine le jardin précédent', 'Finish the previous garden'], st_reward: ['Récompenses', 'Rewards'],

  d_title: ['Cadeau du jour', 'Daily Gift'], d_day: ['Jour {n}', 'Day {n}'], d_sub: ['Reviens chaque jour : le jour 7 offre un méga coffre !', 'Come back every day: day 7 gives a mega chest!'], d_done: ['Reviens demain !', 'Come back tomorrow!'],
  m_title: ['Missions du jour', 'Daily Missions'], m_bonus: ['Bonus : les 3 missions', 'Bonus: all 3 missions'], m_reset: ['Nouvelles missions dans {t}', 'New missions in {t}'],
  wh_title: ['Roue de la chance', 'Lucky Wheel'], wh_free: ['Tour gratuit', 'Free spin'], wh_ad: ['Tour bonus ({n})', 'Bonus spin ({n})'], wh_none: ['Reviens demain', 'Come back tomorrow'], wh_boost: ['Départ boosté', 'Boosted start'],
  ch_title: ['Coffre !', 'Chest!'], ch_session: ['Coffre de session', 'Session chest'], ch_free: ['Coffre gratuit', 'Free chest'], ch_mega: ['Méga coffre', 'Mega chest'], ch_missions: ['Coffre des missions', 'Missions chest'],
  cb_title: ['Content de te revoir !', 'Welcome back!'], cb_sub: ['Layjou t’a gardé un cadeau', 'Layjou saved a gift for you'],
  lu_title: ['NIVEAU {n} !', 'LEVEL {n}!'], lu_sub: ['Plafond d’améliorations augmenté', 'Upgrade cap raised'],
  np_title: ['Ne rate aucun cadeau', 'Never miss a gift'], np_sub: ['Activer les rappels du cadeau du jour et des coffres ?', 'Turn on reminders for daily gifts and chests?'], np_yes: ['Activer', 'Turn on'],
  n_daily_t: ['Ton cadeau du jour t’attend 🎁', 'Your daily gift is waiting 🎁'], n_daily_b: ['Layjou a préparé ta récompense. Garde ta série !', 'Layjou has your reward ready. Keep your streak!'],
  n_chest_t: ['Coffre gratuit prêt !', 'Free chest ready!'], n_chest_b: ['Ouvre-le avant ta prochaine partie.', 'Open it before your next run.'],
  n_back_t: ['Layjou a besoin de toi !', 'Layjou needs you!'], n_back_b: ['Tes fleurs ont poussé et les clients attendent !', 'Your flowers have grown and customers are waiting!'],
  set_title: ['Réglages', 'Settings'], set_sfx: ['Effets sonores', 'Sound effects'], set_music: ['Musique', 'Music'], set_haptics: ['Vibrations', 'Haptics'],
  set_notif: ['Rappels', 'Reminders'], set_lang: ['Langue', 'Language'], set_privacy: ['Confidentialité des pubs', 'Ad privacy options'],
  boost_on: ['Départ boosté activé !', 'Boosted start active!'], mission_done: ['Mission terminée !', 'Mission complete!'],
  c_turbo: ['Turbo', 'Turbo'], sn_hint: ['Pose le doigt et glisse pour diriger LayJou !', 'Touch and slide to steer LayJou!'],
  sn_wave: ['Vague {n}/{m}', 'Wave {n}/{m}'], sn_guardian: ['GARDIEN', 'GUARDIAN'],
  lu_title_run: ['NIVEAU {n} !', 'LEVEL {n}!'], lu_pick: ['Choisis une amélioration', 'Pick an upgrade'], lu_new: ['Nouveau segment armé', 'New armed segment'],
  lu_up: ['Niveau {a} → {b}', 'Level {a} → {b}'], lu_seg: ['Segment', 'Segment'], lu_reroll: ['Relancer', 'Reroll'],
  ps_power: ['Gros cœur', 'Big Heart'], ps_haste: ['Cadence', 'Fire Rate'], ps_speed: ['Moteur', 'Engine'], ps_magnet: ['Aimant', 'Magnet'],
  ps_armor: ['Blindage', 'Plating'], ps_regen: ['Auto-réparation', 'Self-repair'], ps_crit: ['Œil de lynx', 'Eagle Eye'], ps_heal: ['Réparation', 'Repair'],
  psd_power: ['+15 % de dégâts', '+15% damage'], psd_haste: ['Les armes tirent 12 % plus vite', 'Weapons fire 12% faster'], psd_speed: ['+10 % de vitesse', '+10% speed'],
  psd_magnet: ['Attire les gemmes de plus loin', 'Pulls gems from farther away'], psd_armor: ['+15 % PV max, −8 % dégâts subis', '+15% max HP, −8% damage taken'],
  psd_regen: ['Régénère des PV en continu', 'Regenerates HP over time'], psd_crit: ['+5 % de coups critiques', '+5% critical hits'], psd_heal: ['Soigne 40 % des PV', 'Heals 40% HP'],
  tip_grow: ['Astuce : ramasse les gemmes bleues, chaque niveau peut ajouter un segment armé.', 'Tip: grab blue gems — every level can add an armed segment.'],
  tip_turbo: ['Astuce : le Turbo te rend invincible et écrase les monstres sur ton passage.', 'Tip: Turbo makes you invincible and rams monsters out of the way.'],
  tip_gems: ['Astuce : tourne autour des groupes de monstres pour les toucher avec tous tes segments.', 'Tip: circle around monster groups so every segment can hit them.'],
  g_hint: ['Glisse pour marcher : cueille les fleurs et vends-les à l’étal !', 'Slide to walk: pick flowers and sell them at the stall!'],
  g_spots: ['{n} emplacements', '{n} spots'], g_gift: ['Coup de pouce', 'Helping hand'], g_boost: ['Gains ×2', 'Earnings ×2'], g_shop: ['Fleurs', 'Flowers'],
  g_truck_late: ['Le camion va partir !', 'The truck is leaving!'], g_truck_sub: ['Il manque encore des fleurs. Le faire patienter ?', 'Some flowers are still missing. Make it wait?'],
  g_truck_video: ['+30 s (vidéo)', '+30 s (video)'], g_truck_no: ['Tant pis', 'Never mind'],
  g_offline: ['Tes robots ont jardiné pendant {m} min !', 'Your robots gardened for {m} min!'], g_offline_x2: ['Doubler (vidéo)', 'Double (video)'],
  g_quit: ['Retour à l’accueil', 'Back to home'], g_quit_arena: ['Terminer', 'Finish'], g_saved: ['Ton jardin est sauvegardé : tu reprendras ici.', 'Your garden is saved: you’ll continue from here.'],
  st_fight: ['Jouer', 'Play'], st_cleared: ['Terminé', 'Cleared'],
};

export function lang() {
  const s = S.data.settings.lang;
  if (s === 'fr' || s === 'en') return s;
  return (navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

export function t(key, vars) {
  const e = D[key];
  let str = e ? e[lang() === 'fr' ? 0 : 1] : key;
  if (vars) for (const k of Object.keys(vars)) str = str.replace('{' + k + '}', vars[k]);
  return str;
}

/** Texte localisé d'un objet de données `{ fr, en }` (ou chaîne brute). */
export const L = (o) => (o && typeof o === 'object' ? o[lang()] || o.fr : o);
export const hasKey = (k) => k in D;
