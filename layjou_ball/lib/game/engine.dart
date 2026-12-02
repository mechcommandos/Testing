import 'dart:math' as math;
import 'dart:ui';

import '../core/i18n.dart';
import '../core/retention.dart';
import '../core/store.dart';
import '../data/catalog.dart';
import 'skills.dart';

/* ------------------------------------------------------------------------ *
 *  Moteur de LayJou Ball : grille de monstres, physique des balles,
 *  tours ennemis, compétences roguelite. Indépendant de l'affichage.
 *
 *  Repère logique : 700 × 1150. Grille de 7 colonnes × 9 rangées (cellules
 *  de 100). Les monstres qui franchissent la ligne de danger (y = 900)
 *  attaquent Layjou, placé en bas au centre.
 * ------------------------------------------------------------------------ */

const int kCols = 7;
const int kRows = 9;
const double kCell = 100;
const double kW = kCols * kCell;
const double kDangerY = kRows * kCell;
const double kH = 1150;
const Offset kLaunch = Offset(kW / 2, 1000);

enum Phase { intro, aim, fly, enemy, choice, down, win, lose }

enum ItemKind { coin, heart, plus, bomb }

enum Ev { shoot, hit, crit, kill, bossKill, heroHit, shieldBlock, levelUp, coin, heal, freeze, burn, bolt, blast, win, down, combo, danger, wave }

class Mob {
  final MonsterKind kind;
  final MonsterPal pal;
  final MonsterRole role;
  int col;
  double row; // rangée du haut (animée)
  int targetRow;
  double fromRow;
  final int size;
  double hp, maxHp;
  final double dmg;
  final bool boss, miniBoss, elite;
  final Txt? name;
  int turn = 0;
  int frozen = 0;
  int burn = 0;
  double burnDmg = 0;
  double hurt = 0;
  double flash = 0;
  double wind = 0, strike = 0;
  bool willShoot = false;
  bool dead = false;
  final double phase;
  final bool flip;
  Mob(
    this.kind,
    this.pal,
    this.col,
    int row,
    this.hp,
    this.dmg, {
    this.boss = false,
    this.miniBoss = false,
    this.elite = false,
    this.name,
    int? size,
    required this.phase,
    this.flip = false,
  }) : role = monsterRoles[kind]!,
       size = size ?? monsterRoles[kind]!.size,
       maxHp = hp,
       row = row.toDouble() - 0.8,
       fromRow = row.toDouble() - 0.8,
       targetRow = row;

  Rect get rect {
    const pad = 6.0;
    return Rect.fromLTWH(col * kCell + pad, row * kCell + pad, size * kCell - pad * 2, size * kCell - pad * 2);
  }

  Offset get center => rect.center;
  bool occupies(int c, int r) => c >= col && c < col + size && r >= targetRow && r < targetRow + size;
}

class Item {
  final ItemKind kind;
  final int col;
  double row;
  int targetRow;
  double fromRow;
  bool taken = false;
  double t = 0;
  Item(this.kind, this.col, int row) : row = row - 0.8, fromRow = row - 0.8, targetRow = row;
  Offset get center => Offset(col * kCell + kCell / 2, row * kCell + kCell / 2);
  double get radius => kind == ItemKind.bomb ? 34 : 26;
}

class Ball {
  Offset pos;
  Offset vel;
  double r;
  bool alive = true;
  int wallBounces = 0;
  bool floorUsed = false;
  final Set<Mob> ignore = {};
  final List<Offset> trail = [];
  Ball(this.pos, this.vel, this.r);
}

class Shot {
  Offset from, to;
  double t = 0;
  final double dur;
  final double dmg;
  final Color color;
  final MonsterKind kind;
  Shot(this.from, this.to, this.dmg, this.color, this.kind, {this.dur = 0.55});
  Offset get pos {
    final k = (t / dur).clamp(0.0, 1.0);
    final p = Offset.lerp(from, to, k)!;
    return p.translate(0, -math.sin(k * math.pi) * 90);
  }
}

class Particle {
  Offset pos, vel;
  double life, max;
  final double size;
  final Color color;
  final bool spark;
  Particle(this.pos, this.vel, this.life, this.size, this.color, {this.spark = false}) : max = life;
}

class FloatText {
  Offset pos;
  final String text;
  final Color color;
  final double size;
  double life = 0.9;
  FloatText(this.pos, this.text, this.color, this.size);
}

class Zap {
  final List<Offset> pts;
  double life = 0.28;
  final Color color;
  Zap(this.pts, this.color);
}

class Ring {
  final Offset at;
  final double radius;
  final Color color;
  double life = 0.4;
  Ring(this.at, this.radius, this.color);
}

class RowSpec {
  final List<(int col, Spawn s, int size, double hpMul, bool elite)> mobs;
  final List<(int col, ItemKind kind)> items;
  final BossDef? boss;
  final bool miniBoss;
  RowSpec(this.mobs, this.items, {this.boss, this.miniBoss = false});
}

class Engine {
  final int stageIndex; // index global (0…49), ou -1 pour l'Arène
  final bool arena;
  final Difficulty diff;
  final math.Random rnd;
  final void Function(Ev e, {Offset? at, double v})? onEvent;

  Engine({required this.stageIndex, this.arena = false, this.onEvent, int? seed})
    : diff = FlowEngine.difficulty(stageIndex, arena: arena),
      rnd = math.Random(seed ?? DateTime.now().microsecondsSinceEpoch) {
    _setup();
  }

  final S = Store.I;
  late final WorldDef world;
  late final int worldIndex, stageInWorld;
  late final bool isBossStage, isMiniBossStage;

  Phase phase = Phase.intro;
  double time = 0, phaseT = 0;

  // Héros
  double hp = 100, maxHp = 100;
  bool shieldUp = false;
  int shieldCd = 0;
  double heroHurt = 0, heroCheer = 0;

  // Partie
  final List<Mob> mobs = [];
  final List<Item> items = [];
  final List<Ball> balls = [];
  final List<Shot> shots = [];
  final List<Particle> parts = [];
  final List<FloatText> texts = [];
  final List<Zap> zaps = [];
  final List<Ring> rings = [];
  final List<RowSpec> queue = [];
  int rowsTotal = 0, rowsSpawned = 0, turns = 0;

  // Visée et volée
  Offset? aimDir;
  Offset lastDir = const Offset(0, -1);
  int toFire = 0;
  double fireCd = 0;
  double flyT = 0;
  double speedMul = 1;
  int volleyHits = 0;
  final List<Offset> extraDirs = [];

  // Progression roguelite
  int runLevel = 1, runXp = 0;
  int pendingLevels = 0;
  final Map<SkillId, int> skills = {};
  List<SkillId> offer = [];
  bool rerolledThisOffer = false;
  int bonusBalls = 0;

  // Récompenses et stats
  int coinsPicked = 0, kills = 0, crits = 0, combos = 0, sideHits = 0, bossesBeaten = 0, revives = 0, skillsTaken = 0;
  int rescuesLeft = 0;
  bool bossAlive = false;
  bool crabSeen = false;
  Mob? currentBoss;

  int lv(SkillId s) => skills[s] ?? 0;
  int get xpNeed => 4 + (runLevel - 1) * 3;
  int get ballCount => S.startBalls + lv(SkillId.multi) + bonusBalls;
  double get ballR => 15 * S.ballDef.size * (1 + 0.25 * lv(SkillId.giant));
  double get ballSpeed => 1650 * (1 + 0.2 * lv(SkillId.speed));
  double get progress => rowsTotal == 0 ? 0 : (rowsSpawned - _aliveWeight()) / rowsTotal;

  double _aliveWeight() => math.min(rowsSpawned.toDouble(), mobs.where((m) => !m.dead).length / 3);

  void _setup() {
    if (arena) {
      worldIndex = math.min(worlds.length - 1, S.stage ~/ stagesPerWorld);
      stageInWorld = 0;
      isBossStage = isMiniBossStage = false;
    } else {
      worldIndex = stageIndex ~/ stagesPerWorld;
      stageInWorld = stageIndex % stagesPerWorld;
      isBossStage = stageInWorld == stagesPerWorld - 1;
      isMiniBossStage = stageInWorld == 4;
    }
    world = worlds[worldIndex];
    maxHp = S.hpMax;
    hp = maxHp;
    rescuesLeft = diff.rescues;
    rowsTotal = arena ? 1 << 30 : 9 + math.min(9, stageIndex ~/ 3).toInt() + (isBossStage || isMiniBossStage ? 2 : 0);
    if (const bool.fromEnvironment('DEV_SHORT') && !arena) rowsTotal = 4; // captures d'écran uniquement
    // pré-remplit 3 rangées pour démarrer dans l'action
    for (var i = 0; i < 3; i++) {
      for (final m in mobs) {
        m.targetRow++;
      }
      for (final it in items) {
        it.targetRow++;
      }
      _advanceSpawns(initial: true);
    }
    for (final m in mobs) {
      m.row = m.fromRow = m.targetRow.toDouble() - 3;
    }
    for (final it in items) {
      it.row = it.fromRow = it.targetRow.toDouble() - 3;
    }
    _planShooters();
  }

  /* --------------------------------- spawn --------------------------------- */

  double _mobHp(int rowIdx) {
    final gi = arena ? (S.stage + rowIdx ~/ 4) : stageIndex;
    return stageHp(gi) * diff.hp * (1 + (arena ? 0.02 : 0.03) * rowIdx);
  }

  double _mobDmg(int rowIdx) {
    final gi = arena ? (S.stage + rowIdx ~/ 4) : stageIndex;
    return stageDmg(gi) * diff.dmg * (1 + 0.01 * rowIdx);
  }

  RowSpec _genRow(int idx) {
    final last = !arena && idx == rowsTotal - 1;
    if (last && (isBossStage || isMiniBossStage)) {
      return RowSpec([], [], boss: isBossStage ? world.boss : world.miniBoss, miniBoss: isMiniBossStage);
    }
    // DDA : rangée de répit si Layjou est en danger
    final danger = hp < maxHp * 0.35 && mobs.any((m) => !m.dead && m.targetRow + m.size >= kRows - 2);
    var density = 0.38 * FlowEngine.tension(idx, arena ? 30 : rowsTotal) * diff.density;
    if (idx < 2 && stageIndex < 2 && !arena) density *= 0.8;
    final mercy = danger && rescuesLeft > 0;
    if (mercy) {
      rescuesLeft--;
      density *= 0.35;
    }
    final free = List<int>.generate(kCols, (i) => i)..shuffle(rnd);
    final used = <int>{};
    final mobsSpec = <(int, Spawn, int, double, bool)>[];
    final itemsSpec = <(int, ItemKind)>[];
    final count = (density * kCols + rnd.nextDouble() * 1.2).round().clamp(1, 6);
    // grand monstre (2×2) de temps en temps
    final bigs = world.roster.where((s) => monsterRoles[s.kind]!.size == 2).toList();
    if (bigs.isNotEmpty && idx > 1 && rnd.nextDouble() < 0.22 * diff.density && !mercy) {
      final c = rnd.nextInt(kCols - 1);
      if (!_blocked(c, 0, 2) && !_blocked(c, 1, 2)) {
        mobsSpec.add((c, bigs[rnd.nextInt(bigs.length)], 2, 1.0, false));
        used.addAll([c, c + 1]);
      }
    }
    final smalls = world.roster.where((s) => monsterRoles[s.kind]!.size == 1).toList();
    for (final c in free) {
      if (mobsSpec.length >= count) break;
      if (used.contains(c) || _blocked(c, 0, 1)) continue;
      final elite = idx > 3 && rnd.nextDouble() < 0.06 + 0.01 * worldIndex;
      mobsSpec.add((c, smalls[rnd.nextInt(smalls.length)], 1, elite ? 2.6 : 1.0, elite));
      used.add(c);
    }
    // objets
    final emptyCols = free.where((c) => !used.contains(c) && !_blocked(c, 0, 1)).toList();
    void maybe(ItemKind k, double p) {
      if (emptyCols.isEmpty || rnd.nextDouble() >= p) return;
      itemsSpec.add((emptyCols.removeLast(), k));
    }

    maybe(ItemKind.heart, mercy ? 1 : (hp < maxHp * 0.5 ? 0.16 : 0.06));
    maybe(ItemKind.coin, 0.14);
    maybe(ItemKind.plus, idx > 0 && bonusBalls < 6 ? 0.07 : 0);
    maybe(ItemKind.bomb, idx > 2 ? 0.07 : 0);
    return RowSpec(mobsSpec, itemsSpec);
  }

  bool _blocked(int c, int r, int size) {
    for (final m in mobs) {
      if (m.dead) continue;
      for (var dc = 0; dc < size; dc++) {
        if (m.occupies(c + dc, r)) return true;
      }
    }
    return items.any((i) => !i.taken && i.col >= c && i.col < c + size && i.targetRow == r);
  }

  /// Fait apparaître la prochaine rangée en haut (si la place est libre).
  void _advanceSpawns({bool initial = false}) {
    if (!arena && rowsSpawned >= rowsTotal) return;
    final spec = _genRow(rowsSpawned);
    if (spec.boss != null) {
      final b = spec.boss!;
      final size = spec.miniBoss ? 2 : (b.kind == MonsterKind.antijou ? 3 : 3);
      final col = (kCols - size) ~/ 2;
      for (var r = 0; r < size; r++) {
        if (_blocked(col, r, size)) return; // attend que la place se libère
      }
      final mul = spec.miniBoss ? 10.0 : 22.0;
      final m = Mob(
        b.kind,
        monsterPals[b.pal]!,
        col,
        0,
        _mobHp(rowsSpawned) * mul * monsterRoles[b.kind]!.hp,
        _mobDmg(rowsSpawned) * (spec.miniBoss ? 1.6 : 2.0),
        boss: !spec.miniBoss,
        miniBoss: spec.miniBoss,
        name: b.name,
        size: size,
        phase: rnd.nextDouble() * 10,
      );
      mobs.add(m);
      currentBoss = m;
      bossAlive = true;
      rowsSpawned++;
      onEvent?.call(Ev.wave, v: 2);
      return;
    }
    for (final (c, s, size, hpMul, elite) in spec.mobs) {
      final role = monsterRoles[s.kind]!;
      final hpv = _mobHp(rowsSpawned) * role.hp * hpMul * (size == 2 ? 3.4 : 1);
      if (s.kind == MonsterKind.crab) crabSeen = true;
      mobs.add(
        Mob(
          s.kind,
          monsterPals[s.pal]!,
          c,
          0,
          hpv,
          _mobDmg(rowsSpawned) * role.dmg * (elite ? 1.4 : 1),
          elite: elite,
          size: size,
          phase: rnd.nextDouble() * 10,
          flip: rnd.nextBool() && s.kind != MonsterKind.crab,
        ),
      );
    }
    for (final (c, k) in spec.items) {
      items.add(Item(k, c, 0));
    }
    rowsSpawned++;
  }

  /* --------------------------------- boucle --------------------------------- */

  void update(double dt) {
    dt = dt.clamp(0, 1 / 20);
    time += dt;
    phaseT += dt;
    _animate(dt);
    switch (phase) {
      case Phase.intro:
        _settle(dt, 1.4);
        if (phaseT > 1.1) _setPhase(Phase.aim);
      case Phase.aim:
        _settle(dt, 6);
      case Phase.fly:
        _fly(dt);
      case Phase.enemy:
        _enemy(dt);
      case Phase.choice:
      case Phase.down:
      case Phase.win:
      case Phase.lose:
        break;
    }
  }

  void _setPhase(Phase p) {
    phase = p;
    phaseT = 0;
  }

  void _settle(double dt, double speed) {
    for (final m in mobs) {
      m.row += (m.targetRow - m.row) * math.min(1, dt * speed);
    }
    for (final i in items) {
      i.row += (i.targetRow - i.row) * math.min(1, dt * speed);
    }
  }

  void _animate(double dt) {
    heroHurt = math.max(0, heroHurt - dt * 2.2);
    heroCheer = math.max(0, heroCheer - dt * 1.2);
    for (final m in mobs) {
      m.hurt = math.max(0, m.hurt - dt * 3);
      m.flash = math.max(0, m.flash - dt * 6);
    }
    for (final i in items) {
      i.t += dt;
    }
    for (final p in parts) {
      p.life -= dt;
      p.pos += p.vel * dt;
      p.vel = Offset(p.vel.dx * (1 - dt * 2.5), p.vel.dy * (1 - dt * 2.5) + (p.spark ? 0 : 500 * dt));
    }
    parts.removeWhere((p) => p.life <= 0);
    for (final tx in texts) {
      tx.life -= dt;
      tx.pos = tx.pos.translate(0, -60 * dt);
    }
    texts.removeWhere((t) => t.life <= 0);
    for (final z in zaps) {
      z.life -= dt;
    }
    zaps.removeWhere((z) => z.life <= 0);
    for (final r in rings) {
      r.life -= dt;
    }
    rings.removeWhere((r) => r.life <= 0);
    mobs.removeWhere((m) => m.dead && m.flash <= 0);
    items.removeWhere((i) => i.taken);
  }

  /* ---------------------------------- tir ---------------------------------- */

  /// Direction de tir à partir d'un point visé (repère logique), bornée vers le haut.
  Offset? dirTo(Offset target) {
    var d = target - kLaunch;
    if (d.distance < 20) return null;
    d = d / d.distance;
    const minUp = 0.17; // ~10°
    if (d.dy > -minUp) {
      final sx = d.dx.sign == 0 ? 1.0 : d.dx.sign;
      d = Offset(sx * math.sqrt(1 - minUp * minUp), -minUp);
    }
    return d;
  }

  void fire(Offset dir) {
    if (phase != Phase.aim) return;
    lastDir = dir;
    aimDir = null;
    toFire = ballCount;
    fireCd = 0;
    flyT = 0;
    speedMul = 1;
    volleyHits = 0;
    extraDirs.clear();
    final fan = lv(SkillId.fan);
    for (var k = 1; k <= fan; k++) {
      for (final s in [-1.0, 1.0]) {
        final a = math.atan2(dir.dy, dir.dx) + s * 0.21 * k;
        var d = Offset(math.cos(a), math.sin(a));
        if (d.dy > -0.17) d = Offset(d.dx.sign * 0.985, -0.17);
        extraDirs.add(d);
      }
    }
    _setPhase(Phase.fly);
  }

  /// Accélère les balles en vol (bouton ⏩).
  void hurry() {
    if (phase == Phase.fly) speedMul = math.max(speedMul, 2.6);
  }

  void _fly(double dt) {
    _settle(dt, 6);
    flyT += dt;
    if (flyT > 3.5) speedMul = math.max(speedMul, 1.8);
    if (flyT > 9) speedMul = math.max(speedMul, 3.0);
    // départ des balles
    if (toFire > 0 || extraDirs.isNotEmpty) {
      fireCd -= dt;
      while (fireCd <= 0 && (toFire > 0 || extraDirs.isNotEmpty)) {
        if (toFire > 0) {
          balls.add(Ball(kLaunch, lastDir * ballSpeed, ballR));
          toFire--;
        }
        if (extraDirs.isNotEmpty && toFire % 2 == 0) {
          balls.add(Ball(kLaunch, extraDirs.removeLast() * ballSpeed, ballR));
        }
        fireCd += 0.065;
        onEvent?.call(Ev.shoot);
      }
    }
    final sim = dt * speedMul;
    for (final b in balls) {
      if (b.alive) _stepBall(b, sim);
    }
    balls.removeWhere((b) => !b.alive);
    for (final s in shots) {
      s.t += dt;
    }
    if (flyT > 40) {
      for (final b in balls) {
        b.alive = false;
      }
      balls.clear();
    }
    if (toFire == 0 && extraDirs.isEmpty && balls.isEmpty) _endVolley();
  }

  void _stepBall(Ball b, double dt) {
    final dist = b.vel.distance * dt;
    final steps = math.max(1, (dist / (b.r * 0.55)).ceil());
    final h = dt / steps;
    for (var i = 0; i < steps && b.alive; i++) {
      b.pos += b.vel * h;
      // murs
      if (b.pos.dx < b.r) {
        b.pos = Offset(b.r, b.pos.dy);
        b.vel = Offset(b.vel.dx.abs(), b.vel.dy);
        b.wallBounces++;
      } else if (b.pos.dx > kW - b.r) {
        b.pos = Offset(kW - b.r, b.pos.dy);
        b.vel = Offset(-b.vel.dx.abs(), b.vel.dy);
        b.wallBounces++;
      }
      if (b.pos.dy < b.r) {
        b.pos = Offset(b.pos.dx, b.r);
        b.vel = Offset(b.vel.dx, b.vel.dy.abs());
      }
      // sol
      if (b.pos.dy > kH - b.r) {
        if (lv(SkillId.floor) > 0 && !b.floorUsed) {
          b.floorUsed = true;
          b.pos = Offset(b.pos.dx, kH - b.r);
          b.vel = Offset(b.vel.dx, -b.vel.dy.abs());
          _sparks(b.pos, const Color(0xFF1CC3D2), 6);
        } else {
          b.alive = false;
          return;
        }
      }
      // monstres
      for (final m in mobs) {
        if (m.dead) continue;
        final r = m.rect;
        final cx = b.pos.dx.clamp(r.left, r.right), cy = b.pos.dy.clamp(r.top, r.bottom);
        final dx = b.pos.dx - cx, dy = b.pos.dy - cy;
        final d2 = dx * dx + dy * dy;
        if (d2 >= b.r * b.r) {
          b.ignore.remove(m);
          continue;
        }
        if (b.ignore.contains(m)) continue;
        Offset n;
        final d = math.sqrt(d2);
        if (d > 1e-4) {
          n = Offset(dx / d, dy / d);
        } else {
          // centre de la balle dans le rectangle : sortie par la face la plus proche
          final l = b.pos.dx - r.left, rr = r.right - b.pos.dx, t = b.pos.dy - r.top, bo = r.bottom - b.pos.dy;
          final mn = [l, rr, t, bo].reduce(math.min);
          n = mn == l
              ? const Offset(-1, 0)
              : mn == rr
              ? const Offset(1, 0)
              : mn == t
              ? const Offset(0, -1)
              : const Offset(0, 1);
        }
        final pierceChance = (S.ballDef.fx == BallFx.pierce ? S.ballDef.chance : 0) + [0, 0.15, 0.28, 0.40][lv(SkillId.pierce)];
        final pierced = !m.boss && !m.miniBoss && rnd.nextDouble() < pierceChance;
        _hitMob(m, b, n, pierced: pierced);
        if (pierced) {
          b.ignore.add(m);
        } else {
          b.pos = Offset(cx, cy) + n * (b.r + 0.5);
          final vn = b.vel.dx * n.dx + b.vel.dy * n.dy;
          if (vn < 0) b.vel = b.vel - n * (2 * vn);
        }
      }
      // objets
      for (final it in items) {
        if (it.taken) continue;
        final dd = (it.center - b.pos).distance;
        if (dd > it.radius + b.r) continue;
        if (it.kind == ItemKind.bomb) {
          final n = (b.pos - it.center) / math.max(1e-3, dd);
          b.pos = it.center + n * (it.radius + b.r + 0.5);
          final vn = b.vel.dx * n.dx + b.vel.dy * n.dy;
          if (vn < 0) b.vel = b.vel - n * (2 * vn);
        }
        _takeItem(it);
      }
      // anti-trajectoire horizontale infinie
      final sp = b.vel.distance;
      if (b.vel.dy.abs() < sp * 0.12) {
        final sy = b.vel.dy >= 0 ? 1.0 : -1.0;
        final vy = sy * sp * 0.12;
        final vx = b.vel.dx.sign * math.sqrt(sp * sp - vy * vy);
        b.vel = Offset(vx, vy);
      }
    }
    if (b.trail.length > 6) b.trail.removeAt(0);
    b.trail.add(b.pos);
  }

  void _takeItem(Item it) {
    it.taken = true;
    switch (it.kind) {
      case ItemKind.coin:
        final c = (6 + stageIndex.clamp(0, 50) * 0.6 + rnd.nextInt(5)).round();
        coinsPicked += c;
        texts.add(FloatText(it.center, '+$c', const Color(0xFFFFD24A), 30));
        _sparks(it.center, const Color(0xFFFFD24A), 10);
        onEvent?.call(Ev.coin, at: it.center);
      case ItemKind.heart:
        _heal(maxHp * 0.12, it.center);
      case ItemKind.plus:
        bonusBalls++;
        texts.add(FloatText(it.center, '+1 ●', const Color(0xFFFF5C9D), 32));
        _sparks(it.center, const Color(0xFFFF5C9D), 12);
        onEvent?.call(Ev.coin, at: it.center);
      case ItemKind.bomb:
        _explode(it.center, 1.6 * kCell, _baseDmg() * 3, const Color(0xFFFF9A3D));
    }
  }

  double _baseDmg() => 10 * S.atkMul * S.ballDef.dmg * (1 + 0.2 * lv(SkillId.power)) * math.pow(1.15, lv(SkillId.giant));

  void _hitMob(Mob m, Ball b, Offset n, {bool pierced = false}) {
    var dmg = _baseDmg();
    if (S.ballDef.fx == BallFx.ricochet) dmg *= 1 + 0.06 * math.min(12, b.wallBounces);
    // bouclier des Pinz : coups de face (balle qui monte, contact par dessous) réduits
    if (m.role.frontArmor < 1) {
      final front = n.dy > 0.6;
      if (front && lv(SkillId.pierce) < 3) {
        dmg *= m.role.frontArmor;
      } else if (!front) {
        sideHits++;
      }
    }
    final crit = rnd.nextDouble() < S.critChance + 0.10 * lv(SkillId.crit);
    if (crit) {
      dmg *= 2;
      crits++;
    }
    volleyHits++;
    _damage(m, dmg, crit: crit, at: b.pos);
    if (m.dead) return;
    // effets
    final ball = S.ballDef;
    final fire = (ball.fx == BallFx.burn ? ball.chance : 0) + [0, 0.20, 0.32, 0.45][lv(SkillId.fire)];
    if (fire > 0 && rnd.nextDouble() < fire) {
      m.burn = 2;
      m.burnDmg = math.max(m.burnDmg, dmg * 0.45 * (lv(SkillId.fire) >= 3 ? 1.5 : 1));
      onEvent?.call(Ev.burn, at: m.center);
    }
    final ice = (ball.fx == BallFx.freeze ? ball.chance : 0) + [0, 0.10, 0.17, 0.25][lv(SkillId.ice)];
    if (ice > 0 && m.frozen == 0 && rnd.nextDouble() < ice * (m.boss ? 0.4 : 1)) {
      m.frozen = 1;
      _sparks(m.center, const Color(0xFFBFF6FF), 10);
      onEvent?.call(Ev.freeze, at: m.center);
    }
    final boltLv = lv(SkillId.bolt);
    final bolt = (ball.fx == BallFx.chain ? ball.chance : 0) + [0, 0.15, 0.22, 0.30][boltLv];
    if (bolt > 0 && rnd.nextDouble() < bolt) _chain(m, dmg * 0.5, math.max(2, boltLv + 1));
    if (ball.fx == BallFx.blast && rnd.nextDouble() < ball.chance) {
      _explode(b.pos, 1.4 * kCell, dmg * 0.8, ball.color);
    }
  }

  void _damage(Mob m, double dmg, {bool crit = false, Offset? at, Color? color}) {
    if (m.dead) return;
    m.hp -= dmg;
    m.hurt = 1;
    m.flash = 0.12;
    final p = at ?? m.center;
    texts.add(
      FloatText(
        p.translate(rnd.nextDouble() * 20 - 10, -10),
        crit ? '${dmg.round()}!' : '${dmg.round()}',
        color ?? (crit ? const Color(0xFFFFD24A) : const Color(0xFFFFFFFF)),
        crit ? 34 : 24,
      ),
    );
    if (texts.length > 50) texts.removeAt(0);
    onEvent?.call(crit ? Ev.crit : Ev.hit, at: p);
    if (m.hp <= 0) _kill(m);
  }

  void _kill(Mob m) {
    m.dead = true;
    m.flash = 0.35;
    kills++;
    S.kills++;
    final c = m.center;
    _sparks(c, m.pal.a, 18 + m.size * 8);
    _sparks(c, m.pal.c, 8);
    rings.add(Ring(c, 40.0 * m.size, m.pal.a));
    final xp = m.boss ? 12 : (m.miniBoss ? 6 : (m.size == 2 ? 3 : (m.elite ? 3 : 1)));
    _gainXp(xp);
    if (m.elite || m.size > 1) {
      final cc = (4 + stageIndex.clamp(0, 50) * 0.4).round() * (m.boss ? 10 : (m.miniBoss ? 5 : 1));
      coinsPicked += cc;
      texts.add(FloatText(c.translate(0, -24), '+$cc', const Color(0xFFFFD24A), 28));
    }
    if (lv(SkillId.vamp) > 0) _heal(maxHp * 0.015 * lv(SkillId.vamp), null, quiet: true);
    if (m.boss || m.miniBoss) {
      bossesBeaten++;
      bossAlive = mobs.any((o) => !o.dead && (o.boss || o.miniBoss));
      heroCheer = 2;
      onEvent?.call(Ev.bossKill, at: c);
    } else {
      onEvent?.call(Ev.kill, at: c);
    }
    final bombLv = lv(SkillId.bomb);
    if (bombLv > 0) _explode(c, 1.35 * kCell * (m.size > 1 ? 1.4 : 1), _baseDmg() * (bombLv == 1 ? 0.4 : 0.65) * 3, const Color(0xFFFF5A4A));
  }

  void _gainXp(int n) {
    runXp += n;
    while (runXp >= xpNeed) {
      runXp -= xpNeed;
      runLevel++;
      pendingLevels++;
    }
  }

  void _chain(Mob from, double dmg, int n) {
    final pts = <Offset>[from.center];
    var cur = from;
    final hit = <Mob>{from};
    for (var i = 0; i < n; i++) {
      Mob? best;
      var bd = 1e9;
      for (final m in mobs) {
        if (m.dead || hit.contains(m)) continue;
        final d = (m.center - cur.center).distance;
        if (d < bd && d < 3.2 * kCell) {
          bd = d;
          best = m;
        }
      }
      if (best == null) break;
      hit.add(best);
      pts.add(best.center);
      cur = best;
      _damage(best, dmg, color: const Color(0xFFD9C2FF));
    }
    if (pts.length > 1) {
      zaps.add(Zap(_jagged(pts), const Color(0xFFD2B8FF)));
      onEvent?.call(Ev.bolt, at: from.center);
    }
  }

  List<Offset> _jagged(List<Offset> pts) {
    final out = <Offset>[pts.first];
    for (var i = 1; i < pts.length; i++) {
      final a = pts[i - 1], b = pts[i];
      for (var k = 1; k <= 4; k++) {
        final p = Offset.lerp(a, b, k / 5)!;
        out.add(p.translate(rnd.nextDouble() * 26 - 13, rnd.nextDouble() * 26 - 13));
      }
      out.add(b);
    }
    return out;
  }

  void _explode(Offset at, double radius, double dmg, Color color) {
    rings.add(Ring(at, radius, color));
    _sparks(at, color, 22, speed: 420);
    _sparks(at, const Color(0xFFFFF0A6), 10, speed: 300);
    onEvent?.call(Ev.blast, at: at);
    for (final m in List<Mob>.of(mobs)) {
      if (m.dead) continue;
      final r = m.rect;
      final cx = at.dx.clamp(r.left, r.right), cy = at.dy.clamp(r.top, r.bottom);
      if ((Offset(cx, cy) - at).distance <= radius) _damage(m, dmg, at: m.center, color: const Color(0xFFFFB27A));
    }
    for (final it in items) {
      if (!it.taken && it.kind == ItemKind.bomb && (it.center - at).distance <= radius && (it.center - at).distance > 1) {
        it.taken = true;
        _explode(it.center, 1.6 * kCell, dmg, const Color(0xFFFF9A3D));
      }
    }
  }

  void _sparks(Offset at, Color c, int n, {double speed = 300}) {
    for (var i = 0; i < n; i++) {
      final a = rnd.nextDouble() * math.pi * 2, v = speed * (0.3 + rnd.nextDouble());
      parts.add(
        Particle(at, Offset(math.cos(a) * v, math.sin(a) * v - 80), 0.35 + rnd.nextDouble() * 0.45, 3 + rnd.nextDouble() * 6, c, spark: rnd.nextDouble() < 0.3),
      );
    }
    if (parts.length > 420) parts.removeRange(0, parts.length - 420);
  }

  void _heal(double v, Offset? at, {bool quiet = false}) {
    final before = hp;
    hp = math.min(maxHp, hp + v);
    final gained = hp - before;
    if (gained <= 0.5) return;
    if (!quiet) {
      texts.add(FloatText(at ?? kLaunch.translate(0, -60), '+${gained.round()} ♥', const Color(0xFF3DDC97), 30));
      _sparks(at ?? kLaunch, const Color(0xFF3DDC97), 10);
      onEvent?.call(Ev.heal);
    }
  }

  /* ------------------------------ fin de volée ------------------------------ */

  void _endVolley() {
    if (volleyHits >= 10) {
      combos++;
      onEvent?.call(Ev.combo, v: volleyHits.toDouble());
    }
    shots.clear();
    if (_checkWin()) return;
    _startEnemyTurn();
  }

  bool _checkWin() {
    if (!arena && rowsSpawned >= rowsTotal && mobs.every((m) => m.dead)) {
      heroCheer = 3;
      _setPhase(Phase.win);
      onEvent?.call(Ev.win);
      return true;
    }
    return false;
  }

  /* ------------------------------- tour ennemi ------------------------------- */

  final List<Mob> _attackers = [];
  bool _shotsFired = false;

  void _startEnemyTurn() {
    turns++;
    _attackers.clear();
    _shotsFired = false;
    // brûlures
    for (final m in mobs) {
      if (m.dead || m.burn <= 0) continue;
      m.burn--;
      _damage(m, m.burnDmg, color: const Color(0xFFFF9A3D));
      _sparks(m.center, const Color(0xFFFF7A2F), 6);
    }
    // soin de l'accessoire (auréole)
    if (S.perk.heal > 0) _heal(maxHp * S.perk.heal, null, quiet: true);
    // bouclier
    if (lv(SkillId.shield) > 0 && !shieldUp) {
      shieldCd--;
      if (shieldCd <= 0) shieldUp = true;
    }
    // déplacements, du bas vers le haut
    final order = mobs.where((m) => !m.dead).toList()..sort((a, b) => (b.targetRow + b.size).compareTo(a.targetRow + a.size));
    for (final m in order) {
      m.fromRow = m.row;
      m.turn++;
      if (m.frozen > 0) {
        m.frozen--;
        continue;
      }
      if (m.turn % m.role.moveEvery != 0 && !(m.boss || m.miniBoss) || ((m.boss || m.miniBoss) && m.turn % 2 != 0)) continue;
      final nr = m.targetRow + 1;
      if (nr + m.size > kRows) {
        _attackers.add(m);
        continue;
      }
      var free = true;
      for (final o in mobs) {
        if (o == m || o.dead) continue;
        for (var c = m.col; c < m.col + m.size; c++) {
          if (o.occupies(c, nr + m.size - 1)) free = false;
        }
      }
      if (free) m.targetRow = nr;
    }
    for (final it in items) {
      it.fromRow = it.row;
      if (it.targetRow + 1 >= kRows) {
        it.taken = true; // l'objet sort de la grille
      } else {
        final blocked = mobs.any((m) => !m.dead && m.occupies(it.col, it.targetRow + 1));
        if (!blocked) it.targetRow++;
      }
    }
    _advanceSpawns();
    // les boss invoquent des sbires
    for (final m in List<Mob>.of(mobs)) {
      if (!m.dead && m.boss && m.turn % 3 == 0) _summon(m);
    }
    _setPhase(Phase.enemy);
  }

  void _summon(Mob boss) {
    final s = world.roster.where((r) => monsterRoles[r.kind]!.size == 1).toList();
    var n = 0;
    for (final c in [0, kCols - 1, 1, kCols - 2]) {
      if (n >= 2) break;
      if (_blocked(c, 0, 1)) continue;
      final sp = s[rnd.nextInt(s.length)];
      mobs.add(Mob(sp.kind, monsterPals[sp.pal]!, c, 0, _mobHp(rowsSpawned) * 0.8, _mobDmg(rowsSpawned), phase: rnd.nextDouble() * 10));
      n++;
    }
  }

  /// Désigne les tireurs du prochain tour (2 au plus, plus le boss) : ils sont signalés par un « ! ».
  void _planShooters() {
    final cands = <Mob>[];
    for (final m in mobs) {
      m.willShoot = false;
      if (m.dead) continue;
      if (m.boss || m.miniBoss) {
        m.willShoot = (m.turn + 1) % 2 == 0;
        continue;
      }
      final every = m.role.shootEvery;
      if (every > 0 && (m.turn + 1 + m.col) % every == 0) cands.add(m);
    }
    cands.sort((a, b) => (b.targetRow + b.size).compareTo(a.targetRow + a.size));
    for (final m in cands.take(2)) {
      m.willShoot = true;
    }
  }

  void _enemy(double dt) {
    const moveDur = 0.5;
    final k = (phaseT / moveDur).clamp(0.0, 1.0);
    final e = 1 - math.pow(1 - k, 3).toDouble();
    for (final m in mobs) {
      if (_attackers.contains(m)) {
        // charge vers Layjou
        final target = (kDangerY - m.size * kCell) / kCell + 0.6;
        m.row = m.fromRow + (target - m.fromRow) * math.sin(k * math.pi);
        m.strike = k;
      } else {
        m.row = m.fromRow + (m.targetRow - m.fromRow) * e;
      }
    }
    for (final it in items) {
      it.row = it.fromRow + (it.targetRow - it.fromRow) * e;
    }
    // tirs à distance (après le déplacement)
    if (!_shotsFired && phaseT > 0.25) {
      _shotsFired = true;
      for (final m in mobs) {
        if (m.dead || !m.willShoot || _attackers.contains(m)) continue;
        final col = switch (m.kind) {
          MonsterKind.octo => const Color(0xFF3A1E5A),
          MonsterKind.dragon => const Color(0xFFFF7A2F),
          MonsterKind.wasp => const Color(0xFFFFF2A6),
          MonsterKind.antijou => const Color(0xFFFF2B5C),
          _ => m.pal.c,
        };
        final from = Offset(m.center.dx, m.rect.bottom - 10);
        shots.add(Shot(from, kLaunch.translate(rnd.nextDouble() * 40 - 20, 40), m.dmg * ((m.boss || m.miniBoss) ? 0.5 : 0.4), col, m.kind));
        m.wind = 0;
      }
    }
    for (final m in mobs) {
      if (m.willShoot && !_shotsFired) m.wind = math.min(1, m.wind + dt * 4);
      if (_shotsFired && m.willShoot) m.wind = math.max(0, m.wind - dt * 4);
    }
    for (final s in shots) {
      s.t += dt;
      if (s.t >= s.dur) _heroHit(s.dmg, s.color);
    }
    shots.removeWhere((s) => s.t >= s.dur);
    if (k >= 1 && _attackers.isNotEmpty) {
      for (final m in _attackers) {
        if (m.dead) continue;
        _heroHit(m.dmg, m.pal.a);
        m.dead = true;
        m.flash = 0.3;
        _sparks(m.center, m.pal.a, 20);
        if (m.boss || m.miniBoss) bossAlive = false;
      }
      _attackers.clear();
    }
    if (k >= 1 && shots.isEmpty && phaseT > 0.6) {
      for (final m in mobs) {
        m.strike = 0;
        m.wind = 0;
      }
      if (hp <= 0) {
        hp = 0;
        _setPhase(Phase.down);
        onEvent?.call(Ev.down);
        return;
      }
      if (_checkWin()) return;
      _planShooters();
      if (mobs.any((m) => !m.dead && m.targetRow + m.size >= kRows - 1)) onEvent?.call(Ev.danger);
      if (pendingLevels > 0) {
        _openChoice();
      } else {
        _setPhase(Phase.aim);
      }
    }
  }

  void _heroHit(double dmg, Color c) {
    if (shieldUp) {
      shieldUp = false;
      shieldCd = 3;
      _sparks(kLaunch, const Color(0xFFFF8BEA), 16);
      texts.add(FloatText(kLaunch.translate(0, -70), 'BLOCK', const Color(0xFFFF8BEA), 30));
      onEvent?.call(Ev.shieldBlock);
      return;
    }
    hp -= dmg;
    heroHurt = 1;
    texts.add(FloatText(kLaunch.translate(rnd.nextDouble() * 60 - 30, -60), '-${dmg.round()}', const Color(0xFFFF4F6A), 34));
    _sparks(kLaunch.translate(0, 40), c, 14);
    onEvent?.call(Ev.heroHit);
  }

  /* -------------------------------- compétences -------------------------------- */

  void _openChoice() {
    pendingLevels--;
    offer = rollOffer();
    rerolledThisOffer = false;
    _setPhase(Phase.choice);
    onEvent?.call(Ev.levelUp);
  }

  /// Tire 3 compétences : pondérées par rareté, au moins une offensive,
  /// soins favorisés si Layjou est en difficulté (DDA).
  List<SkillId> rollOffer() {
    final pool = skillDefs.values.where((d) => lv(d.id) < d.max).toList();
    final hurt = hp < maxHp * 0.5;
    double w(SkillDef d) {
      var x = switch (d.tier) {
        SkillTier.common => 10.0,
        SkillTier.rare => 6.0,
        SkillTier.epic => 3.0,
      };
      if (d.id == SkillId.heal) x = hurt ? 14 : (hp > maxHp * 0.9 ? 0.5 : 4);
      if (d.id == SkillId.multi && lv(SkillId.multi) < 2) x += 6;
      if (d.id == SkillId.pierce && crabSeen) x += 3;
      return x;
    }

    final out = <SkillId>[];
    final avail = List<SkillDef>.of(pool);
    while (out.length < 3 && avail.isNotEmpty) {
      final total = avail.fold<double>(0, (s, d) => s + w(d));
      var r = rnd.nextDouble() * total;
      var pick = avail.last;
      for (final d in avail) {
        r -= w(d);
        if (r <= 0) {
          pick = d;
          break;
        }
      }
      out.add(pick.id);
      avail.remove(pick);
    }
    if (out.isNotEmpty && !out.any((id) => skillDefs[id]!.offensive)) {
      final off = pool.where((d) => d.offensive && !out.contains(d.id)).toList();
      if (off.isNotEmpty) out[out.length - 1] = off[rnd.nextInt(off.length)].id;
    }
    return out;
  }

  void reroll() {
    offer = rollOffer();
    rerolledThisOffer = true;
  }

  void pick(SkillId id) {
    if (phase != Phase.choice) return;
    skills[id] = lv(id) + 1;
    skillsTaken++;
    switch (id) {
      case SkillId.heal:
        _heal(maxHp * 0.35, null);
      case SkillId.maxhp:
        maxHp *= 1.25;
        _heal(maxHp * 0.2, null);
      case SkillId.shield:
        shieldUp = true;
      default:
        break;
    }
    heroCheer = 1.2;
    if (pendingLevels > 0) {
      _openChoice();
    } else {
      _setPhase(Phase.aim);
    }
  }

  /* ---------------------------------- reprise ---------------------------------- */

  /// Reprise après un K.O. : 60 % des PV et une onde de choc qui nettoie le bas de la grille.
  void revive() {
    revives++;
    hp = maxHp * 0.6;
    shieldUp = lv(SkillId.shield) > 0;
    rings.add(Ring(kLaunch, 900, const Color(0xFFFF5C9D)));
    for (final m in mobs) {
      if (!m.dead && m.targetRow + m.size >= kRows - 3) {
        if (m.boss || m.miniBoss) {
          m.targetRow = math.max(0, m.targetRow - 2);
          m.fromRow = m.row;
          _damage(m, m.maxHp * 0.1);
        } else {
          m.dead = true;
          m.flash = 0.3;
          _sparks(m.center, m.pal.a, 14);
        }
      }
    }
    heroCheer = 1.5;
    _planShooters();
    _setPhase(Phase.aim);
  }

  void giveUp() => _setPhase(Phase.lose);

  /* ----------------------------------- visée ----------------------------------- */

  /// Trajectoire prévue (jusqu'au premier monstre touché, 2 rebonds max).
  List<Offset> predict(Offset dir) {
    final pts = <Offset>[kLaunch];
    var p = kLaunch, v = dir * 12;
    final r = ballR;
    var bounces = 0;
    for (var i = 0; i < 260; i++) {
      p += v;
      if (p.dx < r || p.dx > kW - r) {
        p = Offset(p.dx.clamp(r, kW - r), p.dy);
        v = Offset(-v.dx, v.dy);
        pts.add(p);
        if (++bounces > 2) break;
      }
      if (p.dy < r) {
        p = Offset(p.dx, r);
        v = Offset(v.dx, -v.dy);
        pts.add(p);
        if (++bounces > 2) break;
      }
      var hit = false;
      for (final m in mobs) {
        if (m.dead) continue;
        if (m.rect.inflate(r).contains(p)) {
          hit = true;
          break;
        }
      }
      if (hit) break;
    }
    pts.add(p);
    return pts;
  }

  /// Monstre ennemi dont la ligne la plus basse est la plus proche de Layjou.
  double get dangerLevel {
    var lowest = 0;
    for (final m in mobs) {
      if (!m.dead) lowest = math.max(lowest, m.targetRow + m.size);
    }
    return lowest / kRows;
  }

  RunResult result({required bool win}) => RunResult(
    win: win,
    arena: arena,
    stageIndex: stageIndex,
    hpPct: (hp / maxHp).clamp(0, 1),
    progress: arena ? 0 : (rowsSpawned / rowsTotal).clamp(0, 1),
    revives: revives,
    rows: arena ? turns : rowsSpawned,
    kills: kills,
    crits: crits,
    skills: skillsTaken,
    bosses: bossesBeaten,
    combos: combos,
    sideHits: sideHits,
  );
}
