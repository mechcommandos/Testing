import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui' as ui;
import 'dart:ui';

/// Petite surcouche « façon Canvas 2D » au-dessus de [Canvas] :
/// elle permet de reprendre presque à l'identique le dessin procédural
/// des monstres de Layjou Battle (écrit en JavaScript).
class Ctx {
  final Canvas c;
  Ctx(this.c);

  Path p = Path();
  double alpha = 1;
  final List<double> _alphas = [];
  StrokeCap cap = StrokeCap.round;
  StrokeJoin join = StrokeJoin.round;

  static const tau = math.pi * 2;

  void save() {
    c.save();
    _alphas.add(alpha);
  }

  void restore() {
    c.restore();
    alpha = _alphas.isEmpty ? 1 : _alphas.removeLast();
  }

  void translate(double x, double y) => c.translate(x, y);
  void rotate(double a) => c.rotate(a);
  void scale(double x, [double? y]) => c.scale(x, y ?? x);

  // --------------------------------- chemins ---------------------------------
  bool _open = false; // le chemin courant a-t-il déjà un point ?
  void begin() {
    p = Path();
    _open = false;
  }

  void moveTo(double x, double y) {
    p.moveTo(x, y);
    _open = true;
  }

  void lineTo(double x, double y) {
    _open ? p.lineTo(x, y) : p.moveTo(x, y);
    _open = true;
  }

  void quad(double cx, double cy, double x, double y) => p.quadraticBezierTo(cx, cy, x, y);
  void bez(double c1x, double c1y, double c2x, double c2y, double x, double y) => p.cubicTo(c1x, c1y, c2x, c2y, x, y);
  void close() => p.close();

  /// Arc dans le sens horaire de [a0] à [a1] (comme `ctx.arc`).
  void arc(double x, double y, double r, double a0, double a1) {
    var sweep = a1 - a0;
    if (sweep < 0) sweep += tau;
    p.arcTo(Rect.fromCircle(center: Offset(x, y), radius: r), a0, sweep, !_open);
    _open = true;
  }

  void circle(double x, double y, double r) {
    p = Path()..addOval(Rect.fromCircle(center: Offset(x, y), radius: math.max(0.01, r)));
  }

  void ell(double x, double y, double rx, double ry, [double rot = 0]) {
    final o = Path()..addOval(Rect.fromCenter(center: Offset.zero, width: math.max(0.02, rx * 2), height: math.max(0.02, ry * 2)));
    final m = Float64List(16);
    final cs = math.cos(rot), sn = math.sin(rot);
    m[0] = cs;
    m[1] = sn;
    m[4] = -sn;
    m[5] = cs;
    m[10] = 1;
    m[12] = x;
    m[13] = y;
    m[15] = 1;
    p = o.transform(m);
  }

  void rrect(double x, double y, double w, double h, double r) {
    p = Path()..addRRect(RRect.fromRectAndRadius(Rect.fromLTWH(x, y, w, h), Radius.circular(r)));
  }

  // ------------------------------- remplissage -------------------------------
  Color _a(Color col) => alpha >= 1 ? col : col.withValues(alpha: col.a * alpha);

  void fill(Color col) => c.drawPath(p, Paint()..color = _a(col));

  void fillShader(Shader s) => c.drawPath(
    p,
    Paint()
      ..shader = s
      ..color = Color.fromRGBO(0, 0, 0, alpha.clamp(0, 1)),
  );

  void stroke(Color col, double w) => c.drawPath(
    p,
    Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = w
      ..strokeCap = cap
      ..strokeJoin = join
      ..color = _a(col),
  );

  void strokeDashed(Color col, double w, double on, double off) {
    for (final m in p.computeMetrics()) {
      var d = 0.0;
      while (d < m.length) {
        c.drawPath(
          m.extractPath(d, math.min(m.length, d + on)),
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = w
            ..strokeCap = cap
            ..color = _a(col),
        );
        d += on + off;
      }
    }
  }

  void clip() => c.clipPath(p);

  void fillRect(double x, double y, double w, double h, Color col) => c.drawRect(Rect.fromLTWH(x, y, w, h), Paint()..color = _a(col));

  Shader lin(double x0, double y0, double x1, double y1, Color c0, Color c1) => ui.Gradient.linear(Offset(x0, y0), Offset(x1, y1), [c0, c1]);

  Shader rad(double x, double y, double r0, double r1, Color c0, Color c1) =>
      ui.Gradient.radial(Offset(x, y), math.max(0.01, r1), [c0, c1], [(r0 / r1).clamp(0.0, 0.99), 1]);
}

double lerp(double a, double b, double k) => a + (b - a) * k;
double clamp01(double v) => v < 0 ? 0 : (v > 1 ? 1 : v);
double easeOut(double k) => 1 - (1 - k) * (1 - k);
double easeIn(double k) => k * k;
double arcK(double k) => math.sin(math.pi * clamp01(k));
