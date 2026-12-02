import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:material_ui/material_ui.dart';

import '../core/store.dart';
import '../data/catalog.dart';
import 'art.dart';
import 'ctx.dart';
import 'engine.dart';
import 'monster_art.dart';

/// Cache de TextPainter (nombres de dégâts, PV) pour éviter de refaire la mise en page à chaque image.
class TextCache {
  final _map = <String, TextPainter>{};
  TextPainter get(String text, double size, Color color, {bool stroke = true}) {
    final key = '$text|$size|${color.toARGB32()}|$stroke';
    final hit = _map[key];
    if (hit != null) return hit;
    if (_map.length > 400) _map.clear();
    final tp = TextPainter(
      text: TextSpan(
        children: [
          TextSpan(
            text: text,
            style: TextStyle(
              fontFamily: 'Fredoka',
              fontSize: size,
              fontWeight: FontWeight.w700,
              color: color,
              shadows: stroke
                  ? const [Shadow(color: Color(0xCC1A1240), blurRadius: 0, offset: Offset(0, 3)), Shadow(color: Color(0xAA1A1240), blurRadius: 4)]
                  : null,
            ),
          ),
        ],
      ),
      textDirection: TextDirection.ltr,
    )..layout();
    return _map[key] = tp;
  }

  void draw(Canvas c, String text, Offset center, double size, Color color, {double alpha = 1, double scale = 1}) {
    final tp = get(text, size, color);
    c.save();
    c.translate(center.dx, center.dy);
    if (scale != 1) c.scale(scale);
    if (alpha < 1) {
      c.saveLayer(null, Paint()..color = Color.fromRGBO(0, 0, 0, alpha.clamp(0, 1)));
    }
    tp.paint(c, Offset(-tp.width / 2, -tp.height / 2));
    if (alpha < 1) c.restore();
    c.restore();
  }
}

class GameImages {
  ui.Image? hero, heroSide, heroBack, antijou;
  final Map<String, ui.Image> faces = {};
}

class BoardPainter extends CustomPainter {
  final Engine e;
  final GameImages img;
  final ui.Picture backdrop;
  final TextCache texts;
  final String expression;
  final Offset? aim;

  /// 0 = Layjou de face, 1 = de dos (face aux monstres) ; les valeurs intermédiaires animent le demi-tour.
  final double facing;

  /// 0…1 : Layjou grossit pour montrer son expression en fin de partie.
  final double showcase;
  final Listenable repaintOn;
  BoardPainter(this.e, this.img, this.backdrop, this.texts, this.expression, this.aim, this.repaintOn, {this.facing = 1, this.showcase = 0})
    : super(repaint: repaintOn);

  static const _white = Color(0xFFFFFFFF);

  @override
  void paint(Canvas canvas, Size size) {
    final s = math.min(size.width / kW, size.height / kH);
    final ox = (size.width - kW * s) / 2, oy = (size.height - kH * s) / 2;
    canvas.save();
    canvas.translate(ox, oy);
    canvas.scale(s);
    canvas.clipRect(const Rect.fromLTWH(0, 0, kW, kH));
    canvas.drawPicture(backdrop);
    _grid(canvas);
    _danger(canvas);
    for (final it in e.items) {
      _item(canvas, it);
    }
    final order = List<Mob>.of(e.mobs)..sort((a, b) => a.row.compareTo(b.row));
    for (final m in order) {
      _mob(canvas, m);
    }
    for (final m in order) {
      if (!m.dead) _mobHud(canvas, m);
    }
    _shots(canvas);
    if (aim != null && e.phase == Phase.aim) _aimGuide(canvas, aim!);
    _hero(canvas);
    _balls(canvas);
    _fx(canvas);
    canvas.restore();
  }

  void _grid(Canvas c) {
    final p = Paint()..color = const Color(0x14FFFFFF);
    for (var r = 0; r < kRows; r++) {
      for (var col = 0; col < kCols; col++) {
        c.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(col * kCell + 8, r * kCell + 8, kCell - 16, kCell - 16), const Radius.circular(18)), p);
      }
    }
  }

  void _danger(Canvas c) {
    final d = e.dangerLevel;
    final hot = d >= (kRows - 1) / kRows;
    final pulse = hot ? 0.5 + 0.5 * math.sin(e.time * 8) : 0.0;
    final g = Ctx(c);
    g.begin();
    g.moveTo(10, kDangerY);
    g.lineTo(kW - 10, kDangerY);
    g.strokeDashed(Color.lerp(const Color(0x99FFFFFF), const Color(0xFFFF3B5C), hot ? 0.6 + 0.4 * pulse : 0)!, 5, 22, 14);
    if (hot) {
      c.drawRect(
        const Rect.fromLTWH(0, kDangerY - 140, kW, 140),
        Paint()
          ..shader = ui.Gradient.linear(const Offset(0, kDangerY - 140), const Offset(0, kDangerY), [
            const Color(0x00FF3B5C),
            Color.fromRGBO(255, 59, 92, 0.18 + 0.12 * pulse),
          ]),
      );
    }
  }

  void _item(Canvas c, Item it) {
    final ctr = it.center;
    switch (it.kind) {
      case ItemKind.coin:
        drawCoinBag(c, ctr, 30, it.t);
      case ItemKind.heart:
        drawHeartPick(c, ctr, 30, it.t);
      case ItemKind.plus:
        drawPlusBall(c, ctr, 30, it.t, Store.I.ballDef.color);
      case ItemKind.bomb:
        drawBombCrate(c, ctr, 36, it.t);
    }
  }

  void _mob(Canvas c, Mob m) {
    final r = m.rect;
    final look = MonsterLook(
      e.time + m.phase,
      m.pal,
      wind: m.wind,
      strike: m.strike,
      attacking: m.strike > 0,
      stun: m.frozen > 0,
      enraged: m.boss && m.hp < m.maxHp * 0.4,
      hurt: m.hurt,
    );
    final deadFade = m.dead ? (m.flash / 0.35).clamp(0.0, 1.0) : 1.0;
    c.save();
    if (m.dead) {
      final k = 1 - deadFade;
      c.translate(r.center.dx, r.bottom);
      c.scale(1 + k * 0.4, 1 - k * 0.9);
      c.translate(-r.center.dx, -r.bottom);
    }
    if (m.flash > 0 || m.dead) {
      final big = m.boss || m.miniBoss;
      final a = m.dead ? 0.85 : (m.flash / 0.12).clamp(0.0, big ? 0.22 : 0.55);
      c.saveLayer(r.inflate(60), Paint()..colorFilter = ColorFilter.mode(Color.fromRGBO(255, 255, 255, a), BlendMode.srcATop));
    }
    // halo de lisibilité derrière chaque monstre (indispensable dans les mondes sombres)
    if (!m.dead) {
      final dark = e.world.id == 'glitch' || e.world.id == 'harbor';
      final glowC = dark ? const Color(0xFF9FE8FF) : const Color(0xFFFFFFFF);
      c.drawCircle(
        r.center,
        r.width * 0.56,
        Paint()..shader = ui.Gradient.radial(r.center, r.width * 0.6, [glowC.withValues(alpha: dark ? 0.34 : 0.22), glowC.withValues(alpha: 0)]),
      );
    }
    // ombre au sol
    c.drawOval(
      Rect.fromCenter(center: Offset(r.center.dx, r.bottom - 4), width: r.width * 0.7, height: r.height * 0.12),
      Paint()..color = const Color(0x33000000),
    );
    if (m.elite || m.boss || m.miniBoss) {
      final glow = m.boss ? const Color(0xFFFF2BD6) : (m.miniBoss ? const Color(0xFFFFB13D) : const Color(0xFFFFD24A));
      c.drawCircle(
        r.center,
        r.width * 0.55,
        Paint()..shader = ui.Gradient.radial(r.center, r.width * 0.6, [glow.withValues(alpha: 0.35 + 0.1 * math.sin(e.time * 4)), glow.withValues(alpha: 0)]),
      );
    }
    if (m.kind == MonsterKind.antijou && img.antijou != null) {
      _antijou(c, m, r);
    } else {
      final meta = monsterMeta[m.kind]!;
      final sc = math.min(r.width * 1.16 / meta.w, r.height * 1.12 / meta.h);
      drawMonster(c, m.kind, look, r.center.dx + (m.flip ? -8 : 8) * sc, r.bottom - 4, sc, flip: m.flip);
    }
    if (m.frozen > 0) _ice(c, r);
    if (m.burn > 0) _flames(c, r, m.phase);
    if (m.flash > 0 || m.dead) c.restore();
    c.restore();
  }

  void _antijou(Canvas c, Mob m, Rect r) {
    final im = img.antijou!;
    final h = r.height * 1.02, w = h * im.width / im.height;
    final bob = math.sin(e.time * 2.2) * 6;
    final dst = Rect.fromLTWH(r.center.dx - w / 2, r.bottom - h + bob, w, h);
    c.drawCircle(r.center, r.width * 0.5, Paint()..shader = ui.Gradient.radial(r.center, r.width * 0.55, [const Color(0x66FF2BD6), const Color(0x007814DC)]));
    c.drawImageRect(im, Rect.fromLTWH(0, 0, im.width.toDouble(), im.height.toDouble()), dst, Paint()..filterQuality = FilterQuality.medium);
    for (var i = 0; i < 6; i++) {
      final s = (e.time * 9 + i * 7.3).floor();
      final gx = r.left + ((s * 73 + i * 41) % r.width.toInt()), gy = r.top + ((s * 37 + i * 59) % r.height.toInt());
      c.drawRect(Rect.fromLTWH(gx, gy.toDouble(), 20.0 + (s * 13) % 40, 5), Paint()..color = i.isOdd ? const Color(0x8C00F0FF) : const Color(0x8CFF2BD6));
    }
  }

  void _ice(Canvas c, Rect r) {
    final rr = RRect.fromRectAndRadius(r.deflate(4), const Radius.circular(18));
    c.drawRRect(rr, Paint()..color = const Color(0x5599E6FF));
    c.drawRRect(
      rr,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 4
        ..color = const Color(0xCCE6FBFF),
    );
    final p = Path()
      ..moveTo(r.left + 14, r.top + 30)
      ..lineTo(r.left + 30, r.top + 14)
      ..moveTo(r.left + 14, r.top + 48)
      ..lineTo(r.left + 46, r.top + 16);
    c.drawPath(
      p,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 4
        ..strokeCap = StrokeCap.round
        ..color = const Color(0xE6FFFFFF),
    );
  }

  void _flames(Canvas c, Rect r, double ph) {
    for (var i = 0; i < 3; i++) {
      final k = ((e.time * 1.6 + i / 3 + ph) % 1);
      final x = r.left + r.width * (0.25 + 0.25 * i), y = r.bottom - 10 - k * r.height * 0.6;
      final s = (1 - k) * 12 + 4;
      c.drawCircle(Offset(x + math.sin(e.time * 8 + i) * 4, y), s, Paint()..color = Color.fromRGBO(255, 122 + (k * 100).round(), 47, 0.85 * (1 - k)));
    }
  }

  void _mobHud(Canvas c, Mob m) {
    final r = m.rect;
    if (!(m.boss)) {
      final w = math.min(r.width * 0.78, 120.0), h = 20.0;
      final bar = Rect.fromCenter(center: Offset(r.center.dx, r.bottom - 6), width: w, height: h);
      final rr = RRect.fromRectAndRadius(bar, const Radius.circular(10));
      c.drawRRect(rr.shift(const Offset(0, 3)), Paint()..color = const Color(0x66000000));
      c.drawRRect(rr, Paint()..color = const Color(0xE61A1240));
      final k = (m.hp / m.maxHp).clamp(0.0, 1.0);
      if (k > 0) {
        c.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(bar.left + 2, bar.top + 2, (w - 4) * k, h - 4), const Radius.circular(8)),
          Paint()..color = m.elite ? const Color(0xFFFFC531) : (m.miniBoss ? const Color(0xFFFF9A3D) : const Color(0xFFFF4F6A)),
        );
      }
      texts.draw(c, _hpText(m.hp), bar.center.translate(0, -1), 17, _white);
    }
    if (m.willShoot && e.phase == Phase.aim) {
      final p = Offset(r.right - 14, r.top + 14);
      final bob = math.sin(e.time * 6) * 3;
      c.drawCircle(p.translate(0, bob), 15, Paint()..color = const Color(0xFFFF3B5C));
      c.drawCircle(
        p.translate(0, bob),
        15,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 3
          ..color = _white,
      );
      texts.draw(c, '!', p.translate(0, bob - 1), 22, _white);
    }
    if (m.elite) {
      final g = Ctx(c);
      g.save();
      g.translate(r.left + 18, r.top + 14);
      g.scale(0.36);
      g.begin();
      g.moveTo(-34, 14);
      g.lineTo(-40, -16);
      g.lineTo(-20, 0);
      g.lineTo(0, -24);
      g.lineTo(20, 0);
      g.lineTo(40, -16);
      g.lineTo(34, 14);
      g.close();
      g.fill(const Color(0xFFFFC531));
      g.stroke(const Color(0xFFB06A00), 4);
      g.restore();
    }
  }

  String _hpText(double hp) {
    final v = hp.ceil();
    if (v >= 1000000) return '${(v / 1000000).toStringAsFixed(1)}M';
    if (v >= 10000) return '${(v / 1000).round()}k';
    return '$v';
  }

  void _shots(Canvas c) {
    for (final s in e.shots) {
      final p = s.pos;
      final k = (s.t / s.dur).clamp(0.0, 1.0);
      switch (s.kind) {
        case MonsterKind.dragon:
          for (var i = 0; i < 4; i++) {
            c.drawCircle(
              p.translate(-i * 6.0 * (s.to.dx - s.from.dx).sign, i * -10.0),
              18.0 - i * 3,
              Paint()..color = Color.lerp(const Color(0xFFFFE14A), const Color(0xFFFF4F1F), i / 4)!.withValues(alpha: 0.9 - i * 0.18),
            );
          }
        case MonsterKind.octo:
          c.drawCircle(p, 15, Paint()..color = s.color);
          c.drawCircle(p.translate(-5, -5), 5, Paint()..color = const Color(0x88FFFFFF));
        default:
          c.drawCircle(p, 13, Paint()..color = s.color.withValues(alpha: 0.4));
          c.drawCircle(p, 8, Paint()..color = s.color);
      }
      if (k < 1) c.drawCircle(p, 22, Paint()..color = s.color.withValues(alpha: 0.12));
    }
  }

  void _aimGuide(Canvas c, Offset dir) {
    final pts = e.predict(dir);
    final col = Store.I.ballDef.color;
    var acc = 0.0;
    const step = 26.0;
    var next = 0.0;
    for (var i = 0; i < pts.length - 1; i++) {
      final a = pts[i], b = pts[i + 1];
      final seg = (b - a).distance;
      while (next <= acc + seg) {
        final p = Offset.lerp(a, b, (next - acc) / math.max(seg, 1e-3))!;
        final fade = (1 - next / 1400).clamp(0.15, 1.0);
        final pulse = 1 + 0.25 * math.sin(e.time * 10 - next / 40);
        c.drawCircle(p, 6.5 * pulse, Paint()..color = _white.withValues(alpha: 0.9 * fade));
        c.drawCircle(p, 4 * pulse, Paint()..color = col.withValues(alpha: fade));
        next += step;
      }
      acc += seg;
    }
    final end = pts.last;
    c.drawCircle(
      end,
      e.ballR + 6,
      Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 4
        ..color = _white.withValues(alpha: 0.7),
    );
  }

  void _hero(Canvas c) {
    // demi-tour : face -> profil -> dos, avec un écrasement horizontal à chaque changement d'image
    final f = facing.clamp(0.0, 1.0);
    final view = f < 0.35 ? 0 : (f < 0.65 ? 1 : 2);
    final im = switch (view) {
      0 => img.hero,
      1 => img.heroSide ?? img.hero,
      _ => img.heroBack ?? img.hero,
    };
    final turning = f > 0.02 && f < 0.98;
    final squash = turning ? 0.55 + 0.45 * math.min(1.0, math.min((f - 0.35).abs(), (f - 0.65).abs()) * 7) : 1.0;
    final hop = turning ? math.sin(f * math.pi) * 18 : 0.0;
    final cheer = e.heroCheer > 0 ? math.sin(e.time * 14).abs() * 14 * math.min(1, e.heroCheer) : 0.0;
    final bob = math.sin(e.time * 2.6) * 3 - cheer - hop;
    final shake = e.heroHurt > 0 ? math.sin(e.time * 60) * 6 * e.heroHurt : 0.0;
    const h = 200.0;
    // pastille de lancement
    c.drawOval(Rect.fromCenter(center: const Offset(kW / 2, 1132), width: 170, height: 34), Paint()..color = const Color(0x40000000));
    final padGlow = e.phase == Phase.aim ? 0.5 + 0.5 * math.sin(e.time * 4) : 0.2;
    c.drawOval(
      Rect.fromCenter(center: const Offset(kW / 2, 1128), width: 150, height: 26),
      Paint()..color = Store.I.skinDef.main.withValues(alpha: 0.35 + 0.25 * padGlow),
    );
    if (im == null) return;
    final w = h * im.width / im.height;
    final dst = Rect.fromLTWH(kW / 2 - w / 2 + shake, 1140 - h + bob, w, h);
    if (e.shieldUp) {
      c.drawCircle(dst.center, 118, Paint()..shader = ui.Gradient.radial(dst.center, 118, [const Color(0x00FF8BEA), const Color(0x55FF8BEA)]));
      c.drawCircle(
        dst.center,
        118,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 3
          ..color = const Color(0xAAFFFFFF),
      );
    }
    c.save();
    // vitrine de fin de partie : Layjou grandit (pied fixe) pour qu'on voie bien son visage
    final zoom = 1 + 0.55 * Curves.easeOutBack.transform(showcase.clamp(0.0, 1.0));
    c.translate(kW / 2, 1140);
    c.scale(squash * zoom, zoom);
    c.translate(-kW / 2, -1140);
    if (showcase > 0) {
      c.drawCircle(
        dst.center,
        130,
        Paint()..shader = ui.Gradient.radial(dst.center, 130, [Store.I.skinDef.main.withValues(alpha: 0.45 * showcase), const Color(0x00FFFFFF)]),
      );
    }
    final paint = Paint()..filterQuality = FilterQuality.medium;
    if (e.heroHurt > 0.2) paint.colorFilter = ColorFilter.mode(Color.fromRGBO(255, 60, 90, 0.5 * e.heroHurt), BlendMode.srcATop);
    c.drawImageRect(im, Rect.fromLTWH(0, 0, im.width.toDouble(), im.height.toDouble()), dst, paint);
    final sb = Rect.fromLTRB(
      dst.left + standScreen.left * w,
      dst.top + standScreen.top * h,
      dst.left + standScreen.right * w,
      dst.top + standScreen.bottom * h,
    );
    final acc = Store.I.accessory;
    if (view == 0) {
      // expression : l'écran-visage est remplacé par celui de l'expression courante
      final face = img.faces[expression];
      if (face != null && expression != 'base') {
        final fw = face.width.toDouble(), fh = face.height.toDouble();
        final src = Rect.fromLTRB(faceScreen.left * fw, faceScreen.top * fh, faceScreen.right * fw, faceScreen.bottom * fh);
        c.save();
        c.clipRRect(RRect.fromRectAndRadius(sb.deflate(1), Radius.elliptical(sb.width * 0.32, sb.height * 0.42)));
        c.drawImageRect(face, src, sb, paint);
        c.restore();
      }
      drawAccessory(c, acc, sb, t: e.time);
    } else if (view == 2 && const {'crown', 'halo', 'horns', 'cap', 'headband'}.contains(acc)) {
      // de dos : seuls les accessoires portés sur le dessus de la tête restent visibles
      drawAccessory(c, acc, sb, t: e.time);
    } else if (view == 1 && acc == 'halo') {
      drawAccessory(c, acc, sb, t: e.time);
    }
    c.restore();
  }

  void _balls(Canvas c) {
    final bd = Store.I.ballDef;
    for (final b in e.balls) {
      for (var i = 0; i < b.trail.length; i++) {
        final k = (i + 1) / (b.trail.length + 1);
        c.drawCircle(b.trail[i], b.r * (0.35 + 0.5 * k), Paint()..color = bd.glow.withValues(alpha: 0.35 * k));
      }
      c.drawCircle(b.pos, b.r * 1.7, Paint()..color = bd.color.withValues(alpha: 0.22));
      c.drawCircle(
        b.pos,
        b.r,
        Paint()
          ..shader = ui.Gradient.radial(
            b.pos.translate(-b.r * 0.35, -b.r * 0.35),
            b.r * 1.3,
            [_white, bd.color, Color.lerp(bd.color, const Color(0xFF000000), 0.25)!],
            [0, 0.45, 1],
          ),
      );
      if (bd.id == 'heart') {
        final g = Ctx(c);
        heartPath(g, b.pos.dx, b.pos.dy + 1, b.r * 0.42);
        g.fill(const Color(0xE6FFFFFF));
      }
    }
  }

  void _fx(Canvas c) {
    for (final r in e.rings) {
      final k = 1 - r.life / 0.4;
      c.drawCircle(
        r.at,
        r.radius * (0.3 + 0.7 * k),
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 14 * (1 - k) + 2
          ..color = r.color.withValues(alpha: (1 - k) * 0.8),
      );
    }
    for (final p in e.parts) {
      final k = (p.life / p.max).clamp(0.0, 1.0);
      if (p.spark) {
        c.drawLine(
          p.pos,
          p.pos - p.vel * 0.03,
          Paint()
            ..strokeWidth = p.size * 0.6
            ..strokeCap = StrokeCap.round
            ..color = p.color.withValues(alpha: k),
        );
      } else {
        c.drawCircle(p.pos, p.size * (0.4 + 0.6 * k), Paint()..color = p.color.withValues(alpha: k));
      }
    }
    for (final z in e.zaps) {
      final k = z.life / 0.28;
      final path = Path()..moveTo(z.pts.first.dx, z.pts.first.dy);
      for (final p in z.pts.skip(1)) {
        path.lineTo(p.dx, p.dy);
      }
      c.drawPath(
        path,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 12 * k
          ..color = z.color.withValues(alpha: 0.35 * k)
          ..strokeJoin = StrokeJoin.round,
      );
      c.drawPath(
        path,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 4
          ..color = _white.withValues(alpha: k)
          ..strokeJoin = StrokeJoin.round,
      );
    }
    for (final t in e.texts) {
      final k = t.life / 0.9;
      final pop = k > 0.8 ? 1 + (k - 0.8) * 2.5 : 1.0;
      texts.draw(c, t.text, t.pos, t.size, t.color, alpha: math.min(1, k * 2.5), scale: pop);
    }
  }

  @override
  bool shouldRepaint(covariant BoardPainter old) => true;
}
