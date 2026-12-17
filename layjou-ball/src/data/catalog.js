/* Catalogue de LayJou Ball : skins, accessoires, balles, labo, mondes, monstres (repris de lib/data/catalog.dart). */
import { t } from '../core/i18n.js';

export const RARITY = {
  common: { label: { fr: 'Commun', en: 'Common' }, color: '#8fb3ff' },
  rare: { label: { fr: 'Rare', en: 'Rare' }, color: '#39e4ff' },
  epic: { label: { fr: 'Épique', en: 'Epic' }, color: '#c58cff' },
  legendary: { label: { fr: 'Légendaire', en: 'Legendary' }, color: '#ffd24a' },
};

const T = (fr, en) => ({ fr, en });
const P = (o = {}) => ({ coins: 0, credits: 0, ads: 0, stage: 0, ...o });

/* --------------------------------- Skins --------------------------------- */
export const skins = [
  { id: 'classic', name: T('Layjou Classique', 'Classic Layjou'), rarity: 'common', price: P(), main: '#1cc3d2', accent: '#ff5c9d' },
  { id: 'bubblegum', name: T('Chewing-gum', 'Bubblegum'), rarity: 'common', price: P({ coins: 1500 }), main: '#ff6fb5', accent: '#39e4ff' },
  { id: 'jungle', name: T('Jungle Pop', 'Jungle Pop'), rarity: 'rare', price: P({ coins: 4000 }), main: '#2fcb6f', accent: '#ff9a3d' },
  { id: 'lava', name: T('Cœur de Lave', 'Lava Heart'), rarity: 'rare', price: P({ ads: 5 }), main: '#ff4a3a', accent: '#ffd24a' },
  { id: 'galaxy', name: T('Galaxie Violette', 'Violet Galaxy'), rarity: 'epic', price: P({ credits: 150 }), main: '#8f5bff', accent: '#39e4ff' },
  { id: 'ninja', name: T('Ombre Ninja', 'Shadow Ninja'), rarity: 'epic', price: P({ stage: 20 }), main: '#39405a', accent: '#8be33a' },
  { id: 'gold', name: T('Or Royal', 'Royal Gold'), rarity: 'legendary', price: P({ credits: 420 }), main: '#ffc531', accent: '#ff4f7b' },
];
export const heroImg = (skin, pose) => `assets/hero/${skin}_${pose}.webp`; // stand | side | back | wave
export const faceImg = (skin, expr) => `assets/faces/${skin}_${expr}.webp`;

/* ------------------------------ Accessoires ------------------------------ */
export const accessories = [
  { id: 'none', name: T('Aucun', 'None'), rarity: 'common', price: P(), perk: {} },
  { id: 'bowtie', name: T('Nœud Pap’', 'Bow Tie'), rarity: 'common', price: P({ coins: 800 }), perk: { xp: 0.06 } },
  { id: 'cap', name: T('Casquette Turbo', 'Turbo Cap'), rarity: 'common', price: P({ coins: 1500 }), perk: { coins: 0.06 } },
  { id: 'headband', name: T('Bandeau Dojo', 'Dojo Headband'), rarity: 'rare', price: P({ coins: 3500 }), perk: { atk: 0.05 } },
  { id: 'horns', name: T('Cornes Coquines', 'Cheeky Horns'), rarity: 'rare', price: P({ ads: 3 }), perk: { crit: 0.04 } },
  { id: 'shades', name: T('Lunettes Pixel', 'Pixel Shades'), rarity: 'epic', price: P({ credits: 120 }), perk: { crit: 0.07 } },
  { id: 'halo', name: T('Auréole Photon', 'Photon Halo'), rarity: 'epic', price: P({ credits: 200 }), perk: { hp: 0.1, heal: 0.03 } },
  { id: 'crown', name: T('Couronne Cosmique', 'Cosmic Crown'), rarity: 'legendary', price: P({ credits: 500 }), perk: { coins: 0.15, xp: 0.1, atk: 0.05 } },
];

export function describePerk(p) {
  const out = [];
  const pc = (v) => `+${Math.round(v * 100)} %`;
  if (p.atk) out.push(`${pc(p.atk)} ${t('dégâts', 'damage')}`);
  if (p.hp) out.push(`${pc(p.hp)} ${t('PV', 'HP')}`);
  if (p.crit) out.push(`${pc(p.crit)} ${t('critique', 'crit')}`);
  if (p.coins) out.push(`${pc(p.coins)} ${t('pièces', 'coins')}`);
  if (p.xp) out.push(`${pc(p.xp)} XP`);
  if (p.heal) out.push(`${t('soin', 'heal')} ${pc(p.heal)}/${t('vague', 'wave')}`);
  return out.join(' · ');
}

/* --------------------------------- Balles --------------------------------- */
/** fx : none | ricochet | pierce | burn | chain | blast | freeze | heavy */
export const balls = [
  { id: 'heart', name: T('Balle Cœur', 'Heart Ball'), desc: T('Fiable et rebondissante.', 'Reliable and bouncy.'), rarity: 'common', price: P(), color: '#ff5c9d', glow: '#ffb3d1', fx: 'none', dmg: 1, chance: 0, size: 1 },
  { id: 'star', name: T('Étoile Ricochet', 'Ricochet Star'), desc: T('+6 % de dégâts à chaque rebond sur un mur.', '+6% damage on every wall bounce.'), rarity: 'rare', price: P({ coins: 3000 }), color: '#ffd24a', glow: '#fff0a6', fx: 'ricochet', dmg: 1, chance: 0, size: 1 },
  { id: 'laser', name: T('Balle Laser', 'Laser Ball'), desc: T('25 % de chances de transpercer un monstre.', '25% chance to pierce through a monster.'), rarity: 'rare', price: P({ coins: 7000 }), color: '#39e4ff', glow: '#b5fbff', fx: 'pierce', dmg: 1, chance: 0.25, size: 1 },
  { id: 'frost', name: T('Balle Givre', 'Frost Ball'), desc: T('10 % de chances de geler (le monstre n’avance pas).', '10% chance to freeze (monster can’t advance).'), rarity: 'rare', price: P({ ads: 4 }), color: '#9fe0f5', glow: '#ffffff', fx: 'freeze', dmg: 1, chance: 0.1, size: 1 },
  { id: 'mega', name: T('Méga Boule', 'Mega Ball'), desc: T('Plus grosse, +30 % de dégâts.', 'Bigger, +30% damage.'), rarity: 'epic', price: P({ coins: 14000 }), color: '#ff9a3d', glow: '#ffd0a0', fx: 'heavy', dmg: 1.3, chance: 0, size: 1.3 },
  { id: 'plasma', name: T('Balle Plasma', 'Plasma Ball'), desc: T('30 % de chances de brûler (dégâts à chaque tour).', '30% chance to burn (damage every turn).'), rarity: 'epic', price: P({ credits: 180 }), color: '#7dff5a', glow: '#d9ffc9', fx: 'burn', dmg: 1.05, chance: 0.3, size: 1 },
  { id: 'thunder', name: T('Balle Foudre', 'Thunder Ball'), desc: T('25 % de chances d’éclair en chaîne.', '25% chance of chain lightning.'), rarity: 'legendary', price: P({ credits: 320 }), color: '#b58cff', glow: '#eeddff', fx: 'chain', dmg: 1.1, chance: 0.25, size: 1 },
  { id: 'rocket', name: T('Balle Fusée', 'Rocket Ball'), desc: T('15 % de chances d’exploser sur une zone.', '15% chance to explode on an area.'), rarity: 'legendary', price: P({ credits: 450 }), color: '#ff4f4f', glow: '#ffc2b8', fx: 'blast', dmg: 1.15, chance: 0.15, size: 1 },
];

/* ---------------------------------- Labo ---------------------------------- */
export const upgrades = [
  { id: 'atk', name: T('Puissance', 'Power'), desc: T('+10 % de dégâts', '+10% damage'), base: 60, growth: 1.16, max: 60, color: '#ff7a2f', icon: 'bolt' },
  { id: 'hp', name: T('Blindage', 'Armor'), desc: T('+10 % de points de vie', '+10% health'), base: 50, growth: 1.16, max: 60, color: '#4aa8ff', icon: 'shield' },
  { id: 'crit', name: T('Précision', 'Precision'), desc: T('+2 % de coups critiques', '+2% critical hits'), base: 110, growth: 1.25, max: 15, color: '#ffc531', icon: 'target' },
  { id: 'balls', name: T('Canon', 'Cannon'), desc: T('+1 balle au départ (tous les 3 niveaux)', '+1 starting ball (every 3 levels)'), base: 400, growth: 1.32, max: 12, color: '#ff5c9d', icon: 'scatter' },
];
export const upCost = (u, lvl) => Math.round((u.base * Math.pow(u.growth, lvl)) / 5) * 5;
/** Le niveau du joueur plafonne les améliorations : l'XP garde un but. */
export const upCap = (u, playerLevel) => Math.min(u.max, 3 + playerLevel * 2);
export const xpForLevel = (lvl) => Math.round(60 + 45 * Math.pow(lvl - 1, 1.3));

/* -------------------------------- Monstres -------------------------------- */
export const monsterPals = {
  grape: { a: '#9b5cff', b: '#6a2fd6', c: '#ffd24a', belly: '#c9a6ff', glow: '#e1c9ff' },
  lime: { a: '#8be33a', b: '#4eaa16', c: '#ff5c9d', belly: '#d0f79a', glow: '#e6ffb8' },
  lava: { a: '#ff7a2f', b: '#d13a12', c: '#ffe14a', belly: '#ffc078', glow: '#fff0a6' },
  ice: { a: '#7fd8ff', b: '#3c9be0', c: '#ffffff', belly: '#d2f1ff', glow: '#ffffff' },
  orange: { a: '#ff9a3d', b: '#e0641a', c: '#39e4ff', belly: '#ffd0a0', glow: '#bff6ff' },
  crimson: { a: '#f0425a', b: '#b01a3a', c: '#ffd24a', belly: '#ff9aa8', glow: '#fff0a6' },
  steel: { a: '#8fa3c2', b: '#56688a', c: '#ff5c9d', belly: '#c8d5ea', glow: '#ffc2dc' },
  yellow: { a: '#ffd23c', b: '#e09a10', c: '#2b2440', belly: '#fff0a6', glow: '#fff7cf' },
  blue: { a: '#4aa8ff', b: '#1f62d6', c: '#101c40', belly: '#b9dcff', glow: '#d9ecff' },
  red: { a: '#ff5a4a', b: '#c0261c', c: '#2b0f14', belly: '#ffb1a6', glow: '#ffd9d2' },
  pink: { a: '#ff7ab8', b: '#d6418a', c: '#ffe14a', belly: '#ffc4e0', glow: '#ffe1f0' },
  abyss: { a: '#1fb7a6', b: '#0b6f78', c: '#ff5c9d', belly: '#8cebd9', glow: '#c6fff4' },
  frost: { a: '#a9c7ff', b: '#6a86e0', c: '#ffffff', belly: '#dfe9ff', glow: '#ffffff' },
  slate: { a: '#8892a8', b: '#566078', c: '#39e4ff', belly: '#b8c0d2', glow: '#a8f3ff' },
  amber: { a: '#e0a04a', b: '#a8641e', c: '#ffe14a', belly: '#f3cf94', glow: '#fff0a6' },
  amethyst: { a: '#b06bff', b: '#6e2fd0', c: '#ff7ad1', belly: '#dcc0ff', glow: '#ffc9f0' },
  glacier: { a: '#9fe0f5', b: '#4f9fc9', c: '#ffffff', belly: '#d9f5ff', glow: '#ffffff' },
  green: { a: '#4fd08a', b: '#1f8f58', c: '#ffd24a', belly: '#c6f3d6', glow: '#fff0a6' },
  snow: { a: '#dfeeff', b: '#8fb0e0', c: '#56d6f5', belly: '#ffffff', glow: '#c9f6ff' },
  royal: { a: '#7a5cff', b: '#3f2bb0', c: '#56d6f5', belly: '#c6b8ff', glow: '#c9f6ff' },
  glitch: { a: '#4a5296', b: '#262a5c', c: '#ff2bd6', belly: '#7279c2', glow: '#00f0ff' },
};

/** Gabarit de chaque famille dans le repère de dessin d'origine. */
export const monsterMeta = {
  blob: { w: 190, h: 160 },
  crab: { w: 250, h: 150 },
  wasp: { w: 190, h: 200, fly: true },
  golem: { w: 240, h: 210 },
  octo: { w: 210, h: 215 },
  dragon: { w: 270, h: 225 },
  antijou: { w: 180, h: 260 },
};

/** Rôle de chaque famille sur la grille. */
export const monsterRoles = {
  blob: { name: T('Gloupy', 'Gloupy'), hp: 1, dmg: 1, size: 1, shootEvery: 0, moveEvery: 1, frontArmor: 1 },
  crab: { name: T('Pinz', 'Pinz'), hp: 1.15, dmg: 1, size: 1, shootEvery: 0, moveEvery: 1, frontArmor: 0.5 },
  wasp: { name: T('Bzzork', 'Bzzork'), hp: 0.8, dmg: 0.9, size: 1, shootEvery: 3, moveEvery: 1, frontArmor: 1 },
  golem: { name: T('Rokko', 'Rokko'), hp: 1, dmg: 1.6, size: 2, shootEvery: 0, moveEvery: 2, frontArmor: 1 },
  octo: { name: T('Tentakl', 'Tentakl'), hp: 0.95, dmg: 0.8, size: 1, shootEvery: 2, moveEvery: 1, frontArmor: 1 },
  dragon: { name: T('Drakito', 'Drakito'), hp: 0.9, dmg: 1.4, size: 2, shootEvery: 3, moveEvery: 1, frontArmor: 1 },
  antijou: { name: T('Anti-Jou', 'Anti-Jou'), hp: 1.3, dmg: 1.3, size: 3, shootEvery: 2, moveEvery: 3, frontArmor: 1 },
};

const S = (kind, pal) => ({ kind, pal });
const B = (kind, pal, name) => ({ kind, pal, name });

export const stagesPerWorld = 10;

export const worlds = [
  { id: 'candy', name: T('Bonbon-Ville', 'Candy City'), color: '#ff8fbf', roster: [S('blob', 'grape'), S('crab', 'orange'), S('wasp', 'yellow'), S('blob', 'lime')], miniBoss: B('blob', 'pink', T('Gloupy Roi', 'King Gloupy')), boss: B('crab', 'crimson', T('Méga-Pinz', 'Mega-Pinz')) },
  { id: 'harbor', name: T('Port Néon', 'Neon Harbor'), color: '#39e4ff', roster: [S('octo', 'pink'), S('wasp', 'blue'), S('crab', 'steel'), S('golem', 'slate')], miniBoss: B('golem', 'slate', T('Rokko des Docks', 'Dock Rokko')), boss: B('octo', 'abyss', T('Krakenox', 'Krakenox')) },
  { id: 'desert', name: T('Désert de Cristal', 'Crystal Desert'), color: '#ffc23c', roster: [S('blob', 'lava'), S('wasp', 'red'), S('golem', 'amber'), S('dragon', 'green')], miniBoss: B('dragon', 'green', T('Drakito', 'Drakito')), boss: B('golem', 'amethyst', T('Titan Quartz', 'Quartz Titan')) },
  { id: 'frost', name: T('Lune Givrée', 'Frost Moon'), color: '#a9c7ff', roster: [S('blob', 'ice'), S('octo', 'frost'), S('golem', 'glacier'), S('dragon', 'snow')], miniBoss: B('octo', 'frost', T('Tentakl Polaire', 'Polar Tentakl')), boss: B('dragon', 'royal', T('Drakonis', 'Drakonis')) },
  { id: 'glitch', name: T('Cœur du Glitch', 'Glitch Core'), color: '#ff2bd6', roster: [S('crab', 'glitch'), S('octo', 'glitch'), S('wasp', 'glitch'), S('dragon', 'glitch')], miniBoss: B('dragon', 'glitch', T('Drakonis.sys', 'Drakonis.sys')), boss: B('antijou', 'glitch', T('Anti-Jou', 'Anti-Jou')) },
];

export const totalStages = worlds.length * stagesPerWorld;

/** Récompenses et difficulté de base d'un niveau (index global 0…49). */
export const stageCoins = (i, boss = false) => Math.round((60 * Math.pow(1.09, i) * (boss ? 2 : 1)) / 5) * 5;
export const stageXp = (i, boss = false) => Math.round((20 + 6 * i) * (boss ? 2 : 1));
export const stageHp = (i) => 16 * Math.pow(1.068, i);
export const stageDmg = (i) => 9 * Math.pow(1.04, i);

/* ---------------------------- Boucle quotidienne ---------------------------- */
export const dailyRewards = [
  { coins: 150 }, { coins: 300 }, { credits: 8 }, { coins: 600 }, { credits: 15 }, { coins: 1200 }, { credits: 40, chest: true },
];

export const missionDefs = [
  { id: 'win', n: [2, 4, 6], text: T('Termine {n} niveaux', 'Clear {n} stages'), reward: 120 },
  { id: 'kill', n: [40, 90, 160], text: T('Élimine {n} monstres', 'Defeat {n} monsters'), reward: 100 },
  { id: 'crit', n: [25, 60, 120], text: T('Place {n} coups critiques', 'Land {n} critical hits'), reward: 100 },
  { id: 'skill', n: [6, 12, 20], text: T('Choisis {n} compétences', 'Pick {n} skills'), reward: 90 },
  { id: 'boss', n: [1, 2, 3], text: T('Bats {n} boss ou mini-boss', 'Beat {n} bosses or mini-bosses'), reward: 140 },
  { id: 'combo', n: [3, 6, 10], text: T('Fais {n} volées à 10 coups ou plus', 'Make {n} volleys of 10+ hits'), reward: 110 },
  { id: 'bank', n: [20, 45, 80], text: T('Touche {n} Pinz par le côté', 'Hit Pinz from the side {n} times'), reward: 100 },
  { id: 'upgrade', n: [1, 2, 4], text: T('Achète {n} améliorations', 'Buy {n} upgrades'), reward: 90 },
  { id: 'arena', n: [8, 16, 28], text: T('Survis à {n} rangées en Arène', 'Survive {n} rows in the Arena'), reward: 140 },
];
