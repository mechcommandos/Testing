import 'dart:math' as math;
import 'dart:ui';

import '../data/catalog.dart';
import 'ctx.dart';

/// État visuel d'un monstre (repris de Layjou Battle).
/// Repère local : origine au sol, le monstre regarde vers la gauche.
class MonsterLook {
  double t;
  MonsterPal pal;
  double wind; // préparation d'une attaque (0…1)
  double strike; // attaque en cours (0…1)
  bool attacking;
  bool stun;
  bool enraged;
  double hurt; // 0…1
  MonsterLook(this.t, this.pal, {this.wind = 0, this.strike = 0, this.attacking = false, this.stun = false, this.enraged = false, this.hurt = 0});
}

const _white = Color(0xFFFFFFFF);
const _ink = Color(0xFF1A1D38);

/// Dessine un monstre. [x],[y] : pied du monstre ; [scale] : échelle.
void drawMonster(Canvas canvas, MonsterKind kind, MonsterLook m, double x, double y, double scale, {bool flip = false}) {
  final g = Ctx(canvas);
  g.save();
  g.translate(x, y);
  g.scale(flip ? -scale : scale, scale);
  switch (kind) {
    case MonsterKind.blob:
      _blob(g, m);
    case MonsterKind.crab:
      _crab(g, m);
    case MonsterKind.wasp:
      _wasp(g, m);
    case MonsterKind.golem:
      _golem(g, m);
    case MonsterKind.octo:
      _octo(g, m);
    case MonsterKind.dragon:
      _dragon(g, m);
    case MonsterKind.antijou:
      _blob(g, m); // dessiné à part (sprite) ; repli
  }
  g.restore();
}

/// Œil de monstre : regard vers Layjou, paupière fâchée, variantes sonné / touché.
void _eye(Ctx g, double x, double y, double r, MonsterLook m, {Color? lid, Color? iris, double phase = 0}) {
  final lidColor = lid ?? m.pal.b, irisC = iris ?? m.pal.c;
  if (m.stun) {
    g.circle(x, y, r);
    g.fill(_white);
    g.begin();
    for (double a = 0; a < 11; a += 0.3) {
      final rr = (a / 11) * r * 0.8;
      final px = x + math.cos(a + m.t * 6) * rr, py = y + math.sin(a + m.t * 6) * rr;
      a == 0 ? g.moveTo(px, py) : g.lineTo(px, py);
    }
    g.stroke(const Color(0xFF3A3F66), r * 0.16);
    return;
  }
  if (m.hurt > 0.35) {
    g.begin();
    g.moveTo(x + r * 0.6, y - r * 0.55);
    g.lineTo(x - r * 0.45, y);
    g.lineTo(x + r * 0.6, y + r * 0.55);
    g.stroke(_ink, r * 0.28);
    return;
  }
  final blink = ((m.t + phase) % 4.3) > 4.16;
  g.circle(x, y, r);
  g.fillShader(g.rad(x - r * 0.2, y - r * 0.3, 1, r * 1.2, _white, const Color(0xFFD9E2F5)));
  if (blink) {
    g.fill(lidColor);
    return;
  }
  final px = x - r * 0.3, py = y + r * 0.08;
  g.circle(px, py, r * 0.56);
  g.fill(m.enraged ? const Color(0xFFFF2B4E) : irisC);
  g.circle(px - r * 0.06, py, r * 0.28);
  g.fill(const Color(0xFF12142A));
  g.circle(px + r * 0.16, py - r * 0.22, r * 0.14);
  g.fill(_white);
  // paupière fâchée
  final anger = clamp01(0.45 + m.wind * 0.3 + (m.enraged ? 0.2 : 0));
  g.save();
  g.circle(x, y, r + 0.6);
  g.clip();
  g.begin();
  g.moveTo(x - r * 1.3, y - r * 1.4);
  g.lineTo(x + r * 1.3, y - r * 1.4);
  g.lineTo(x + r * 1.3, y - r * (1.05 - anger * 0.5));
  g.lineTo(x - r * 1.3, y - r * (0.5 - anger * 0.75));
  g.close();
  g.fill(lidColor);
  g.restore();
}

void _teeth(Ctx g, double x0, double x1, double y, int n, double h, {bool up = false}) {
  final w = (x1 - x0) / n;
  for (var i = 0; i < n; i++) {
    g.begin();
    g.moveTo(x0 + i * w, y);
    g.lineTo(x0 + (i + 0.5) * w, y + (up ? -h : h));
    g.lineTo(x0 + (i + 1) * w, y);
    g.close();
    g.fill(_white);
  }
}

/// Tentacule / cou / queue : chapelet de disques le long d'une courbe.
void _beads(Ctx g, List<Offset> pts, double r0, double r1, Color a, Color b, {Color? sucker}) {
  final n = pts.length;
  for (var i = 0; i < n; i++) {
    final r = lerp(r0, r1, i / (n - 1));
    g.circle(pts[i].dx, pts[i].dy, r + 1.4);
    g.fill(b);
  }
  for (var i = 0; i < n; i++) {
    final r = lerp(r0, r1, i / (n - 1));
    g.circle(pts[i].dx, pts[i].dy, r);
    g.fill(a);
    if (sucker != null && i % 2 == 0) {
      g.circle(pts[i].dx - r * 0.1, pts[i].dy + r * 0.45, r * 0.34);
      g.fill(sucker);
    }
  }
}

List<Offset> _curve(Offset p0, Offset p1, Offset p2, Offset p3, int n) => [
  for (var i = 0; i < n; i++)
    () {
      final t = i / (n - 1), u = 1 - t;
      return Offset(
        u * u * u * p0.dx + 3 * u * u * t * p1.dx + 3 * u * t * t * p2.dx + t * t * t * p3.dx,
        u * u * u * p0.dy + 3 * u * u * t * p1.dy + 3 * u * t * t * p2.dy + t * t * t * p3.dy,
      );
    }(),
];

/* ------------------------------- Gloupy ------------------------------- */
void _blob(Ctx g, MonsterLook m) {
  final pal = m.pal, t = m.t;
  final sq = math.sin(t * 3) * 0.035 + m.wind * 0.2 - arcK(m.strike) * 0.22;
  g.save();
  g.scale(1 + sq * 0.7, 1 - sq);
  for (final s in [-1.0, 1.0]) {
    final a = math.sin(t * 4 + s) * 0.3 - m.wind * 0.9 * (s < 0 ? 1 : 0.4);
    g.save();
    g.translate(s * 84, -62);
    g.rotate(s * (0.5 + a));
    g.ell(s * 14, 0, 22, 12);
    g.fill(pal.b);
    g.restore();
  }
  g.begin();
  g.moveTo(-94, -10);
  g.bez(-104, -96, -62, -152, 0, -152);
  g.bez(62, -152, 104, -96, 94, -10);
  final d = math.sin(t * 2.4) * 3;
  g.quad(84, 8 + d, 66, -2);
  g.quad(48, 10 - d, 30, -1);
  g.quad(10, 9 + d, -8, -1);
  g.quad(-28, 10 - d, -48, -2);
  g.quad(-70, 9 + d, -94, -10);
  g.close();
  final body = g.p;
  g.fillShader(g.lin(0, -152, 0, 6, pal.a, pal.b));
  g.save();
  g.p = body;
  g.clip();
  g.ell(-6, -34, 62, 44);
  g.alpha = 0.5;
  g.fill(pal.belly);
  g.alpha = 0.35;
  for (var i = 0; i < 6; i++) {
    final yy = (t * 18 + i * 37) % 130;
    g.circle(-60 + i * 26 + math.sin(t * 2 + i) * 5, -8 - yy, 3 + (i % 3) * 2.0);
    g.fill(_white);
  }
  g.alpha = 1;
  g.restore();
  g.alpha = 0.55;
  g.begin();
  g.arc(-4, -62, 76, math.pi * 1.16, math.pi * 1.4);
  g.stroke(_white, 6);
  g.alpha = 1;
  for (final (x, h, ph) in [(-22.0, 22.0, 0.0), (8.0, 28.0, 1.0), (36.0, 18.0, 2.0)]) {
    final sw = math.sin(t * 3 + ph) * 5;
    g.begin();
    g.moveTo(x, -148);
    g.quad(x + sw, -150 - h * 0.6, x + sw * 1.6, -150 - h);
    g.stroke(pal.b, 6);
    g.circle(x + sw * 1.6, -152 - h, 6.5);
    g.fill(pal.c);
  }
  _eye(g, -54, -92, 19, m);
  _eye(g, -6, -96, 23, m, phase: 0.1);
  final open = clamp01(0.25 + m.wind * 0.9 + (m.attacking ? 0.4 : 0) + m.hurt * 0.5);
  g.begin();
  g.moveTo(-74, -58);
  g.quad(-34, -50 + open * 6, 10, -60);
  g.quad(-4, -34 + open * 26, -34, -34 + open * 28);
  g.quad(-64, -36 + open * 22, -74, -58);
  g.close();
  final mouth = g.p;
  g.fill(const Color(0xFF3A0F2E));
  g.save();
  g.p = mouth;
  g.clip();
  _teeth(g, -70, 6, -57, 6, 9 + open * 4);
  g.ell(-30, -20 + open * 20, 22, 12);
  g.fill(const Color(0xFFFF6F91));
  g.restore();
  g.restore();
}

/* -------------------------------- Pinz -------------------------------- */
void _claw(Ctx g, double x, double y, double ang, double size, double open, MonsterPal pal) {
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  g.scale(size);
  for (final s in [-1.0, 1.0]) {
    g.save();
    g.rotate(s * (0.12 + open * 0.42));
    g.begin();
    g.moveTo(4, s * 3);
    g.bez(-8, s * 34, -46, s * 34, -62, s * 6);
    g.quad(-40, s * 12, -24, s * 1);
    g.close();
    g.fillShader(g.lin(0, -20, -50, 20, pal.a, pal.b));
    g.stroke(pal.b, 2);
    g.restore();
  }
  g.circle(0, 0, 15);
  g.fill(pal.b);
  g.circle(0, 0, 8);
  g.fill(pal.c);
  g.restore();
}

void _crab(Ctx g, MonsterLook m) {
  final pal = m.pal, t = m.t;
  final bob = math.sin(t * 5) * 2.5;
  for (final s in [-1.0, 1.0]) {
    for (var i = 0; i < 3; i++) {
      final ph = math.sin(t * 7 + i * 2 + (s > 0 ? 1.5 : 0)) * 5;
      final bx = s * (38 + i * 16), kx = s * (78 + i * 18), fx = s * (88 + i * 22) + ph * 0.6;
      final ky = -68 - i * 4 + ph * 0.5;
      for (final (col, w) in [(pal.b, 11.0), (pal.a, 6.0)]) {
        g.begin();
        g.moveTo(bx, -44 + bob);
        g.lineTo(kx, ky);
        g.lineTo(fx, 0);
        g.stroke(col, w);
      }
      g.circle(kx, ky, 6);
      g.fill(pal.c);
    }
  }
  g.save();
  g.translate(0, bob);
  final snap = 0.5 + 0.5 * math.sin(t * 6);
  g.begin();
  g.moveTo(62, -70);
  g.quad(100, -112, 92, -132);
  g.stroke(pal.b, 14);
  _claw(g, 90, -136, -1.0 + math.sin(t * 2) * 0.1, 0.72, snap, pal);
  for (final (x, h, ph) in [(-44.0, 34.0, 0.0), (-12.0, 42.0, 0.5)]) {
    final sw = math.sin(t * 3 + ph) * 3;
    g.begin();
    g.moveTo(x, -104);
    g.lineTo(x + sw, -104 - h);
    g.stroke(pal.b, 7);
    _eye(g, x + sw, -110 - h, 15, m, phase: ph);
  }
  g.begin();
  g.moveTo(-90, -46);
  g.bez(-92, -106, -50, -126, 0, -126);
  g.bez(50, -126, 92, -106, 90, -46);
  g.quad(0, -20, -90, -46);
  g.close();
  final shell = g.p;
  g.fillShader(g.lin(0, -126, 0, -30, pal.a, pal.b));
  g.stroke(pal.b, 3);
  g.save();
  g.p = shell;
  g.clip();
  g.alpha = 0.5;
  g.ell(0, -40, 78, 22);
  g.fill(pal.belly);
  g.alpha = 0.7;
  g.begin();
  g.arc(0, -40, 62, math.pi, Ctx.tau);
  g.moveTo(-30, -122);
  g.lineTo(-22, -66);
  g.moveTo(30, -122);
  g.lineTo(22, -66);
  g.stroke(pal.b, 2.5);
  g.alpha = 1;
  g.restore();
  g.alpha = 0.5;
  g.begin();
  g.arc(0, -52, 68, math.pi * 1.18, math.pi * 1.42);
  g.stroke(_white, 5);
  g.alpha = 1;
  for (final x in [-64.0, -40.0, 40.0, 64.0]) {
    g.circle(x, -52 - x.abs() * 0.02, 3.4);
    g.fill(pal.c);
  }
  g.rrect(-76, -62, 44, 18 + m.wind * 8, 8);
  g.fill(_ink);
  g.alpha = 0.6 + 0.4 * math.sin(t * 9);
  for (var i = 0; i < 4; i++) {
    g.fillRect(-71 + i * 10.0, -58, 4, 10 + m.wind * 8, pal.c);
  }
  g.alpha = 1;
  // pince avant (bouclier)
  var cx = -118.0, cy = -78.0, ca = 0.15, op = snap * 0.6;
  if (m.attacking || m.wind > 0) {
    final w = easeOut(m.wind), s = easeIn(m.strike);
    cx = lerp(lerp(-118, -96, w), -168, s);
    cy = lerp(lerp(-78, -176, w), -34, s);
    ca = lerp(lerp(0.15, 1.1, w), -0.35, s);
    op = lerp(1, 0, s);
  }
  for (final (col, w) in [(pal.b, 18.0), (pal.a, 10.0)]) {
    g.begin();
    g.moveTo(-70, -66);
    g.quad((cx - 70) / 2, cy - 30, cx + 10, cy);
    g.stroke(col, w);
  }
  _claw(g, cx, cy, ca, 1.12, op, pal);
  g.restore();
}

/* ------------------------------- Bzzork ------------------------------- */
void _wasp(Ctx g, MonsterLook m) {
  final pal = m.pal, t = m.t;
  final bob = math.sin(t * 4) * 7;
  g.save();
  g.translate(0, -104 + bob);
  g.rotate(-0.1 + m.wind * 0.35 - m.strike * 0.5);
  final fl = math.sin(t * 46);
  for (final (x, y, rx, ry, rot) in [(8.0, -30.0, 62.0, 20.0, -0.75), (26.0, -22.0, 50.0, 16.0, -0.3)]) {
    g.save();
    g.translate(x, y);
    g.rotate(rot + fl * 0.28);
    g.alpha = 0.5;
    g.ell(rx * 0.8, 0, rx, ry * (0.6 + 0.4 * fl.abs()));
    g.fill(const Color(0xFFEAF9FF));
    g.stroke(const Color(0xFF9FDCF5), 2);
    g.restore();
  }
  g.alpha = 1;
  final curl = 0.5 + m.wind * 0.5 + arcK(m.strike) * 0.4;
  g.save();
  g.translate(26, 8);
  g.rotate(1.05 + curl);
  g.ell(44, 0, 50, 30);
  final abdomen = g.p;
  g.fillShader(g.lin(0, -30, 0, 30, pal.a, pal.b));
  g.save();
  g.p = abdomen;
  g.clip();
  for (var i = 0; i < 4; i++) {
    g.fillRect(18 + i * 22.0, -34, 10, 68, pal.c);
  }
  g.restore();
  g.begin();
  g.moveTo(90, -9);
  g.lineTo(126, 0);
  g.lineTo(90, 9);
  g.close();
  g.fill(const Color(0xFFF2F6FF));
  g.alpha = 0.5;
  g.ell(40, -14, 30, 6);
  g.fill(_white);
  g.alpha = 1;
  g.restore();
  for (var i = 0; i < 3; i++) {
    final sw = math.sin(t * 6 + i) * 4;
    g.begin();
    g.moveTo(-14 + i * 14.0, 18);
    g.lineTo(-24 + i * 14 + sw, 38);
    g.lineTo(-34 + i * 14 + sw, 46);
    g.stroke(pal.c, 5);
  }
  g.ell(4, 0, 34, 28);
  g.fillShader(g.lin(0, -28, 0, 28, pal.a, pal.b));
  g.alpha = 0.6;
  g.ell(-2, -12, 20, 7, -0.2);
  g.fill(_white);
  g.alpha = 1;
  for (final s in [-1.0, 1.0]) {
    final ex = -84 + s * 14 + math.sin(t * 5 + s) * 4;
    g.begin();
    g.moveTo(-48 + s * 8, -34);
    g.quad(-62 + s * 12, -66, ex, -70);
    g.stroke(pal.c, 4);
    g.circle(ex, -70, 5);
    g.fill(pal.a);
  }
  g.circle(-46, -6, 33);
  g.fillShader(g.lin(0, -40, 0, 28, pal.a, pal.b));
  _eye(g, -62, -12, 15, m, iris: const Color(0xFFFF5C9D), lid: pal.b);
  _eye(g, -32, -16, 17, m, iris: const Color(0xFFFF5C9D), lid: pal.b, phase: 0.1);
  final mo = 0.3 + m.wind * 0.6 + math.sin(t * 8) * 0.1;
  for (final s in [-1.0, 1.0]) {
    g.save();
    g.translate(-56 + s * 9, 20);
    g.rotate(s * mo);
    g.begin();
    g.moveTo(-4, 0);
    g.quad(-2 * s, 16, s * -8, 20);
    g.quad(4, 12, 4, 0);
    g.close();
    g.fill(pal.c);
    g.restore();
  }
  g.restore();
}

/* -------------------------------- Rokko ------------------------------- */
void _rock(Ctx g, List<(double, double)> pts, MonsterPal pal, Shader fillS) {
  g.begin();
  for (var i = 0; i < pts.length; i++) {
    i == 0 ? g.moveTo(pts[i].$1, pts[i].$2) : g.lineTo(pts[i].$1, pts[i].$2);
  }
  g.close();
  g.fillShader(fillS);
  g.stroke(pal.b, 3);
}

void _fist(Ctx g, double x, double y, double r, MonsterPal pal, double t) {
  g.save();
  g.translate(x, y);
  _rock(
    g,
    [(-r, -r * 0.5), (-r * 0.5, -r), (r * 0.6, -r * 0.9), (r, -r * 0.2), (r * 0.8, r * 0.7), (-r * 0.2, r), (-r * 0.95, r * 0.5)],
    pal,
    g.lin(0, -r, 0, r, pal.a, pal.b),
  );
  g.alpha = 0.6 + 0.4 * math.sin(t * 5);
  g.begin();
  g.moveTo(-r * 0.5, -r * 0.2);
  g.lineTo(0, r * 0.1);
  g.lineTo(-r * 0.1, r * 0.6);
  g.moveTo(0, r * 0.1);
  g.lineTo(r * 0.5, -r * 0.1);
  g.stroke(pal.c, 2.5);
  g.alpha = 0.35;
  g.begin();
  g.moveTo(-r * 0.5, -r * 0.9);
  g.lineTo(r * 0.5, -r * 0.82);
  g.lineTo(r * 0.2, -r * 0.5);
  g.lineTo(-r * 0.6, -r * 0.55);
  g.close();
  g.fill(_white);
  g.alpha = 1;
  g.restore();
}

void _golem(Ctx g, MonsterLook m) {
  final pal = m.pal, t = m.t;
  final bob = math.sin(t * 2.4) * 3;
  final pulse = 0.6 + 0.4 * math.sin(t * 4);
  for (final x in [-40.0, 40.0]) {
    _rock(g, [(x - 26, 0), (x - 22, -40), (x + 20, -44), (x + 28, -4), (x + 22, 0)], pal, g.lin(0, -44, 0, 0, pal.a, pal.b));
  }
  _fist(g, 104, -84 + bob * 1.4 + math.sin(t * 2) * 4, 30, pal, t);
  g.save();
  g.translate(0, bob);
  for (final (x, y, h, r) in [(-56.0, -148.0, 44.0, -0.5), (-30.0, -158.0, 30.0, -0.15), (50.0, -150.0, 50.0, 0.4), (26.0, -160.0, 28.0, 0.1)]) {
    g.save();
    g.translate(x, y);
    g.rotate(r);
    g.begin();
    g.moveTo(-10, 4);
    g.lineTo(0, -h);
    g.lineTo(10, 4);
    g.close();
    g.fillShader(g.lin(0, -h, 0, 4, pal.glow, pal.c));
    g.restore();
  }
  _rock(
    g,
    [(-78, -60), (-88, -112), (-62, -150), (-10, -162), (56, -152), (86, -110), (76, -58), (30, -34), (-34, -36)],
    pal,
    g.lin(0, -162, 0, -34, pal.a, pal.b),
  );
  g.alpha = 0.28;
  g.begin();
  g.moveTo(-62, -148);
  g.lineTo(-10, -160);
  g.lineTo(20, -130);
  g.lineTo(-50, -118);
  g.close();
  g.fill(_white);
  g.alpha = pulse;
  g.begin();
  g.moveTo(-10, -96);
  g.lineTo(-44, -72);
  g.lineTo(-58, -78);
  g.moveTo(-10, -96);
  g.lineTo(34, -70);
  g.lineTo(40, -52);
  g.moveTo(-10, -96);
  g.lineTo(8, -132);
  g.lineTo(40, -138);
  g.stroke(pal.c, 3);
  g.alpha = 0.5 + 0.5 * pulse;
  g.circle(-10, -96, 30);
  g.fillShader(g.rad(-10, -96, 2, 30, pal.glow, pal.glow.withValues(alpha: 0)));
  g.alpha = 1;
  g.circle(-10, -96, 15);
  g.fill(pal.c);
  g.circle(-14, -100, 6);
  g.fill(pal.glow);
  // tête
  g.save();
  g.translate(-8, -172 + math.sin(t * 2.4 + 1) * 2);
  g.rotate(-0.06 - m.wind * 0.1);
  _rock(g, [(-34, 10), (-38, -18), (-18, -34), (22, -32), (36, -10), (30, 14), (-10, 18)], pal, g.lin(0, -34, 0, 18, pal.a, pal.b));
  if (m.stun) {
    _eye(g, -18, -8, 9, m);
    _eye(g, 8, -9, 9, m);
  } else {
    g.alpha = 0.75 + 0.25 * pulse;
    final ec = m.enraged ? const Color(0xFFFF2B4E) : pal.c;
    g.begin();
    g.moveTo(-28, -12);
    g.lineTo(-8, -6);
    g.lineTo(-10, 0);
    g.lineTo(-27, -4);
    g.close();
    g.fill(ec);
    g.begin();
    g.moveTo(0, -6);
    g.lineTo(20, -12);
    g.lineTo(19, -4);
    g.lineTo(2, 0);
    g.close();
    g.fill(ec);
    g.alpha = 1;
  }
  g.rrect(-18, 5, 24, 5 + m.wind * 6, 2);
  g.fill(_ink);
  g.restore();
  g.restore();
  var fx = -112.0, fy = -74 + bob * 1.4 - math.sin(t * 2) * 4;
  if (m.wind > 0 || m.attacking) {
    final w = easeOut(m.wind), s = easeIn(m.strike);
    fx = lerp(lerp(-112, -80, w), -130, s);
    fy = lerp(lerp(fy, -214, w), -26, s);
  }
  g.alpha = 0.35;
  g.begin();
  g.moveTo(-70, -110 + bob);
  g.lineTo(fx, fy);
  g.strokeDashed(pal.c, 4, 4, 8);
  g.alpha = 1;
  _fist(g, fx, fy, 37, pal, t);
}

/* ------------------------------- Tentakl ------------------------------ */
void _octo(Ctx g, MonsterLook m) {
  final pal = m.pal, t = m.t;
  final bob = math.sin(t * 2.6) * 5;
  void tent(int i, double sx, double len, double ph, bool atk) {
    final w1 = math.sin(t * 2.6 + ph) * 16, w2 = math.cos(t * 3.1 + ph) * 14;
    var p3 = Offset(sx * 1.9 + w2, -6 + w1.abs() * 0.3), p2 = Offset(sx * 1.7 + w1, -len * 0.25), p1 = Offset(sx * 0.8, -6);
    if (atk) {
      final w = easeOut(m.wind), k = easeIn(m.strike);
      p2 = Offset(lerp(lerp(p2.dx, -70, w), -130, k), lerp(lerp(p2.dy, -230, w), -110, k));
      p3 = Offset(lerp(lerp(p3.dx, -40, w), -190, k), lerp(lerp(p3.dy, -250, w), -40, k));
      p1 = Offset(sx * 0.8, -30);
    }
    _beads(g, _curve(Offset(sx * 0.5, -58 + bob), p1, p2, p3, 15), 17, 5, pal.a, pal.b, sucker: i.isOdd ? null : pal.belly);
  }

  final atk = m.wind > 0 || m.attacking;
  tent(0, 62, 120, 0, false);
  tent(1, 34, 110, 1.3, false);
  tent(2, -24, 110, 2.1, false);
  g.save();
  g.translate(0, bob);
  final pf = 1 + m.wind * 0.06;
  g.begin();
  g.moveTo(-64, -62);
  g.bez(-92 * pf, -120, -66, -206, 0, -206);
  g.bez(66, -206, 92 * pf, -120, 64, -62);
  g.quad(0, -40, -64, -62);
  g.close();
  final head = g.p;
  g.fillShader(g.lin(0, -206, 0, -46, pal.a, pal.b));
  g.save();
  g.p = head;
  g.clip();
  g.alpha = 0.45;
  for (final (x, y, r) in [(30.0, -176.0, 13.0), (52.0, -146.0, 8.0), (8.0, -188.0, 7.0), (-40.0, -182.0, 9.0), (58.0, -108.0, 6.0)]) {
    g.circle(x, y, r);
    g.fill(pal.belly);
  }
  g.alpha = 1;
  g.restore();
  g.alpha = 0.5;
  g.begin();
  g.arc(0, -124, 66, math.pi * 1.2, math.pi * 1.42);
  g.stroke(_white, 6);
  g.alpha = 1;
  _eye(g, -50, -112, 20, m);
  _eye(g, -2, -116, 24, m, phase: 0.15);
  final open = clamp01(0.2 + m.wind + m.hurt * 0.5);
  g.ell(-36, -74, 13 + open * 3, 6 + open * 10);
  g.fill(const Color(0xFF2A0F3A));
  g.restore();
  tent(3, -60, 120, 3.0, false);
  tent(4, -44, 126, 4.2, atk);
  tent(5, 10, 100, 5.1, false);
}

/* ------------------------------- Drakito ------------------------------ */
void _wing(Ctx g, double x, double y, double rot, double s, MonsterPal pal, bool dark) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(s);
  g.begin();
  g.moveTo(0, 0);
  g.lineTo(34, -84);
  g.lineTo(118, -96);
  g.quad(96, -66, 104, -44);
  g.quad(76, -40, 76, -16);
  g.quad(48, -20, 40, 6);
  g.close();
  if (dark) {
    g.fill(pal.b);
  } else {
    g.alpha = 0.92;
    g.fillShader(g.lin(0, -96, 0, 6, pal.c, pal.a));
    g.alpha = 1;
  }
  g.begin();
  g.moveTo(0, 0);
  g.lineTo(34, -84);
  g.lineTo(118, -96);
  g.moveTo(34, -84);
  g.lineTo(104, -44);
  g.moveTo(34, -84);
  g.lineTo(76, -16);
  g.stroke(pal.b, 5);
  g.restore();
}

void _dragon(Ctx g, MonsterLook m) {
  final pal = m.pal, t = m.t;
  final bob = math.sin(t * 2.2) * 3, flap = math.sin(t * 3.2) * 0.14 + m.wind * 0.3 - arcK(m.strike) * 0.5;
  final tw = math.sin(t * 2.5) * 12;
  final tail = _curve(const Offset(62, -40), const Offset(120, -20), Offset(150, -70 + tw), Offset(128 + tw * 0.5, -120 + tw), 13);
  _beads(g, tail, 20, 5, pal.a, pal.b);
  final tp = tail.last;
  g.begin();
  g.moveTo(tp.dx - 12, tp.dy + 4);
  g.lineTo(tp.dx, tp.dy - 24);
  g.lineTo(tp.dx + 12, tp.dy + 4);
  g.close();
  g.fill(pal.c);
  _wing(g, 34, -100 + bob, -0.1 + flap, 1.0, pal, true);
  for (final x in [-16.0, 52.0]) {
    g.ell(x, -18, 22, 24);
    g.fill(pal.b);
    g.rrect(x - 26, -12, 46, 14, 7);
    g.fill(pal.a);
    for (var i = 0; i < 3; i++) {
      g.begin();
      g.moveTo(x - 24 + i * 10, -4);
      g.lineTo(x - 30 + i * 10, 3);
      g.lineTo(x - 18 + i * 10, 2);
      g.close();
      g.fill(_white);
    }
  }
  g.save();
  g.translate(0, bob);
  g.ell(20, -66, 70, 56, -0.12);
  final body = g.p;
  g.fillShader(g.lin(0, -122, 0, -10, pal.a, pal.b));
  g.save();
  g.p = body;
  g.clip();
  g.ell(-18, -52, 44, 48, -0.2);
  g.fill(pal.belly);
  g.alpha = 0.3;
  for (var i = 0; i < 5; i++) {
    g.begin();
    g.arc(-18, -150 + i * 20.0, 60, math.pi * 0.3, math.pi * 0.7);
    g.stroke(pal.b, 2.5);
  }
  g.alpha = 1;
  g.restore();
  for (var i = 0; i < 4; i++) {
    final x = 30 + i * 18.0, y = -118 + i * 9.0;
    g.begin();
    g.moveTo(x - 9, y + 6);
    g.lineTo(x + 3, y - 16);
    g.lineTo(x + 11, y + 8);
    g.close();
    g.fill(pal.c);
  }
  var hx = -78 + math.sin(t * 1.8) * 5, hy = -172 + math.cos(t * 2.2) * 4, jaw = 0.12 + math.max(0, math.sin(t * 2)) * 0.08, ha = 0.0;
  if (m.wind > 0 || m.attacking) {
    final w = easeOut(m.wind);
    hx = lerp(hx, -58, w);
    hy = lerp(hy, -196, w);
    jaw = lerp(jaw, 0.75, math.max(w, m.strike > 0 ? 1 : 0));
    ha = -0.18 * w + 0.12 * (m.strike > 0 ? 1 : 0);
  }
  _beads(g, _curve(const Offset(-24, -98), const Offset(-40, -150), Offset(hx + 50, hy + 30), Offset(hx + 16, hy + 6), 11), 25, 17, pal.a, pal.b);
  g.save();
  g.translate(hx, hy);
  g.rotate(ha);
  for (final (x, r) in [(24.0, 0.5), (10.0, 0.2)]) {
    g.save();
    g.translate(x, -20);
    g.rotate(r);
    g.begin();
    g.moveTo(-7, 4);
    g.quad(4, -22, 26, -34);
    g.quad(12, -12, 8, 6);
    g.close();
    g.fill(const Color(0xFFFFF6DC));
    g.restore();
  }
  g.save();
  g.rotate(-jaw);
  g.begin();
  g.moveTo(18, 8);
  g.quad(-30, 26, -60, 10);
  g.lineTo(-56, 2);
  g.lineTo(14, -2);
  g.close();
  g.fill(pal.b);
  _teeth(g, -54, -10, 4, 5, 8, up: true);
  g.restore();
  g.begin();
  g.moveTo(34, 4);
  g.bez(40, -30, 4, -40, -18, -30);
  g.bez(-40, -30, -66, -22, -70, -6);
  g.quad(-66, 6, -40, 6);
  g.lineTo(20, 12);
  g.close();
  g.fillShader(g.lin(0, -38, 0, 12, pal.a, pal.b));
  _teeth(g, -62, -14, 5, 5, 8);
  g.circle(-60, -12, 3);
  g.fill(_ink);
  _eye(g, -10, -16, 13, m);
  g.restore();
  g.restore();
  _wing(g, 6, -104 + bob, -0.5 + flap * 1.2, 0.86, pal, false);
}
