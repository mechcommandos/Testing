import 'package:material_ui/material_ui.dart';

import '../core/i18n.dart';

/// Compétences roguelite proposées à chaque niveau de partie (3 au choix).
enum SkillId { multi, power, fan, fire, ice, bolt, bomb, crit, pierce, giant, heal, maxhp, vamp, floor, speed, shield }

enum SkillTier { common, rare, epic }

class SkillDef {
  final SkillId id;
  final Txt name;
  final List<Txt> desc; // une description par niveau
  final int max;
  final SkillTier tier;
  final IconData icon;
  final Color color;
  final bool offensive;
  const SkillDef(this.id, this.name, this.desc, this.max, this.tier, this.icon, this.color, {this.offensive = true});
}

const skillDefs = <SkillId, SkillDef>{
  SkillId.multi: SkillDef(
    SkillId.multi,
    Txt('Multi-balle', 'Multi-ball'),
    [Txt('+1 balle par volée', '+1 ball per volley')],
    6,
    SkillTier.common,
    Icons.scatter_plot_rounded,
    Color(0xFFFF5C9D),
  ),
  SkillId.power: SkillDef(
    SkillId.power,
    Txt('Gros cœur', 'Big Heart'),
    [Txt('+20 % de dégâts', '+20% damage')],
    5,
    SkillTier.common,
    Icons.favorite_rounded,
    Color(0xFFFF4F7B),
  ),
  SkillId.fan: SkillDef(
    SkillId.fan,
    Txt('Éventail', 'Fan Shot'),
    [Txt('+2 balles en diagonale à chaque volée', '+2 diagonal balls every volley')],
    2,
    SkillTier.rare,
    Icons.call_split_rounded,
    Color(0xFFFFB13D),
  ),
  SkillId.fire: SkillDef(
    SkillId.fire,
    Txt('Balles de feu', 'Fire Balls'),
    [
      Txt('20 % de chances d’enflammer', '20% chance to ignite'),
      Txt('32 % de chances d’enflammer', '32% chance to ignite'),
      Txt('45 % de chances, brûlure +50 %', '45% chance, +50% burn'),
    ],
    3,
    SkillTier.rare,
    Icons.local_fire_department_rounded,
    Color(0xFFFF7A2F),
  ),
  SkillId.ice: SkillDef(
    SkillId.ice,
    Txt('Givre', 'Frost'),
    [
      Txt('10 % de chances de geler', '10% chance to freeze'),
      Txt('17 % de chances de geler', '17% chance to freeze'),
      Txt('25 % de chances de geler', '25% chance to freeze'),
    ],
    3,
    SkillTier.rare,
    Icons.ac_unit_rounded,
    Color(0xFF7FD8FF),
  ),
  SkillId.bolt: SkillDef(
    SkillId.bolt,
    Txt('Éclair en chaîne', 'Chain Lightning'),
    [
      Txt('15 % : l’éclair touche 2 monstres', '15%: lightning hits 2 monsters'),
      Txt('22 % : 3 monstres', '22%: 3 monsters'),
      Txt('30 % : 4 monstres', '30%: 4 monsters'),
    ],
    3,
    SkillTier.epic,
    Icons.bolt_rounded,
    Color(0xFFB58CFF),
  ),
  SkillId.bomb: SkillDef(
    SkillId.bomb,
    Txt('Monstres explosifs', 'Explosive Foes'),
    [Txt('Les monstres explosent à leur mort (40 %)', 'Monsters explode on death (40%)'), Txt('Explosion plus forte (65 %)', 'Bigger blast (65%)')],
    2,
    SkillTier.epic,
    Icons.brightness_7_rounded,
    Color(0xFFFF5A4A),
  ),
  SkillId.crit: SkillDef(
    SkillId.crit,
    Txt('Œil de lynx', 'Eagle Eye'),
    [Txt('+10 % de coups critiques (×2)', '+10% critical hits (×2)')],
    3,
    SkillTier.common,
    Icons.gps_fixed_rounded,
    Color(0xFFFFD24A),
  ),
  SkillId.pierce: SkillDef(
    SkillId.pierce,
    Txt('Perce-blindage', 'Armor Piercer'),
    [
      Txt('15 % de chances de transpercer', '15% chance to pierce'),
      Txt('28 % de chances de transpercer', '28% chance to pierce'),
      Txt('40 %, et ignore le bouclier des Pinz', '40%, and ignores Pinz shields'),
    ],
    3,
    SkillTier.rare,
    Icons.arrow_upward_rounded,
    Color(0xFF39E4FF),
  ),
  SkillId.giant: SkillDef(
    SkillId.giant,
    Txt('Balles géantes', 'Giant Balls'),
    [Txt('Balles +25 % plus grosses, +15 % de dégâts', 'Balls 25% bigger, +15% damage')],
    2,
    SkillTier.common,
    Icons.circle_rounded,
    Color(0xFF8BE33A),
  ),
  SkillId.heal: SkillDef(
    SkillId.heal,
    Txt('Réparation', 'Repair'),
    [Txt('Soigne 35 % des PV', 'Heals 35% HP')],
    99,
    SkillTier.common,
    Icons.healing_rounded,
    Color(0xFF3DDC97),
    offensive: false,
  ),
  SkillId.maxhp: SkillDef(
    SkillId.maxhp,
    Txt('Blindage cœur', 'Heart Armor'),
    [Txt('+25 % de PV max', '+25% max HP')],
    3,
    SkillTier.common,
    Icons.shield_rounded,
    Color(0xFF4AA8FF),
    offensive: false,
  ),
  SkillId.vamp: SkillDef(
    SkillId.vamp,
    Txt('Câlin vampire', 'Vampire Hug'),
    [Txt('Soigne 1,5 % des PV par monstre vaincu', 'Heal 1.5% HP per monster defeated')],
    2,
    SkillTier.rare,
    Icons.bloodtype_rounded,
    Color(0xFFD6418A),
    offensive: false,
  ),
  SkillId.floor: SkillDef(
    SkillId.floor,
    Txt('Trampoline', 'Trampoline'),
    [Txt('Chaque balle rebondit une fois sur le sol', 'Each ball bounces once off the floor')],
    1,
    SkillTier.epic,
    Icons.trending_up_rounded,
    Color(0xFF1CC3D2),
  ),
  SkillId.speed: SkillDef(
    SkillId.speed,
    Txt('Turbo', 'Turbo'),
    [Txt('Balles 20 % plus rapides', 'Balls 20% faster')],
    2,
    SkillTier.common,
    Icons.speed_rounded,
    Color(0xFFFF9A3D),
  ),
  SkillId.shield: SkillDef(
    SkillId.shield,
    Txt('Bulle d’amour', 'Love Bubble'),
    [Txt('Une bulle bloque 1 attaque, se recharge en 3 tours', 'A bubble blocks 1 attack, recharges in 3 turns')],
    1,
    SkillTier.epic,
    Icons.bubble_chart_rounded,
    Color(0xFFFF8BEA),
    offensive: false,
  ),
};
