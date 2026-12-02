import 'dart:math' as math;
import 'dart:ui';

import '../core/i18n.dart';

/// Catalogue de LayJou Ball : skins, accessoires, balles, labo, mondes, monstres.
/// Les monstres, leurs palettes et les mondes viennent de Layjou Battle.

enum Rarity { common, rare, epic, legendary }

extension RarityX on Rarity {
  Txt get label => switch (this) {
    Rarity.common => const Txt('Commun', 'Common'),
    Rarity.rare => const Txt('Rare', 'Rare'),
    Rarity.epic => const Txt('Épique', 'Epic'),
    Rarity.legendary => const Txt('Légendaire', 'Legendary'),
  };
  Color get color => switch (this) {
    Rarity.common => const Color(0xFF8FB3FF),
    Rarity.rare => const Color(0xFF39E4FF),
    Rarity.epic => const Color(0xFFC58CFF),
    Rarity.legendary => const Color(0xFFFFD24A),
  };
}

/// Prix d'un objet : pièces, crédits, vidéos à regarder, niveau à atteindre, ou gratuit.
class Price {
  final int coins, credits, ads, stage;
  const Price({this.coins = 0, this.credits = 0, this.ads = 0, this.stage = 0});
  static const free = Price();
  bool get isFree => coins == 0 && credits == 0 && ads == 0 && stage == 0;
}

/* --------------------------------- Skins --------------------------------- */

class SkinDef {
  final String id;
  final Txt name;
  final Rarity rarity;
  final Price price;
  final Color main, accent;
  const SkinDef(this.id, this.name, this.rarity, this.price, this.main, this.accent);
  String get stand => 'assets/images/hero/${id}_stand.webp';
  String get side => 'assets/images/hero/${id}_side.webp';
  String get back => 'assets/images/hero/${id}_back.webp';
  String get wave => 'assets/images/hero/${id}_wave.webp';
  String face(String expr) => 'assets/images/faces/${id}_$expr.webp';
}

const skins = <SkinDef>[
  SkinDef('classic', Txt('Layjou Classique', 'Classic Layjou'), Rarity.common, Price.free, Color(0xFF1CC3D2), Color(0xFFFF5C9D)),
  SkinDef('bubblegum', Txt('Chewing-gum', 'Bubblegum'), Rarity.common, Price(coins: 1500), Color(0xFFFF6FB5), Color(0xFF39E4FF)),
  SkinDef('jungle', Txt('Jungle Pop', 'Jungle Pop'), Rarity.rare, Price(coins: 4000), Color(0xFF2FCB6F), Color(0xFFFF9A3D)),
  SkinDef('lava', Txt('Cœur de Lave', 'Lava Heart'), Rarity.rare, Price(ads: 5), Color(0xFFFF4A3A), Color(0xFFFFD24A)),
  SkinDef('galaxy', Txt('Galaxie Violette', 'Violet Galaxy'), Rarity.epic, Price(credits: 150), Color(0xFF8F5BFF), Color(0xFF39E4FF)),
  SkinDef('ninja', Txt('Ombre Ninja', 'Shadow Ninja'), Rarity.epic, Price(stage: 20), Color(0xFF39405A), Color(0xFF8BE33A)),
  SkinDef('gold', Txt('Or Royal', 'Royal Gold'), Rarity.legendary, Price(credits: 420), Color(0xFFFFC531), Color(0xFFFF4F7B)),
];

/* ------------------------------ Accessoires ------------------------------ */

/// Bonus passifs légers : une raison de collectionner, sans casser l'équilibre.
class Perk {
  final double atk, hp, crit, coins, xp, heal;
  const Perk({this.atk = 0, this.hp = 0, this.crit = 0, this.coins = 0, this.xp = 0, this.heal = 0});
  String describe() {
    final parts = <String>[];
    String p(double v) => '+${(v * 100).round()} %';
    if (atk > 0) parts.add('${p(atk)} ${t('dégâts', 'damage')}');
    if (hp > 0) parts.add('${p(hp)} ${t('PV', 'HP')}');
    if (crit > 0) parts.add('${p(crit)} ${t('critique', 'crit')}');
    if (coins > 0) parts.add('${p(coins)} ${t('pièces', 'coins')}');
    if (xp > 0) parts.add('${p(xp)} XP');
    if (heal > 0) parts.add('${t('soin', 'heal')} ${p(heal)}/${t('vague', 'wave')}');
    return parts.join(' · ');
  }
}

class AccessoryDef {
  final String id;
  final Txt name;
  final Rarity rarity;
  final Price price;
  final Perk perk;
  const AccessoryDef(this.id, this.name, this.rarity, this.price, this.perk);
}

const accessories = <AccessoryDef>[
  AccessoryDef('none', Txt('Aucun', 'None'), Rarity.common, Price.free, Perk()),
  AccessoryDef('bowtie', Txt('Nœud Pap’', 'Bow Tie'), Rarity.common, Price(coins: 800), Perk(xp: 0.06)),
  AccessoryDef('cap', Txt('Casquette Turbo', 'Turbo Cap'), Rarity.common, Price(coins: 1500), Perk(coins: 0.06)),
  AccessoryDef('headband', Txt('Bandeau Dojo', 'Dojo Headband'), Rarity.rare, Price(coins: 3500), Perk(atk: 0.05)),
  AccessoryDef('horns', Txt('Cornes Coquines', 'Cheeky Horns'), Rarity.rare, Price(ads: 3), Perk(crit: 0.04)),
  AccessoryDef('shades', Txt('Lunettes Pixel', 'Pixel Shades'), Rarity.epic, Price(credits: 120), Perk(crit: 0.07)),
  AccessoryDef('halo', Txt('Auréole Photon', 'Photon Halo'), Rarity.epic, Price(credits: 200), Perk(hp: 0.10, heal: 0.03)),
  AccessoryDef('crown', Txt('Couronne Cosmique', 'Cosmic Crown'), Rarity.legendary, Price(credits: 500), Perk(coins: 0.15, xp: 0.10, atk: 0.05)),
];

/* --------------------------------- Balles --------------------------------- */

/// Les « armes » de Layjou : chaque balle a son effet. Reprises des armes de Layjou Battle.
enum BallFx { none, ricochet, pierce, burn, chain, blast, freeze, heavy }

class BallDef {
  final String id;
  final Txt name, desc;
  final Rarity rarity;
  final Price price;
  final Color color, glow;
  final BallFx fx;
  final double dmg; // multiplicateur
  final double chance; // probabilité de l'effet
  final double size; // multiplicateur de rayon
  const BallDef(this.id, this.name, this.desc, this.rarity, this.price, this.color, this.glow, this.fx, {this.dmg = 1, this.chance = 0, this.size = 1});
}

const balls = <BallDef>[
  BallDef(
    'heart',
    Txt('Balle Cœur', 'Heart Ball'),
    Txt('Fiable et rebondissante.', 'Reliable and bouncy.'),
    Rarity.common,
    Price.free,
    Color(0xFFFF5C9D),
    Color(0xFFFFB3D1),
    BallFx.none,
  ),
  BallDef(
    'star',
    Txt('Étoile Ricochet', 'Ricochet Star'),
    Txt('+6 % de dégâts à chaque rebond sur un mur.', '+6% damage on every wall bounce.'),
    Rarity.rare,
    Price(coins: 3000),
    Color(0xFFFFD24A),
    Color(0xFFFFF0A6),
    BallFx.ricochet,
  ),
  BallDef(
    'laser',
    Txt('Balle Laser', 'Laser Ball'),
    Txt('25 % de chances de transpercer un monstre.', '25% chance to pierce through a monster.'),
    Rarity.rare,
    Price(coins: 7000),
    Color(0xFF39E4FF),
    Color(0xFFB5FBFF),
    BallFx.pierce,
    chance: 0.25,
  ),
  BallDef(
    'frost',
    Txt('Balle Givre', 'Frost Ball'),
    Txt('10 % de chances de geler (le monstre n’avance pas).', '10% chance to freeze (monster can’t advance).'),
    Rarity.rare,
    Price(ads: 4),
    Color(0xFF9FE0F5),
    Color(0xFFFFFFFF),
    BallFx.freeze,
    chance: 0.10,
  ),
  BallDef(
    'mega',
    Txt('Méga Boule', 'Mega Ball'),
    Txt('Plus grosse, +30 % de dégâts.', 'Bigger, +30% damage.'),
    Rarity.epic,
    Price(coins: 14000),
    Color(0xFFFF9A3D),
    Color(0xFFFFD0A0),
    BallFx.heavy,
    dmg: 1.3,
    size: 1.3,
  ),
  BallDef(
    'plasma',
    Txt('Balle Plasma', 'Plasma Ball'),
    Txt('30 % de chances de brûler (dégâts à chaque tour).', '30% chance to burn (damage every turn).'),
    Rarity.epic,
    Price(credits: 180),
    Color(0xFF7DFF5A),
    Color(0xFFD9FFC9),
    BallFx.burn,
    chance: 0.30,
    dmg: 1.05,
  ),
  BallDef(
    'thunder',
    Txt('Balle Foudre', 'Thunder Ball'),
    Txt('25 % de chances d’éclair en chaîne.', '25% chance of chain lightning.'),
    Rarity.legendary,
    Price(credits: 320),
    Color(0xFFB58CFF),
    Color(0xFFEEDDFF),
    BallFx.chain,
    chance: 0.25,
    dmg: 1.1,
  ),
  BallDef(
    'rocket',
    Txt('Balle Fusée', 'Rocket Ball'),
    Txt('15 % de chances d’exploser sur une zone.', '15% chance to explode on an area.'),
    Rarity.legendary,
    Price(credits: 450),
    Color(0xFFFF4F4F),
    Color(0xFFFFC2B8),
    BallFx.blast,
    chance: 0.15,
    dmg: 1.15,
  ),
];

/* ---------------------------------- Labo ---------------------------------- */

class UpgradeDef {
  final String id;
  final Txt name, desc;
  final int base;
  final double growth;
  final int max;
  const UpgradeDef(this.id, this.name, this.desc, this.base, this.growth, this.max);
  int cost(int lvl) => ((base * math.pow(growth, lvl)) / 5).round() * 5;

  /// Le niveau du joueur plafonne les améliorations : l'XP garde un but.
  int cap(int playerLevel) => math.min(max, 3 + playerLevel * 2);
}

const upgrades = <UpgradeDef>[
  UpgradeDef('atk', Txt('Puissance', 'Power'), Txt('+10 % de dégâts', '+10% damage'), 60, 1.16, 60),
  UpgradeDef('hp', Txt('Blindage', 'Armor'), Txt('+10 % de points de vie', '+10% health'), 50, 1.16, 60),
  UpgradeDef('crit', Txt('Précision', 'Precision'), Txt('+2 % de coups critiques', '+2% critical hits'), 110, 1.25, 15),
  UpgradeDef('balls', Txt('Canon', 'Cannon'), Txt('+1 balle au départ (tous les 3 niveaux)', '+1 starting ball (every 3 levels)'), 400, 1.32, 12),
];

int xpForLevel(int lvl) => (60 + 45 * math.pow(lvl - 1, 1.3)).round();

/* -------------------------------- Monstres -------------------------------- */

/// Familles de Layjou Battle, adaptées à la grille.
enum MonsterKind { blob, crab, wasp, golem, octo, dragon, antijou }

class MonsterPal {
  final Color a, b, c, belly, glow;
  const MonsterPal(this.a, this.b, this.c, this.belly, this.glow);
}

const monsterPals = <String, MonsterPal>{
  'grape': MonsterPal(Color(0xFF9B5CFF), Color(0xFF6A2FD6), Color(0xFFFFD24A), Color(0xFFC9A6FF), Color(0xFFE1C9FF)),
  'lime': MonsterPal(Color(0xFF8BE33A), Color(0xFF4EAA16), Color(0xFFFF5C9D), Color(0xFFD0F79A), Color(0xFFE6FFB8)),
  'lava': MonsterPal(Color(0xFFFF7A2F), Color(0xFFD13A12), Color(0xFFFFE14A), Color(0xFFFFC078), Color(0xFFFFF0A6)),
  'ice': MonsterPal(Color(0xFF7FD8FF), Color(0xFF3C9BE0), Color(0xFFFFFFFF), Color(0xFFD2F1FF), Color(0xFFFFFFFF)),
  'orange': MonsterPal(Color(0xFFFF9A3D), Color(0xFFE0641A), Color(0xFF39E4FF), Color(0xFFFFD0A0), Color(0xFFBFF6FF)),
  'crimson': MonsterPal(Color(0xFFF0425A), Color(0xFFB01A3A), Color(0xFFFFD24A), Color(0xFFFF9AA8), Color(0xFFFFF0A6)),
  'steel': MonsterPal(Color(0xFF8FA3C2), Color(0xFF56688A), Color(0xFFFF5C9D), Color(0xFFC8D5EA), Color(0xFFFFC2DC)),
  'yellow': MonsterPal(Color(0xFFFFD23C), Color(0xFFE09A10), Color(0xFF2B2440), Color(0xFFFFF0A6), Color(0xFFFFF7CF)),
  'blue': MonsterPal(Color(0xFF4AA8FF), Color(0xFF1F62D6), Color(0xFF101C40), Color(0xFFB9DCFF), Color(0xFFD9ECFF)),
  'red': MonsterPal(Color(0xFFFF5A4A), Color(0xFFC0261C), Color(0xFF2B0F14), Color(0xFFFFB1A6), Color(0xFFFFD9D2)),
  'pink': MonsterPal(Color(0xFFFF7AB8), Color(0xFFD6418A), Color(0xFFFFE14A), Color(0xFFFFC4E0), Color(0xFFFFE1F0)),
  'abyss': MonsterPal(Color(0xFF1FB7A6), Color(0xFF0B6F78), Color(0xFFFF5C9D), Color(0xFF8CEBD9), Color(0xFFC6FFF4)),
  'frost': MonsterPal(Color(0xFFA9C7FF), Color(0xFF6A86E0), Color(0xFFFFFFFF), Color(0xFFDFE9FF), Color(0xFFFFFFFF)),
  'slate': MonsterPal(Color(0xFF8892A8), Color(0xFF566078), Color(0xFF39E4FF), Color(0xFFB8C0D2), Color(0xFFA8F3FF)),
  'amber': MonsterPal(Color(0xFFE0A04A), Color(0xFFA8641E), Color(0xFFFFE14A), Color(0xFFF3CF94), Color(0xFFFFF0A6)),
  'amethyst': MonsterPal(Color(0xFFB06BFF), Color(0xFF6E2FD0), Color(0xFFFF7AD1), Color(0xFFDCC0FF), Color(0xFFFFC9F0)),
  'glacier': MonsterPal(Color(0xFF9FE0F5), Color(0xFF4F9FC9), Color(0xFFFFFFFF), Color(0xFFD9F5FF), Color(0xFFFFFFFF)),
  'green': MonsterPal(Color(0xFF4FD08A), Color(0xFF1F8F58), Color(0xFFFFD24A), Color(0xFFC6F3D6), Color(0xFFFFF0A6)),
  'snow': MonsterPal(Color(0xFFDFEEFF), Color(0xFF8FB0E0), Color(0xFF56D6F5), Color(0xFFFFFFFF), Color(0xFFC9F6FF)),
  'royal': MonsterPal(Color(0xFF7A5CFF), Color(0xFF3F2BB0), Color(0xFF56D6F5), Color(0xFFC6B8FF), Color(0xFFC9F6FF)),
  'glitch': MonsterPal(Color(0xFF4A5296), Color(0xFF262A5C), Color(0xFFFF2BD6), Color(0xFF7279C2), Color(0xFF00F0FF)),
};

/// Gabarit de chaque famille dans le repère de dessin d'origine (Layjou Battle).
class MonsterMeta {
  final double w, h;
  final bool fly;
  const MonsterMeta(this.w, this.h, {this.fly = false});
}

const monsterMeta = <MonsterKind, MonsterMeta>{
  MonsterKind.blob: MonsterMeta(190, 160),
  MonsterKind.crab: MonsterMeta(250, 150),
  MonsterKind.wasp: MonsterMeta(190, 200, fly: true),
  MonsterKind.golem: MonsterMeta(240, 210),
  MonsterKind.octo: MonsterMeta(210, 215),
  MonsterKind.dragon: MonsterMeta(270, 225),
  MonsterKind.antijou: MonsterMeta(180, 260),
};

/// Rôle de chaque famille sur la grille.
class MonsterRole {
  final Txt name, ability;
  final double hp, dmg;
  final int size; // cellules (1 = 1×1, 2 = 2×2)
  final int shootEvery; // 0 = n'attaque pas à distance
  final int moveEvery; // avance tous les N tours
  final double frontArmor; // dégâts reçus de face (balle montante)
  const MonsterRole(this.name, this.ability, {this.hp = 1, this.dmg = 1, this.size = 1, this.shootEvery = 0, this.moveEvery = 1, this.frontArmor = 1});
}

const monsterRoles = <MonsterKind, MonsterRole>{
  MonsterKind.blob: MonsterRole(
    Txt('Gloupy', 'Gloupy'),
    Txt('Gélatine : rien de spécial… sauf qu’il y en a beaucoup.', 'Jelly: nothing special… except there are lots.'),
  ),
  MonsterKind.crab: MonsterRole(
    Txt('Pinz', 'Pinz'),
    Txt('Pinces-bouclier : -50 % de dégâts de face. Visez les côtés !', 'Shield claws: -50% damage from the front. Aim for the sides!'),
    hp: 1.15,
    frontArmor: 0.5,
  ),
  MonsterKind.wasp: MonsterRole(
    Txt('Bzzork', 'Bzzork'),
    Txt('Pique à distance tous les 3 tours.', 'Stings from afar every 3 turns.'),
    hp: 0.8,
    dmg: 0.9,
    shootEvery: 3,
  ),
  MonsterKind.golem: MonsterRole(
    Txt('Rokko', 'Rokko'),
    Txt('Énorme et lent : n’avance qu’un tour sur deux.', 'Huge and slow: only moves every other turn.'),
    hp: 1.0,
    dmg: 1.6,
    size: 2,
    moveEvery: 2,
  ),
  MonsterKind.octo: MonsterRole(
    Txt('Tentakl', 'Tentakl'),
    Txt('Crache de l’encre tous les 2 tours.', 'Spits ink every 2 turns.'),
    hp: 0.95,
    dmg: 0.8,
    shootEvery: 2,
  ),
  MonsterKind.dragon: MonsterRole(
    Txt('Drakito', 'Drakito'),
    Txt('Grand dragon : souffle du feu tous les 3 tours.', 'Big dragon: breathes fire every 3 turns.'),
    hp: 0.9,
    dmg: 1.4,
    size: 2,
    shootEvery: 3,
  ),
  MonsterKind.antijou: MonsterRole(
    Txt('Anti-Jou', 'Anti-Jou'),
    Txt('Le double maléfique de Layjou.', 'Layjou’s evil twin.'),
    hp: 1.3,
    dmg: 1.3,
    size: 3,
    shootEvery: 2,
    moveEvery: 3,
  ),
};

class Spawn {
  final MonsterKind kind;
  final String pal;
  const Spawn(this.kind, this.pal);
}

class BossDef {
  final MonsterKind kind;
  final String pal;
  final Txt name;
  const BossDef(this.kind, this.pal, this.name);
}

class WorldDef {
  final String id;
  final Txt name;
  final Color color;
  final List<Spawn> roster;
  final BossDef miniBoss, boss;
  const WorldDef(this.id, this.name, this.color, this.roster, this.miniBoss, this.boss);
}

const stagesPerWorld = 10;

const worlds = <WorldDef>[
  WorldDef(
    'candy',
    Txt('Bonbon-Ville', 'Candy City'),
    Color(0xFFFF8FBF),
    [Spawn(MonsterKind.blob, 'grape'), Spawn(MonsterKind.crab, 'orange'), Spawn(MonsterKind.wasp, 'yellow'), Spawn(MonsterKind.blob, 'lime')],
    BossDef(MonsterKind.blob, 'pink', Txt('Gloupy Roi', 'King Gloupy')),
    BossDef(MonsterKind.crab, 'crimson', Txt('Méga-Pinz', 'Mega-Pinz')),
  ),
  WorldDef(
    'harbor',
    Txt('Port Néon', 'Neon Harbor'),
    Color(0xFF39E4FF),
    [Spawn(MonsterKind.octo, 'pink'), Spawn(MonsterKind.wasp, 'blue'), Spawn(MonsterKind.crab, 'steel'), Spawn(MonsterKind.golem, 'slate')],
    BossDef(MonsterKind.golem, 'slate', Txt('Rokko des Docks', 'Dock Rokko')),
    BossDef(MonsterKind.octo, 'abyss', Txt('Krakenox', 'Krakenox')),
  ),
  WorldDef(
    'desert',
    Txt('Désert de Cristal', 'Crystal Desert'),
    Color(0xFFFFC23C),
    [Spawn(MonsterKind.blob, 'lava'), Spawn(MonsterKind.wasp, 'red'), Spawn(MonsterKind.golem, 'amber'), Spawn(MonsterKind.dragon, 'green')],
    BossDef(MonsterKind.dragon, 'green', Txt('Drakito', 'Drakito')),
    BossDef(MonsterKind.golem, 'amethyst', Txt('Titan Quartz', 'Quartz Titan')),
  ),
  WorldDef(
    'frost',
    Txt('Lune Givrée', 'Frost Moon'),
    Color(0xFFA9C7FF),
    [Spawn(MonsterKind.blob, 'ice'), Spawn(MonsterKind.octo, 'frost'), Spawn(MonsterKind.golem, 'glacier'), Spawn(MonsterKind.dragon, 'snow')],
    BossDef(MonsterKind.octo, 'frost', Txt('Tentakl Polaire', 'Polar Tentakl')),
    BossDef(MonsterKind.dragon, 'royal', Txt('Drakonis', 'Drakonis')),
  ),
  WorldDef(
    'glitch',
    Txt('Cœur du Glitch', 'Glitch Core'),
    Color(0xFFFF2BD6),
    [Spawn(MonsterKind.crab, 'glitch'), Spawn(MonsterKind.octo, 'glitch'), Spawn(MonsterKind.wasp, 'glitch'), Spawn(MonsterKind.dragon, 'glitch')],
    BossDef(MonsterKind.dragon, 'glitch', Txt('Drakonis.sys', 'Drakonis.sys')),
    BossDef(MonsterKind.antijou, 'glitch', Txt('Anti-Jou', 'Anti-Jou')),
  ),
];

int get totalStages => worlds.length * stagesPerWorld;

/// Récompenses et difficulté de base d'un niveau (index global 0…49).
int stageCoins(int i, {bool boss = false}) => ((60 * math.pow(1.09, i) * (boss ? 2 : 1)) / 5).round() * 5;
int stageXp(int i, {bool boss = false}) => ((20 + 6 * i) * (boss ? 2 : 1)).round();
double stageHp(int i) => 16 * math.pow(1.068, i).toDouble();
double stageDmg(int i) => 9 * math.pow(1.04, i).toDouble();

/* ---------------------------- Boucle quotidienne ---------------------------- */

class Reward {
  final int coins, credits;
  final bool chest;
  const Reward({this.coins = 0, this.credits = 0, this.chest = false});
}

const dailyRewards = <Reward>[
  Reward(coins: 150),
  Reward(coins: 300),
  Reward(credits: 8),
  Reward(coins: 600),
  Reward(credits: 15),
  Reward(coins: 1200),
  Reward(credits: 40, chest: true),
];

class MissionDef {
  final String id;
  final List<int> n;
  final Txt text;
  final int reward;
  const MissionDef(this.id, this.n, this.text, this.reward);
}

const missionDefs = <MissionDef>[
  MissionDef('win', [2, 4, 6], Txt('Termine {n} niveaux', 'Clear {n} stages'), 120),
  MissionDef('kill', [40, 90, 160], Txt('Élimine {n} monstres', 'Defeat {n} monsters'), 100),
  MissionDef('crit', [25, 60, 120], Txt('Place {n} coups critiques', 'Land {n} critical hits'), 100),
  MissionDef('skill', [6, 12, 20], Txt('Choisis {n} compétences', 'Pick {n} skills'), 90),
  MissionDef('boss', [1, 2, 3], Txt('Bats {n} boss ou mini-boss', 'Beat {n} bosses or mini-bosses'), 140),
  MissionDef('combo', [3, 6, 10], Txt('Fais {n} volées à 10 coups ou plus', 'Make {n} volleys of 10+ hits'), 110),
  MissionDef('bank', [20, 45, 80], Txt('Touche {n} Pinz par le côté', 'Hit Pinz from the side {n} times'), 100),
  MissionDef('upgrade', [1, 2, 4], Txt('Achète {n} améliorations', 'Buy {n} upgrades'), 90),
  MissionDef('arena', [8, 16, 28], Txt('Survis à {n} rangées en Arène', 'Survive {n} rows in the Arena'), 140),
];
