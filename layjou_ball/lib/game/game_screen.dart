import 'dart:async';
import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../core/ads.dart';
import '../core/config.dart';
import '../core/i18n.dart';
import '../core/retention.dart';
import '../core/sfx.dart';
import '../core/store.dart';
import '../data/catalog.dart';
import '../ui/theme.dart';
import 'art.dart';
import 'board_painter.dart';
import 'engine.dart';
import 'skills.dart';

Future<ui.Image> loadUiImage(String asset) async {
  final data = await rootBundle.load(asset);
  final codec = await ui.instantiateImageCodec(data.buffer.asUint8List());
  return (await codec.getNextFrame()).image;
}

/// Résultat renvoyé à l'accueil : rejouer, niveau suivant, ou retour.
enum Exit { home, next, retry, lab }

class GameScreen extends StatefulWidget {
  final int stageIndex;
  final bool arena;
  const GameScreen({super.key, required this.stageIndex, this.arena = false});
  @override
  State<GameScreen> createState() => _GameScreenState();
}

class _GameScreenState extends State<GameScreen> with SingleTickerProviderStateMixin {
  late Engine e;
  late final Ticker _ticker;
  final _frame = ValueNotifier<int>(0);
  final _img = GameImages();
  final _texts = TextCache();
  ui.Picture? _backdrop;
  Duration _last = Duration.zero;
  Offset? _aim;
  String _expr = 'base';
  double _exprT = 0;
  Phase _shownPhase = Phase.intro;
  bool _paused = false;
  bool _resultsDone = false;

  // Demi-tour de Layjou : de face au lancement, de dos pendant la partie,
  // puis de nouveau de face à la fin pour montrer son expression.
  double _facing = 0, _facingTarget = 0, _showcase = 0;
  double _endT = 0; // temps écoulé depuis la fin (victoire, défaite, K.O.)
  static const _turnSpeed = 1 / 0.6; // un demi-tour en 0,6 s
  static const _showDelay = 2.4; // durée de la « vitrine » avant le panneau de résultats
  static const _downDelay = 1.6;
  int _bounceSoundT = 0;

  // résultat
  int _rewardCoins = 0, _rewardXp = 0, _stars = 0, _levelsGained = 0;
  bool _doubled = false;
  ChestLoot? _sessionChest;
  String _tip = '';
  bool _newBest = false;

  Store get S => Store.I;

  @override
  void initState() {
    super.initState();
    _newEngine();
    _ticker = createTicker(_tick)..start();
    _loadImages();
  }

  void _newEngine() {
    e = Engine(stageIndex: widget.arena ? -1 : widget.stageIndex, arena: widget.arena, onEvent: _onEvent);
    _backdrop = buildBackdrop(e.world.id, kW, kH, kDangerY + 40);
    _shownPhase = Phase.intro;
    _resultsDone = false;
    _doubled = false;
    _expr = 'base';
  }

  Future<void> _loadImages() async {
    final skin = S.skinDef;
    _img.hero = await loadUiImage(skin.stand);
    _img.heroSide = await loadUiImage(skin.side);
    _img.heroBack = await loadUiImage(skin.back);
    for (final x in ['happy', 'wow', 'excited', 'worried', 'grumpy', 'sad', 'laugh', 'smug']) {
      _img.faces[x] = await loadUiImage(skin.face(x));
    }
    _img.antijou = await loadUiImage('assets/images/hero/antijou_stand.webp');
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _ticker.dispose();
    _frame.dispose();
    super.dispose();
  }

  void _tick(Duration now) {
    final dt = _last == Duration.zero ? 0.016 : (now - _last).inMicroseconds / 1e6;
    _last = now;
    if (_paused) return;
    e.update(dt);
    final ended = e.phase == Phase.win || e.phase == Phase.lose || e.phase == Phase.down;
    if (e.phase == Phase.intro && e.phaseT > 0.45) _facingTarget = 1;
    if ((e.phase == Phase.aim || e.phase == Phase.fly || e.phase == Phase.enemy || e.phase == Phase.choice)) _facingTarget = 1;
    if (ended) {
      _facingTarget = 0;
      _endT += dt;
    } else {
      _endT = 0;
    }
    final step = _turnSpeed * dt;
    _facing = (_facing - _facingTarget).abs() <= step ? _facingTarget : _facing + (_facingTarget > _facing ? step : -step);
    final showTarget = ended && _facing < 0.05 && !_overlayVisible ? 1.0 : 0.0;
    _showcase += (showTarget - _showcase) * math.min(1, dt * 6);
    if (ended) {
      _expr = _baseExpr();
      _exprT = 0;
    } else if (_exprT > 0) {
      _exprT -= dt;
      if (_exprT <= 0) _expr = _baseExpr();
    } else {
      _expr = _baseExpr();
    }
    _frame.value++;
    if (e.phase != _shownPhase) {
      _shownPhase = e.phase;
      if (e.phase == Phase.win || e.phase == Phase.lose) _finish(e.phase == Phase.win);
      setState(() {});
    } else if (_frame.value % 6 == 0 || (_endT > 0 && _overlayVisible != _wasOverlay)) {
      _wasOverlay = _overlayVisible;
      setState(() {}); // HUD (PV, XP, boss) à 10 Hz
    }
  }

  bool _wasOverlay = false;

  /// Le panneau de fin n'apparaît qu'après que Layjou s'est retourné et a montré son visage.
  bool get _overlayVisible =>
      (e.phase == Phase.down && _endT >= _downDelay) || ((e.phase == Phase.win || e.phase == Phase.lose) && (_endT >= _showDelay || _fromDown));

  /// Après un abandon depuis l'écran K.O., Layjou est déjà de face : pas de seconde attente.
  bool _fromDown = false;

  String _baseExpr() {
    if (e.phase == Phase.win) return 'laugh';
    if (e.phase == Phase.down || e.phase == Phase.lose) return 'sad';
    if (e.hp < e.maxHp * 0.35) return 'worried';
    if (e.phase == Phase.aim && e.dangerLevel >= (kRows - 1) / kRows) return 'worried';
    return 'base';
  }

  void _say(String x, double t) {
    _expr = x;
    _exprT = t;
  }

  void _onEvent(Ev ev, {Offset? at, double v = 0}) {
    switch (ev) {
      case Ev.shoot:
        Sfx.play('shoot', volume: 0.5, minGapMs: 60);
      case Ev.hit:
        if (++_bounceSoundT % 2 == 0) Sfx.play('hit', volume: 0.45, minGapMs: 35);
      case Ev.crit:
        Sfx.play('crit', volume: 0.6, minGapMs: 80);
        if (_exprT <= 0) _say('wow', 0.5);
      case Ev.kill:
        Sfx.play('kill', volume: 0.7, minGapMs: 50);
      case Ev.bossKill:
        Sfx.play('boom');
        _say('laugh', 2);
        haptic(true);
      case Ev.heroHit:
        Sfx.play('hurt');
        _say('sad', 1.1);
        haptic(true);
      case Ev.shieldBlock:
        Sfx.play('freeze');
        _say('smug', 1);
      case Ev.levelUp:
        Sfx.play('levelup');
        _say('excited', 1.5);
      case Ev.coin:
        Sfx.play('coin', volume: 0.6);
      case Ev.heal:
        Sfx.play('coin', volume: 0.4);
        _say('happy', 0.8);
      case Ev.freeze:
        Sfx.play('freeze', volume: 0.5, minGapMs: 120);
      case Ev.burn:
        break;
      case Ev.bolt:
        Sfx.play('zap', volume: 0.5, minGapMs: 90);
      case Ev.blast:
        Sfx.play('boom', volume: 0.7, minGapMs: 90);
      case Ev.win:
        Sfx.play('win');
      case Ev.down:
        Sfx.play('lose');
      case Ev.combo:
        _say('excited', 1.2);
      case Ev.danger:
        _say('worried', 1.2);
      case Ev.wave:
        _say('grumpy', 1.4);
        haptic(true);
    }
  }

  /* ----------------------------------- entrée ----------------------------------- */

  Offset _toLogical(Offset local, Size size) {
    final s = math.min(size.width / kW, size.height / kH);
    final ox = (size.width - kW * s) / 2, oy = (size.height - kH * s) / 2;
    return Offset((local.dx - ox) / s, (local.dy - oy) / s);
  }

  void _aimAt(Offset local, Size size) {
    if (e.phase != Phase.aim || _paused) return;
    final p = _toLogical(local, size);
    _aim = e.dirTo(p);
  }

  void _release() {
    if (e.phase == Phase.aim && _aim != null) {
      e.fire(_aim!);
      if (!S.tutorialDone) {
        S.tutorialDone = true;
        S.save();
      }
    }
    _aim = null;
  }

  /* ---------------------------------- résultats ---------------------------------- */

  void _finish(bool win) {
    if (_resultsDone) return;
    _resultsDone = true;
    final r = e.result(win: win);
    FlowEngine.record(r);
    final gi = widget.stageIndex;
    final boss = e.isBossStage || e.isMiniBossStage;
    if (widget.arena) {
      _newBest = e.turns > S.arenaBest;
      if (_newBest) S.arenaBest = e.turns;
      _rewardCoins = ((e.turns * (8 + S.stage * 1.5)) * (1 + S.perk.coins) * FlowEngine.streakMul()).round() + e.coinsPicked;
      _rewardXp = (e.turns * 2.5).round();
      _tip = '';
    } else if (win) {
      _stars = e.revives > 0 ? 1 : (r.hpPct >= 0.7 ? 3 : (r.hpPct >= 0.35 ? 2 : 1));
      final first = S.stage <= gi;
      _rewardCoins = (stageCoins(gi, boss: boss) * (first ? 1.0 : 0.6) * (1 + S.perk.coins) * FlowEngine.streakMul()).round() + e.coinsPicked;
      _rewardXp = (stageXp(gi, boss: boss) * (1 + S.perk.xp)).round();
      S.stars[gi] = math.max(S.stars[gi] ?? 0, _stars);
      if (first) S.stage = math.min(totalStages, gi + 1);
      _sessionChest = FlowEngine.takeSessionChest();
    } else {
      _rewardCoins = (stageCoins(gi) * 0.25 * r.progress).round() + e.coinsPicked;
      _rewardXp = (stageXp(gi) * 0.3 * r.progress).round();
      _tip = FlowEngine.defeatTip(r, crabHeavy: e.crabSeen, skillsTaken: e.skillsTaken);
    }
    S.coins += _rewardCoins;
    _levelsGained = S.addXp(_rewardXp);
  }

  Future<void> _double() async {
    if (_doubled) return;
    final ok = await Ads.showRewarded();
    if (!mounted) return;
    if (ok) {
      setState(() => _doubled = true);
      S.addCoins(_rewardCoins);
      Sfx.play('coin');
      toast(context, fmt(t('+{n} pièces !', '+{n} coins!'), {'n': _rewardCoins}), color: C.goldDark, icon: Icons.paid_rounded);
    } else {
      toast(context, t('Vidéo indisponible pour le moment.', 'No video available right now.'), color: C.red);
    }
  }

  Future<void> _leave(Exit x) async {
    await Ads.maybeInterstitial();
    if (!mounted) return;
    Navigator.of(context).pop(x);
  }

  /* ------------------------------------ reprise ------------------------------------ */

  int get _reviveCost => Economy.reviveCosts[math.min(e.revives, Economy.reviveCosts.length - 1)];
  bool _videoReviveUsed = false;

  Future<void> _reviveVideo() async {
    final ok = await Ads.showRewarded();
    if (!mounted) return;
    if (ok) {
      _videoReviveUsed = true;
      e.revive();
      Sfx.play('levelup');
      setState(() {});
    } else {
      toast(context, t('Vidéo indisponible pour le moment.', 'No video available right now.'), color: C.red);
    }
  }

  void _reviveCredits() {
    if (S.spendCredits(_reviveCost)) {
      e.revive();
      Sfx.play('levelup');
      setState(() {});
    } else {
      _askCredits();
    }
  }

  void _askCredits() {
    toast(context, t('Pas assez de crédits : la Boutique en propose !', 'Not enough credits: check the Shop!'), color: C.pinkDark, icon: Icons.diamond_rounded);
  }

  Future<void> _rerollVideo() async {
    final ok = await Ads.showRewarded();
    if (!mounted) return;
    if (ok) {
      setState(e.reroll);
    } else {
      toast(context, t('Vidéo indisponible pour le moment.', 'No video available right now.'), color: C.red);
    }
  }

  /* -------------------------------------- UI -------------------------------------- */

  @override
  Widget build(BuildContext context) {
    final pad = MediaQuery.of(context).padding;
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && !_paused && (e.phase == Phase.aim || e.phase == Phase.fly)) setState(() => _paused = true);
      },
      child: Scaffold(
        backgroundColor: const Color(0xFF0D0A2C),
        body: DecoratedBox(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: [Color(0xFF2A1A6E), Color(0xFF120C38), Color(0xFF120C38), Color(0xFF2A1A6E)],
              stops: [0, 0.16, 0.84, 1],
            ),
          ),
          child: Stack(
            children: [
              Positioned.fill(
                child: Column(
                  children: [
                    SizedBox(height: pad.top),
                    _topHud(),
                    Expanded(
                      child: LayoutBuilder(
                        builder: (context, box) {
                          final size = box.biggest;
                          return GestureDetector(
                            behavior: HitTestBehavior.opaque,
                            onPanStart: (d) => _aimAt(d.localPosition, size),
                            onPanUpdate: (d) => _aimAt(d.localPosition, size),
                            onPanEnd: (_) => _release(),
                            onTapDown: (d) => _aimAt(d.localPosition, size),
                            onTapUp: (_) => _release(),
                            child: _backdrop == null
                                ? const SizedBox()
                                : CustomPaint(
                                    size: size,
                                    painter: BoardPainter(e, _img, _backdrop!, _texts, _expr, _aim, _frame, facing: _facing, showcase: _showcase),
                                  ),
                          );
                        },
                      ),
                    ),
                    _bottomHud(),
                    SizedBox(height: pad.bottom),
                  ],
                ),
              ),
              if (e.phase == Phase.fly)
                Positioned(
                  right: 14,
                  bottom: pad.bottom + 86,
                  child: _roundBtn(e.speedMul > 1.5 ? Icons.fast_forward_rounded : Icons.fast_forward_outlined, () {
                    e.hurry();
                    haptic();
                  }, color: e.speedMul > 1.5 ? C.gold : C.violet),
                ),
              if (e.phase == Phase.aim && !S.tutorialDone) const Positioned.fill(child: IgnorePointer(child: _TutorialHand())),
              if (e.phase == Phase.intro) _introBanner(),
              if (e.phase == Phase.choice) _choiceOverlay(),
              if (e.phase == Phase.down && _overlayVisible) _downOverlay(),
              if ((e.phase == Phase.win || e.phase == Phase.lose) && _overlayVisible) _resultOverlay(e.phase == Phase.win),
              if (_paused) _pauseOverlay(),
            ],
          ),
        ),
      ),
    );
  }

  Widget _roundBtn(IconData icon, VoidCallback onTap, {Color color = C.violet, double size = 52}) => GestureDetector(
    onTap: onTap,
    child: Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color.lerp(color, C.white, 0.25)!, color]),
        border: Border.all(color: C.white, width: 2.5),
        boxShadow: const [BoxShadow(color: Color(0x66000000), blurRadius: 8, offset: Offset(0, 4))],
      ),
      child: Icon(icon, color: C.white, size: size * 0.55),
    ),
  );

  Widget _topHud() {
    final boss = e.currentBoss;
    final showBoss = boss != null && !boss.dead;
    final label = widget.arena ? t('Arène infinie', 'Endless Arena') : '${e.world.name.s} · ${e.stageInWorld + 1}/$stagesPerWorld';
    final prog = widget.arena ? null : (e.rowsSpawned / e.rowsTotal).clamp(0.0, 1.0);
    return Padding(
      padding: const EdgeInsets.fromLTRB(10, 6, 10, 4),
      child: Column(
        children: [
          Row(
            children: [
              _roundBtn(Icons.pause_rounded, () {
                if (e.phase == Phase.aim || e.phase == Phase.fly || e.phase == Phase.enemy) setState(() => _paused = true);
              }, size: 42),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(label, style: fx(16), overflow: TextOverflow.ellipsis),
                    const SizedBox(height: 4),
                    if (prog != null)
                      _bar(prog, const [Color(0xFF8BE33A), Color(0xFF3DDC97)], height: 10)
                    else
                      Text(
                        fmt(t('Rangées : {n}  ·  record {b}', 'Rows: {n}  ·  best {b}'), {'n': e.turns, 'b': S.arenaBest}),
                        style: fx(13, color: const Color(0xFFBFC6FF)),
                      ),
                  ],
                ),
              ),
              const SizedBox(width: 10),
              CurrencyPill(icon: const CoinIcon(size: 22), value: short(e.coinsPicked)),
            ],
          ),
          const SizedBox(height: 6),
          // niveau de partie + XP
          Row(
            children: [
              Container(
                width: 34,
                height: 34,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: const LinearGradient(colors: [Color(0xFFFF8AB5), C.pink]),
                  border: Border.all(color: C.white, width: 2),
                ),
                child: Text('${e.runLevel}', style: fx(16)),
              ),
              const SizedBox(width: 8),
              Expanded(child: _bar(e.runXp / e.xpNeed, const [Color(0xFF7FE9FF), C.teal], height: 12)),
            ],
          ),
          if (showBoss) ...[
            const SizedBox(height: 6),
            Row(
              children: [
                Icon(Icons.local_fire_department_rounded, color: boss.boss ? C.pink : C.gold, size: 20),
                const SizedBox(width: 4),
                Text(boss.name?.s ?? '', style: fx(14)),
                const SizedBox(width: 8),
                Expanded(child: _bar(boss.hp / boss.maxHp, const [Color(0xFFFF8A9E), Color(0xFFE0264E)], height: 14, label: short(math.max(0, boss.hp)))),
              ],
            ),
          ],
        ],
      ),
    );
  }

  Widget _bar(double k, List<Color> cols, {double height = 12, String? label}) => Container(
    height: height + 4,
    padding: const EdgeInsets.all(2),
    decoration: BoxDecoration(
      color: const Color(0xB31A1240),
      borderRadius: BorderRadius.circular(height),
      border: Border.all(color: Colors.white24),
    ),
    child: Stack(
      children: [
        FractionallySizedBox(
          widthFactor: k.clamp(0.0, 1.0),
          child: Container(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(height),
              gradient: LinearGradient(colors: cols),
            ),
          ),
        ),
        if (label != null) Center(child: Text(label, style: fx(height * 0.8, height: 1))),
      ],
    ),
  );

  Widget _bottomHud() {
    final hpK = (e.hp / e.maxHp).clamp(0.0, 1.0);
    final hpCols = hpK < 0.35 ? const [Color(0xFFFF8A9E), Color(0xFFE0264E)] : const [Color(0xFF8DF5C4), Color(0xFF1FB57A)];
    final taken = e.skills.entries.where((x) => x.key != SkillId.heal).toList();
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 6, 12, 8),
      child: Row(
        children: [
          const Icon(Icons.favorite_rounded, color: C.pink, size: 24),
          const SizedBox(width: 6),
          SizedBox(width: 120, child: _bar(hpK, hpCols, height: 16, label: '${e.hp.ceil()}/${e.maxHp.round()}')),
          const SizedBox(width: 10),
          Expanded(
            child: SizedBox(
              height: 34,
              child: ListView(
                scrollDirection: Axis.horizontal,
                children: [for (final s in taken) Padding(padding: const EdgeInsets.only(right: 4), child: _skillChip(s.key, s.value))],
              ),
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
            decoration: BoxDecoration(
              color: S.ballDef.color,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: C.white, width: 2),
            ),
            child: Text('● ×${e.ballCount}', style: fx(16)),
          ),
        ],
      ),
    );
  }

  Widget _skillChip(SkillId id, int lvl) {
    final d = skillDefs[id]!;
    return Stack(
      clipBehavior: Clip.none,
      children: [
        Container(
          width: 32,
          height: 32,
          decoration: BoxDecoration(
            color: d.color,
            shape: BoxShape.circle,
            border: Border.all(color: C.white, width: 1.5),
          ),
          child: Icon(d.icon, color: C.white, size: 18),
        ),
        if (lvl > 1)
          Positioned(
            right: -3,
            bottom: -3,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 4),
              decoration: BoxDecoration(color: C.ink, borderRadius: BorderRadius.circular(8)),
              child: Text('$lvl', style: fx(11, shadow: false)),
            ),
          ),
      ],
    );
  }

  Widget _introBanner() {
    final boss = e.isBossStage, mini = e.isMiniBossStage;
    final k = (e.phaseT / 0.35).clamp(0.0, 1.0);
    return Positioned.fill(
      child: IgnorePointer(
        child: Center(
          child: Opacity(
            opacity: e.phaseT > 0.85 ? (1 - (e.phaseT - 0.85) / 0.25).clamp(0.0, 1.0) : k,
            child: Transform.scale(
              scale: 0.7 + 0.3 * Curves.elasticOut.transform(k),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 28, vertical: 14),
                decoration: BoxDecoration(
                  color: const Color(0xCC1A1240),
                  borderRadius: BorderRadius.circular(30),
                  border: Border.all(color: e.world.color, width: 3),
                  boxShadow: [BoxShadow(color: e.world.color.withValues(alpha: 0.5), blurRadius: 24)],
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(widget.arena ? t('ARÈNE', 'ARENA') : fmt(t('NIVEAU {n}', 'STAGE {n}'), {'n': widget.stageIndex + 1}), style: fx(46)),
                    Text(e.world.name.s, style: fx(22, color: e.world.color)),
                    if (boss || mini)
                      Container(
                        margin: const EdgeInsets.only(top: 10),
                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                        decoration: BoxDecoration(
                          color: boss ? C.pinkDark : C.goldDark,
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(color: C.white, width: 2),
                        ),
                        child: Text(
                          boss
                              ? fmt(t('BOSS : {n}', 'BOSS: {n}'), {'n': e.world.boss.name.s})
                              : fmt(t('MINI-BOSS : {n}', 'MINI-BOSS: {n}'), {'n': e.world.miniBoss.name.s}),
                          style: fx(18),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _dim(Widget child) => Positioned.fill(
    child: Container(
      color: const Color(0xB30A0620),
      child: SafeArea(
        child: Center(
          child: SingleChildScrollView(padding: const EdgeInsets.all(16), child: child),
        ),
      ),
    ),
  );

  Widget _choiceOverlay() {
    return _dim(
      Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(t('NIVEAU SUPÉRIEUR !', 'LEVEL UP!'), style: fx(34, color: C.gold)),
          Text(t('Choisis une compétence', 'Pick a skill'), style: fx(18)),
          const SizedBox(height: 14),
          for (final id in e.offer)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: _SkillCard(
                id: id,
                level: e.lv(id),
                onTap: () {
                  haptic(true);
                  Sfx.play('click');
                  setState(() => e.pick(id));
                },
              ),
            ),
          const SizedBox(height: 4),
          if (!e.rerolledThisOffer)
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                JellyButton(label: t('Relancer', 'Reroll'), icon: Icons.smart_display_rounded, color: C.violet, height: 48, fontSize: 17, onTap: _rerollVideo),
                const SizedBox(width: 10),
                JellyButton(
                  height: 48,
                  color: C.pink,
                  onTap: () {
                    if (S.spendCredits(Economy.rerollCost)) {
                      setState(e.reroll);
                    } else {
                      _askCredits();
                    }
                  },
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(t('Relancer ', 'Reroll '), style: fx(17)),
                      const GemIcon(size: 20),
                      Text(' ${Economy.rerollCost}', style: fx(17)),
                    ],
                  ),
                ),
              ],
            ),
        ],
      ),
    );
  }

  Widget _downOverlay() {
    final canVideo = !_videoReviveUsed && Ads.supported;
    return _dim(
      PopCard(
        title: t('Oh non !', 'Oh no!'),
        color: C.red,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (_img.faces['sad'] != null) SizedBox(height: 110, child: RawImage(image: _img.faces['sad'])),
            const SizedBox(height: 6),
            Text(t('Layjou est K.O. ! Continuer la partie ?', 'Layjou is K.O.! Keep playing?'), style: fx(18), textAlign: TextAlign.center),
            const SizedBox(height: 4),
            Text(
              t('Il reprend avec 60 % de PV et repousse les monstres proches.', 'Revives with 60% HP and blasts nearby monsters.'),
              style: fx(14, color: const Color(0xFFC9CCFF), w: FontWeight.w500),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 16),
            if (canVideo)
              JellyButton(
                label: t('Continuer (vidéo)', 'Continue (video)'),
                icon: Icons.smart_display_rounded,
                color: C.green,
                expand: true,
                pulse: true,
                onTap: _reviveVideo,
              ),
            if (canVideo) const SizedBox(height: 10),
            JellyButton(
              color: C.pink,
              expand: true,
              onTap: _reviveCredits,
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(t('Continuer  ', 'Continue  '), style: fx(20)),
                  const GemIcon(size: 24),
                  Text(' $_reviveCost', style: fx(20)),
                ],
              ),
            ),
            const SizedBox(height: 12),
            TextButton(
              onPressed: () => setState(() {
                _fromDown = true;
                e.giveUp();
              }),
              child: Text(t('Abandonner', 'Give up'), style: fx(16, color: const Color(0xFFB9BCE6), shadow: false)),
            ),
          ],
        ),
      ),
    );
  }

  Widget _resultOverlay(bool win) {
    final arena = widget.arena;
    final title = arena
        ? (_newBest ? t('Nouveau record !', 'New record!') : t('Fin de l’Arène', 'Arena over'))
        : (win ? t('Victoire !', 'Victory!') : t('Défaite', 'Defeat'));
    final face = win || _newBest ? _img.faces['laugh'] : _img.faces['sad'];
    final goals = FlowEngine.nextGoals();
    final hasNext = win && !arena && widget.stageIndex + 1 < totalStages;
    return _dim(
      PopCard(
        title: title,
        color: win || _newBest ? C.green : C.violet,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                if (face != null) SizedBox(height: 96, child: RawImage(image: face)),
                if (win && !arena) ...[
                  const SizedBox(width: 10),
                  for (var i = 0; i < 3; i++)
                    Padding(
                      padding: EdgeInsets.only(bottom: i == 1 ? 18 : 0),
                      child: Icon(Icons.star_rounded, size: 46, color: i < _stars ? C.gold : const Color(0x55FFFFFF)),
                    ),
                ],
              ],
            ),
            if (arena) Text(fmt(t('{n} rangées survécues', '{n} rows survived'), {'n': e.turns}), style: fx(20)),
            const SizedBox(height: 10),
            Glass(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                children: [
                  Row(
                    children: [
                      const CoinIcon(size: 28),
                      const SizedBox(width: 6),
                      Text('+${short(_rewardCoins * (_doubled ? 2 : 1))}', style: fx(22)),
                    ],
                  ),
                  Row(
                    children: [
                      const Icon(Icons.auto_awesome_rounded, color: C.teal),
                      const SizedBox(width: 6),
                      Text('+$_rewardXp XP', style: fx(20)),
                    ],
                  ),
                ],
              ),
            ),
            if (_levelsGained > 0) ...[
              const SizedBox(height: 8),
              Text(fmt(t('Niveau {n} atteint ! Le Labo s’agrandit.', 'Reached level {n}! The Lab expands.'), {'n': S.level}), style: fx(16, color: C.gold)),
            ],
            if (_sessionChest != null) ...[
              const SizedBox(height: 8),
              Text(
                fmt(t('Coffre de session : +{c} pièces', 'Session chest: +{c} coins'), {'c': _sessionChest!.coins}) +
                    (_sessionChest!.credits > 0 ? ' · +${_sessionChest!.credits} 💎' : ''),
                style: fx(15, color: C.gold),
              ),
            ],
            if (FlowEngine.sessionStreak > 1 && (win || arena)) ...[
              const SizedBox(height: 6),
              Text(
                fmt(t('Série de session ×{m} sur les pièces', 'Session streak ×{m} on coins'), {'m': FlowEngine.streakMul().toStringAsFixed(1)}),
                style: fx(14, color: const Color(0xFF9FF5D0)),
              ),
            ],
            if (_tip.isNotEmpty) ...[
              const SizedBox(height: 10),
              Glass(
                tint: C.teal,
                padding: const EdgeInsets.all(10),
                child: Row(
                  children: [
                    const Icon(Icons.lightbulb_rounded, color: C.gold),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(_tip, style: fx(14, w: FontWeight.w500)),
                    ),
                  ],
                ),
              ),
            ],
            if (goals.isNotEmpty) ...[
              const SizedBox(height: 10),
              Row(
                children: [
                  const Icon(Icons.flag_rounded, color: C.pink, size: 20),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      goals.first.text,
                      style: fx(14, color: const Color(0xFFFFD0E4), w: FontWeight.w600),
                    ),
                  ),
                ],
              ),
            ],
            const SizedBox(height: 14),
            if (!_doubled && _rewardCoins > 0 && Ads.supported)
              JellyButton(
                label: t('Doubler les pièces', 'Double the coins'),
                icon: Icons.smart_display_rounded,
                color: C.goldDark,
                expand: true,
                onTap: _double,
              ),
            const SizedBox(height: 10),
            Row(
              children: [
                Expanded(
                  child: JellyButton(icon: Icons.home_rounded, color: C.violet, onTap: () => _leave(Exit.home)),
                ),
                const SizedBox(width: 10),
                Expanded(
                  flex: 2,
                  child: hasNext
                      ? JellyButton(label: t('Suivant', 'Next'), icon: Icons.play_arrow_rounded, color: C.green, pulse: true, onTap: () => _leave(Exit.next))
                      : JellyButton(label: t('Rejouer', 'Retry'), icon: Icons.replay_rounded, color: C.teal, pulse: !win, onTap: () => _leave(Exit.retry)),
                ),
                if (!win && !arena) ...[
                  const SizedBox(width: 10),
                  Expanded(
                    child: JellyButton(icon: Icons.science_rounded, color: C.pink, onTap: () => _leave(Exit.lab)),
                  ),
                ],
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _pauseOverlay() => _dim(
    PopCard(
      title: t('Pause', 'Paused'),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          JellyButton(
            label: t('Reprendre', 'Resume'),
            icon: Icons.play_arrow_rounded,
            color: C.green,
            expand: true,
            onTap: () => setState(() => _paused = false),
          ),
          const SizedBox(height: 10),
          JellyButton(
            label: S.sound ? t('Son : activé', 'Sound: on') : t('Son : coupé', 'Sound: off'),
            icon: S.sound ? Icons.volume_up_rounded : Icons.volume_off_rounded,
            color: C.violet,
            expand: true,
            onTap: () => setState(() {
              S.sound = !S.sound;
              S.save();
            }),
          ),
          const SizedBox(height: 10),
          JellyButton(
            label: t('Quitter le niveau', 'Quit stage'),
            icon: Icons.logout_rounded,
            color: C.red,
            expand: true,
            onTap: () {
              setState(() {
                _paused = false;
                e.giveUp();
              });
            },
          ),
        ],
      ),
    ),
  );
}

class _SkillCard extends StatelessWidget {
  final SkillId id;
  final int level;
  final VoidCallback onTap;
  const _SkillCard({required this.id, required this.level, required this.onTap});
  @override
  Widget build(BuildContext context) {
    final d = skillDefs[id]!;
    final desc = d.desc[math.min(level, d.desc.length - 1)].s;
    final tierCol = switch (d.tier) {
      SkillTier.common => const Color(0xFF8FB3FF),
      SkillTier.rare => const Color(0xFF39E4FF),
      SkillTier.epic => const Color(0xFFC58CFF),
    };
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 360,
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(22),
          gradient: LinearGradient(colors: [d.color.withValues(alpha: 0.95), Color.lerp(d.color, const Color(0xFF241A5E), 0.55)!]),
          border: Border.all(color: tierCol, width: 3),
          boxShadow: [BoxShadow(color: d.color.withValues(alpha: 0.4), blurRadius: 16)],
        ),
        child: Row(
          children: [
            Container(
              width: 60,
              height: 60,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: const Color(0x33FFFFFF),
                border: Border.all(color: C.white, width: 2.5),
              ),
              child: Icon(d.icon, color: C.white, size: 34),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Flexible(
                        child: Text(d.name.s, style: fx(20), overflow: TextOverflow.ellipsis),
                      ),
                      const SizedBox(width: 6),
                      if (d.max > 1 && d.max < 99)
                        for (var i = 0; i < d.max; i++)
                          Container(
                            width: 9,
                            height: 9,
                            margin: const EdgeInsets.only(left: 3),
                            decoration: BoxDecoration(shape: BoxShape.circle, color: i < level ? C.white : (i == level ? C.gold : const Color(0x44FFFFFF))),
                          ),
                    ],
                  ),
                  Text(desc, style: fx(15, w: FontWeight.w500)),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Main qui mime le geste de visée au premier lancement.
class _TutorialHand extends StatefulWidget {
  const _TutorialHand();
  @override
  State<_TutorialHand> createState() => _TutorialHandState();
}

class _TutorialHandState extends State<_TutorialHand> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1800))..repeat();
  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
    animation: _c,
    builder: (context, _) {
      final k = Curves.easeInOut.transform(_c.value);
      return Stack(
        children: [
          Align(
            alignment: Alignment(-0.5 + k * 0.9, 0.15 - k * 0.25),
            child: Transform.rotate(
              angle: -0.4,
              child: const Icon(
                Icons.touch_app_rounded,
                size: 64,
                color: C.white,
                shadows: [Shadow(color: Colors.black54, blurRadius: 8)],
              ),
            ),
          ),
          Align(
            alignment: const Alignment(0, 0.5),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              decoration: BoxDecoration(color: const Color(0xCC1A1240), borderRadius: BorderRadius.circular(16)),
              child: Text(t('Glisse pour viser, relâche pour tirer !', 'Drag to aim, release to shoot!'), style: fx(18)),
            ),
          ),
        ],
      );
    },
  );
}
