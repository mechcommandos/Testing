/* Compétences roguelite proposées à chaque niveau de partie (3 au choix). Reprises de lib/game/skills.dart. */
const T = (fr, en) => ({ fr, en });
const D = (id, name, desc, max, tier, icon, color, offensive = true) => ({ id, name, desc, max, tier, icon, color, offensive });

export const skillDefs = {
  multi: D('multi', T('Multi-balle', 'Multi-ball'), [T('+1 balle par volée', '+1 ball per volley')], 6, 'common', 'scatter', '#ff5c9d'),
  power: D('power', T('Gros cœur', 'Big Heart'), [T('+20 % de dégâts', '+20% damage')], 5, 'common', 'heart', '#ff4f7b'),
  fan: D('fan', T('Éventail', 'Fan Shot'), [T('+2 balles en diagonale à chaque volée', '+2 diagonal balls every volley')], 2, 'rare', 'split', '#ffb13d'),
  fire: D('fire', T('Balles de feu', 'Fire Balls'), [T('20 % de chances d’enflammer', '20% chance to ignite'), T('32 % de chances d’enflammer', '32% chance to ignite'), T('45 % de chances, brûlure +50 %', '45% chance, +50% burn')], 3, 'rare', 'fire', '#ff7a2f'),
  ice: D('ice', T('Givre', 'Frost'), [T('10 % de chances de geler', '10% chance to freeze'), T('17 % de chances de geler', '17% chance to freeze'), T('25 % de chances de geler', '25% chance to freeze')], 3, 'rare', 'snow', '#7fd8ff'),
  bolt: D('bolt', T('Éclair en chaîne', 'Chain Lightning'), [T('15 % : l’éclair touche 2 monstres', '15%: lightning hits 2 monsters'), T('22 % : 3 monstres', '22%: 3 monsters'), T('30 % : 4 monstres', '30%: 4 monsters')], 3, 'epic', 'bolt', '#b58cff'),
  bomb: D('bomb', T('Monstres explosifs', 'Explosive Foes'), [T('Les monstres explosent à leur mort (40 %)', 'Monsters explode on death (40%)'), T('Explosion plus forte (65 %)', 'Bigger blast (65%)')], 2, 'epic', 'burst', '#ff5a4a'),
  crit: D('crit', T('Œil de lynx', 'Eagle Eye'), [T('+10 % de coups critiques (×2)', '+10% critical hits (×2)')], 3, 'common', 'target', '#ffd24a'),
  pierce: D('pierce', T('Perce-blindage', 'Armor Piercer'), [T('15 % de chances de transpercer', '15% chance to pierce'), T('28 % de chances de transpercer', '28% chance to pierce'), T('40 %, et ignore le bouclier des Pinz', '40%, and ignores Pinz shields')], 3, 'rare', 'arrowUp', '#39e4ff'),
  giant: D('giant', T('Balles géantes', 'Giant Balls'), [T('Balles +25 % plus grosses, +15 % de dégâts', 'Balls 25% bigger, +15% damage')], 2, 'common', 'circle', '#8be33a'),
  heal: D('heal', T('Réparation', 'Repair'), [T('Soigne 35 % des PV', 'Heals 35% HP')], 99, 'common', 'heal', '#3ddc97', false),
  maxhp: D('maxhp', T('Blindage cœur', 'Heart Armor'), [T('+25 % de PV max', '+25% max HP')], 3, 'common', 'shield', '#4aa8ff', false),
  vamp: D('vamp', T('Câlin vampire', 'Vampire Hug'), [T('Soigne 1,5 % des PV par monstre vaincu', 'Heal 1.5% HP per monster defeated')], 2, 'rare', 'drop', '#d6418a', false),
  floor: D('floor', T('Trampoline', 'Trampoline'), [T('Chaque balle rebondit une fois sur le sol', 'Each ball bounces once off the floor')], 1, 'epic', 'trend', '#1cc3d2'),
  speed: D('speed', T('Turbo', 'Turbo'), [T('Balles 20 % plus rapides', 'Balls 20% faster')], 2, 'common', 'speed', '#ff9a3d'),
  shield: D('shield', T('Bulle d’amour', 'Love Bubble'), [T('Une bulle bloque 1 attaque, se recharge en 3 tours', 'A bubble blocks 1 attack, recharges in 3 turns')], 1, 'epic', 'bubble', '#ff8bea', false),
};

export const tierColor = { common: '#8fb3ff', rare: '#39e4ff', epic: '#c58cff' };
