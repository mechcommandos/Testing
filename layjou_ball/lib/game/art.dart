import 'dart:math' as math;
import 'dart:ui' as ui;
import 'dart:ui';

import 'ctx.dart';

/* ------------------------------------------------------------------------ *
 *  Dessins vectoriels partagés : accessoires de Layjou, objets de la grille,
 *  décors des mondes (palettes reprises de Layjou Battle).
 * ------------------------------------------------------------------------ */

/// Boîte de l'écran-visage dans chaque pose (coordonnées normalisées), mesurée par tool/build_assets.py.
const standScreen = Rect.fromLTRB(0.1983, 0.1833, 0.8017, 0.4524);
const waveScreen = Rect.fromLTRB(0.2618, 0.175, 0.712, 0.45);
const faceScreen = Rect.fromLTRB(0.1934, 0.335, 0.8208, 0.885);
const waveTilt = -0.13; // la tête de la pose « coucou » est légèrement penchée

/// Dessine l'accessoire [id] autour de l'écran-visage [sb] (en pixels).
void drawAccessory(Canvas canvas, String id, Rect sb, {double tilt = 0, double t = 0}) {
  if (id == 'none') return;
  final g = Ctx(canvas);
  final w = sb.width, h = sb.height;
  g.save();
  g.translate(sb.center.dx, sb.center.dy);
  g.rotate(tilt);
  // repère : origine au centre de l'écran, unité = largeur de l'écran
  g.scale(w / 100);
  final hh = h / w * 100; // hauteur de l'écran dans ce repère
  switch (id) {
    case 'crown':
      g.save();
      g.translate(0, -hh / 2 - 40);
      g.begin();
      g.moveTo(-34, 14);
      g.lineTo(-40, -16);
      g.lineTo(-20, 0);
      g.lineTo(0, -24);
      g.lineTo(20, 0);
      g.lineTo(40, -16);
      g.lineTo(34, 14);
      g.close();
      g.fillShader(g.lin(0, -24, 0, 14, const Color(0xFFFFF0A6), const Color(0xFFFFB31A)));
      g.stroke(const Color(0xFFC77A00), 2.5);
      for (final (x, y, c) in [(-40.0, -16.0, 0xFF39E4FF), (0.0, -24.0, 0xFFFF5C9D), (40.0, -16.0, 0xFF8BE33A)]) {
        g.circle(x, y, 4.6);
        g.fill(Color(c));
      }
      g.rrect(-34, 6, 68, 9, 4);
      g.fill(const Color(0xFFFFC531));
      g.circle(0, 10, 4);
      g.fill(const Color(0xFFFF5C9D));
      g.alpha = 0.5 + 0.5 * math.sin(t * 4);
      g.circle(-14, -4, 2.5);
      g.fill(const Color(0xFFFFFFFF));
      g.restore();
    case 'halo':
      g.save();
      g.translate(0, -hh / 2 - 62 + math.sin(t * 2.4) * 3);
      g.alpha = 0.45;
      g.ell(0, 0, 46, 13);
      g.stroke(const Color(0xFFFFF7CF), 14);
      g.alpha = 1;
      g.ell(0, 0, 42, 11);
      g.stroke(const Color(0xFFFFE14A), 6);
      g.alpha = 0.9;
      g.ell(0, -1, 42, 11);
      g.stroke(const Color(0xFFFFFFFF), 1.8);
      g.restore();
    case 'horns':
      for (final s in [-1.0, 1.0]) {
        g.save();
        g.translate(s * 38, -hh / 2 - 22);
        g.rotate(s * 0.35);
        g.begin();
        g.moveTo(-10, 8);
        g.quad(-12, -16, s * 6, -30);
        g.quad(10, -10, 10, 8);
        g.close();
        g.fillShader(g.lin(0, -30, 0, 8, const Color(0xFFFF8AA5), const Color(0xFFE0264E)));
        g.stroke(const Color(0xFFB01A3A), 2);
        g.restore();
      }
    case 'shades':
      g.save();
      g.translate(0, -hh * 0.06);
      for (final s in [-1.0, 1.0]) {
        g.rrect(s * 25 - 20, -12, 40, 26, 8);
        g.fill(const Color(0xFF14102E));
        g.alpha = 0.8;
        g.rrect(s * 25 - 15, -8, 12, 6, 3);
        g.fill(const Color(0xFF7A5CFF));
        g.alpha = 1;
        g.rrect(s * 25 - 20, -12, 40, 26, 8);
        g.stroke(const Color(0xFFFF2BD6), 2.4);
      }
      g.rrect(-6, -6, 12, 5, 2);
      g.fill(const Color(0xFFFF2BD6));
      // pixels
      for (var i = 0; i < 3; i++) {
        g.fillRect(-38 + i * 7.0, 4, 4, 4, const Color(0xFF39E4FF));
      }
      g.restore();
    case 'cap':
      g.save();
      g.translate(0, -hh / 2 - 22);
      g.begin();
      g.moveTo(-48, 14);
      g.bez(-48, -30, 48, -30, 48, 14);
      g.close();
      g.fillShader(g.lin(0, -26, 0, 14, const Color(0xFFFF6B4A), const Color(0xFFD13A12)));
      g.begin();
      g.moveTo(-50, 12);
      g.quad(-90, 14, -92, 26);
      g.quad(-60, 24, -46, 20);
      g.close();
      g.fill(const Color(0xFFB0261C));
      g.circle(0, -18, 6);
      g.fill(const Color(0xFFFFD24A));
      g.rrect(-12, -6, 24, 12, 4);
      g.fill(const Color(0xFFFFFFFF));
      g.begin();
      g.moveTo(-6, 0);
      g.lineTo(2, -4);
      g.lineTo(-1, 1);
      g.lineTo(6, 0);
      g.stroke(const Color(0xFFD13A12), 2);
      g.restore();
    case 'headband':
      g.save();
      g.translate(0, -hh / 2 - 6);
      g.begin();
      g.moveTo(-56, 6);
      g.quad(0, -16, 56, 6);
      g.lineTo(56, 18);
      g.quad(0, -4, -56, 18);
      g.close();
      g.fill(const Color(0xFFFF3B4E));
      g.circle(0, -1, 7);
      g.fill(const Color(0xFFFFFFFF));
      g.circle(0, -1, 3.5);
      g.fill(const Color(0xFFFF3B4E));
      final fl = math.sin(t * 6) * 4;
      g.begin();
      g.moveTo(54, 10);
      g.quad(72, 4 + fl, 86, 16 + fl);
      g.lineTo(80, 22 + fl);
      g.quad(70, 14, 54, 16);
      g.close();
      g.fill(const Color(0xFFE0263C));
      g.restore();
    case 'bowtie':
      g.save();
      g.translate(0, hh / 2 + 28);
      for (final s in [-1.0, 1.0]) {
        g.begin();
        g.moveTo(0, 0);
        g.lineTo(s * 26, -14);
        g.quad(s * 32, 0, s * 26, 14);
        g.close();
        g.fillShader(g.lin(0, -14, 0, 14, const Color(0xFFFF7AB8), const Color(0xFFD6418A)));
      }
      g.circle(0, 0, 7);
      g.fill(const Color(0xFFFF5C9D));
      g.alpha = 0.7;
      g.circle(-2, -2, 2.5);
      g.fill(const Color(0xFFFFFFFF));
      g.restore();
  }
  g.restore();
}

/* --------------------------------- objets --------------------------------- */

void drawCoinBag(Canvas canvas, Offset c, double r, double t) {
  final g = Ctx(canvas);
  g.save();
  g.translate(c.dx, c.dy + math.sin(t * 3) * 3);
  g.scale(r / 30);
  g.ell(0, 26, 24, 6);
  g.alpha = 0.25;
  g.fill(const Color(0xFF000000));
  g.alpha = 1;
  g.begin();
  g.moveTo(-12, -16);
  g.bez(-34, -6, -36, 24, 0, 24);
  g.bez(36, 24, 34, -6, 12, -16);
  g.close();
  g.fillShader(g.lin(0, -16, 0, 24, const Color(0xFFFFE27A), const Color(0xFFE09A10)));
  g.stroke(const Color(0xFFB06A00), 2);
  g.rrect(-12, -22, 24, 8, 4);
  g.fill(const Color(0xFFB06A00));
  g.circle(0, 6, 9);
  g.fill(const Color(0xFFFFF4C2));
  g.begin();
  g.moveTo(0, 0);
  g.lineTo(0, 12);
  g.stroke(const Color(0xFFE09A10), 3);
  g.restore();
}

void drawHeartPick(Canvas canvas, Offset c, double r, double t) {
  final g = Ctx(canvas);
  final pulse = 1 + math.sin(t * 6) * 0.06;
  g.save();
  g.translate(c.dx, c.dy);
  g.scale(r / 30 * pulse);
  g.alpha = 0.35;
  g.circle(0, 0, 32);
  g.fillShader(g.rad(0, 0, 4, 32, const Color(0xFFFFB3D1), const Color(0x00FFB3D1)));
  g.alpha = 1;
  heartPath(g, 0, 2, 22);
  g.fillShader(g.lin(0, -20, 0, 22, const Color(0xFFFF8AB5), const Color(0xFFE0264E)));
  g.stroke(const Color(0xFFFFFFFF), 3);
  g.ell(-8, -6, 5, 3, -0.6);
  g.fill(const Color(0xCCFFFFFF));
  g.restore();
}

void heartPath(Ctx g, double x, double y, double s) {
  g.begin();
  g.moveTo(x, y + s * 0.9);
  g.bez(x - s * 1.4, y + s * 0.1, x - s * 0.9, y - s * 1.1, x, y - s * 0.4);
  g.bez(x + s * 0.9, y - s * 1.1, x + s * 1.4, y + s * 0.1, x, y + s * 0.9);
  g.close();
}

void drawPlusBall(Canvas canvas, Offset c, double r, double t, Color ball) {
  final g = Ctx(canvas);
  g.save();
  g.translate(c.dx, c.dy + math.sin(t * 2.6) * 3);
  g.scale(r / 30);
  g.alpha = 0.3;
  g.circle(0, 0, 30);
  g.fill(const Color(0xFFFFFFFF));
  g.alpha = 1;
  g.circle(0, 0, 26);
  g.stroke(const Color(0xFFFFFFFF), 3);
  g.circle(6, 4, 12);
  g.fillShader(g.rad(2, 0, 2, 12, const Color(0xFFFFFFFF), ball));
  g.begin();
  g.moveTo(-16, -6);
  g.lineTo(-4, -6);
  g.moveTo(-10, -12);
  g.lineTo(-10, 0);
  g.stroke(const Color(0xFFFFFFFF), 4);
  g.restore();
}

void drawBombCrate(Canvas canvas, Offset c, double r, double t) {
  final g = Ctx(canvas);
  g.save();
  g.translate(c.dx, c.dy);
  g.scale(r / 34);
  g.rrect(-28, -24, 56, 50, 8);
  g.fillShader(g.lin(0, -24, 0, 26, const Color(0xFFC98A4B), const Color(0xFF8A5222)));
  g.stroke(const Color(0xFF5C3312), 3);
  g.begin();
  g.moveTo(-28, -24);
  g.lineTo(28, 26);
  g.moveTo(28, -24);
  g.lineTo(-28, 26);
  g.stroke(const Color(0xFF6E3F18), 3);
  g.circle(0, 2, 13);
  g.fill(const Color(0xFF2B2440));
  g.circle(-4, -2, 4);
  g.fill(const Color(0x88FFFFFF));
  g.begin();
  g.moveTo(6, -9);
  g.quad(14, -22, 8, -30);
  g.stroke(const Color(0xFF9A8A70), 3);
  final f = 0.6 + 0.4 * math.sin(t * 18);
  g.circle(8, -32, 5 * f + 2);
  g.fill(const Color(0xFFFFD24A));
  g.circle(8, -32, 2.5 * f + 1);
  g.fill(const Color(0xFFFFFFFF));
  g.restore();
}

/* --------------------------------- décors --------------------------------- */

class Theme {
  final List<Color> sky;
  final List<double> skyStops;
  final List<Color> ground;
  final List<Color> hill;
  final List<Color> city;
  final double cityDark;
  final Color mote, line;
  const Theme(this.sky, this.skyStops, this.ground, this.hill, this.city, this.cityDark, this.mote, this.line);
}

/// Thèmes des 5 mondes, d'après les décors de Layjou Battle.
const themes = <String, Theme>{
  'candy': Theme(
    [Color(0xFF58C8FF), Color(0xFFBDEEFF), Color(0xFFFFE6F3)],
    [0, 0.55, 1],
    [Color(0xFF8FE8D2), Color(0xFF3FBFB0)],
    [Color(0xFFB9F0C8), Color(0xFF8FE0B4)],
    [Color(0xFFFF9CC4), Color(0xFFFFD27A), Color(0xFFB89CFF), Color(0xFF7FDCFF), Color(0xFFFF8F8F)],
    0,
    Color(0xCCFFFFFF),
    Color(0xFFFFFFFF),
  ),
  'harbor': Theme(
    [Color(0xFF2A1A6E), Color(0xFFB03A9A), Color(0xFFFF7A6B), Color(0xFFFFC97A)],
    [0, 0.45, 0.78, 1],
    [Color(0xFF2A5A8A), Color(0xFF15305A)],
    [Color(0xFF5A2F8F), Color(0xFF3D2278)],
    [Color(0xFFFF5C9D), Color(0xFF39E4FF), Color(0xFFFFD24A), Color(0xFF7A5CFF)],
    0.55,
    Color(0xB3FFDCA0),
    Color(0xFF39E4FF),
  ),
  'desert': Theme(
    [Color(0xFFFF9F5A), Color(0xFFFFCF8A), Color(0xFFFFF0C9)],
    [0, 0.5, 1],
    [Color(0xFFF4C477), Color(0xFFD99245)],
    [Color(0xFFF0B56A), Color(0xFFE39A4E)],
    [Color(0xFFB06BFF), Color(0xFF39E4FF), Color(0xFFFF7AD1)],
    0,
    Color(0xB3FFF0C8),
    Color(0xFFFFF3D0),
  ),
  'frost': Theme(
    [Color(0xFF0B1440), Color(0xFF1D3A8A), Color(0xFF6FC0E0)],
    [0, 0.5, 1],
    [Color(0xFFCFEEFF), Color(0xFF7FB8E0)],
    [Color(0xFF8FC2EE), Color(0xFF6AA0D8)],
    [Color(0xFFDFF4FF), Color(0xFFA9D4FF), Color(0xFFC9B8FF)],
    0,
    Color(0xE6FFFFFF),
    Color(0xFFFFFFFF),
  ),
  'glitch': Theme(
    [Color(0xFF05030F), Color(0xFF1B0B3A), Color(0xFF4A0F6B)],
    [0, 0.6, 1],
    [Color(0xFF1A0B3A), Color(0xFF07040F)],
    [Color(0xFF2A1259), Color(0xFF1C0C40)],
    [Color(0xFFFF2BD6), Color(0xFF00F0FF), Color(0xFF7A5CFF)],
    0.75,
    Color(0xCC00F0FF),
    Color(0xFFFF2BD6),
  ),
};

/// Décor statique d'un monde, enregistré une fois en [ui.Picture] (repère logique [w]×[h]).
ui.Picture buildBackdrop(String worldId, double w, double h, double groundY) {
  final th = themes[worldId] ?? themes['candy']!;
  final rec = ui.PictureRecorder();
  final canvas = Canvas(rec);
  final g = Ctx(canvas);
  final rnd = math.Random(worldId.hashCode);
  canvas.drawRect(Rect.fromLTWH(0, 0, w, h), Paint()..shader = ui.Gradient.linear(Offset.zero, Offset(0, groundY), th.sky, th.skyStops));
  // étoiles / bulles lointaines
  for (var i = 0; i < 60; i++) {
    final x = rnd.nextDouble() * w, y = rnd.nextDouble() * groundY * 0.7;
    g.alpha = 0.15 + rnd.nextDouble() * 0.35;
    g.circle(x, y, 1 + rnd.nextDouble() * 2.5);
    g.fill(th.mote);
  }
  g.alpha = 1;
  // collines
  void hills(double baseY, Color color, double amp, double step) {
    g.begin();
    g.moveTo(-10, baseY + 400);
    var x = -10.0;
    g.lineTo(x, baseY - amp * (0.4 + rnd.nextDouble() * 0.6));
    while (x < w + 10) {
      final nx = x + step * (0.6 + rnd.nextDouble() * 0.8);
      g.quad((x + nx) / 2, baseY - amp * (0.5 + rnd.nextDouble() * 1.1), nx, baseY - amp * (0.2 + rnd.nextDouble() * 0.6));
      x = nx;
    }
    g.lineTo(w + 10, baseY + 400);
    g.close();
    g.fill(color);
  }

  // silhouettes d'immeubles / cristaux, très atténuées pour ne pas gêner la lecture des monstres
  var x = -10.0;
  final baseY = groundY - 120;
  g.alpha = 0.32;
  while (x < w + 10) {
    final bw = 34 + rnd.nextDouble() * 50, bh = 90 + rnd.nextDouble() * 260;
    final col = th.city[rnd.nextInt(th.city.length)];
    g.rrect(x, baseY - bh, bw, bh + 200, 8);
    g.fill(Color.lerp(col, const Color(0xFF0B0A2A), th.cityDark)!);
    for (var wy = baseY - bh + 14; wy < baseY - 10; wy += 22) {
      for (var wx = x + 8; wx < x + bw - 10; wx += 14) {
        if (rnd.nextDouble() > 0.4) g.fillRect(wx, wy, 6, 9, th.cityDark > 0 ? col : const Color(0xB3FFFFFF));
      }
    }
    x += bw + rnd.nextDouble() * 12;
  }
  g.alpha = 0.55;
  hills(groundY - 60, th.hill[0], 70, 170);
  g.alpha = 0.8;
  hills(groundY - 10, th.hill[1], 50, 140);
  g.alpha = 1;
  // voile pour garder un fond calme derrière la grille
  canvas.drawRect(
    Rect.fromLTWH(0, 0, w, groundY),
    Paint()
      ..shader = ui.Gradient.linear(Offset.zero, Offset(0, groundY), [const Color(0x33000000), const Color(0x11000000), const Color(0x00000000)], [0, 0.6, 1]),
  );
  // sol (zone de Layjou)
  canvas.drawRect(Rect.fromLTWH(0, groundY, w, h - groundY), Paint()..shader = ui.Gradient.linear(Offset(0, groundY), Offset(0, h), th.ground));
  g.alpha = 0.5;
  for (var i = 0; i < 9; i++) {
    final yy = groundY + 18 + i * 26.0;
    g.begin();
    g.moveTo(0, yy);
    g.lineTo(w, yy);
    g.stroke(th.line.withValues(alpha: 0.18 - i * 0.015), 2);
  }
  g.alpha = 1;
  return rec.endRecording();
}
