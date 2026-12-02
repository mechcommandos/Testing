import 'dart:math' as math;
import 'dart:ui' as ui;

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../core/i18n.dart';
import '../core/store.dart';
import '../game/art.dart';
import '../game/ctx.dart';

/// Identité visuelle « bonbon de verre » de LayJou Ball.
class C {
  static const teal = Color(0xFF1CC3D2);
  static const tealDark = Color(0xFF0E9FB3);
  static const pink = Color(0xFFFF5C9D);
  static const pinkDark = Color(0xFFE03A7A);
  static const navy = Color(0xFF0C3A96);
  static const night = Color(0xFF140F3A);
  static const night2 = Color(0xFF241A5E);
  static const violet = Color(0xFF7A5CFF);
  static const gold = Color(0xFFFFD24A);
  static const goldDark = Color(0xFFE09A10);
  static const green = Color(0xFF3DDC97);
  static const red = Color(0xFFFF4F6A);
  static const white = Color(0xFFFFFFFF);
  static const ink = Color(0xFF1A1240);
}

TextStyle fx(double size, {Color color = C.white, FontWeight w = FontWeight.w700, bool shadow = true, double? height}) => TextStyle(
  fontFamily: 'Fredoka',
  fontSize: size,
  fontWeight: w,
  color: color,
  height: height,
  shadows: shadow ? const [Shadow(color: Color(0x991A1240), offset: Offset(0, 2), blurRadius: 0)] : null,
);

ThemeData buildTheme() => ThemeData(
  useMaterial3: true,
  fontFamily: 'Fredoka',
  brightness: Brightness.dark,
  scaffoldBackgroundColor: C.night,
  colorScheme: ColorScheme.fromSeed(seedColor: C.teal, brightness: Brightness.dark),
  splashFactory: NoSplash.splashFactory,
);

void haptic([bool strong = false]) {
  if (!Store.I.haptics) return;
  strong ? HapticFeedback.mediumImpact() : HapticFeedback.selectionClick();
}

/* ------------------------------- fond animé ------------------------------- */

/// Fond nuit violette avec bulles, cœurs et étoiles qui dérivent.
class DreamBackground extends StatefulWidget {
  final Widget child;
  final List<Color>? colors;
  const DreamBackground({super.key, required this.child, this.colors});
  @override
  State<DreamBackground> createState() => _DreamBackgroundState();
}

class _DreamBackgroundState extends State<DreamBackground> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(seconds: 60))..repeat();
  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) =>
      CustomPaint(painter: _DreamPainter(_c, widget.colors ?? const [Color(0xFF3B1F8F), Color(0xFF1B1257), Color(0xFF0D0A2C)]), child: widget.child);
}

class _DreamPainter extends CustomPainter {
  final Animation<double> a;
  final List<Color> colors;
  _DreamPainter(this.a, this.colors) : super(repaint: a);
  static final _rnd = math.Random(7);
  static final _seeds = List.generate(26, (i) => (_rnd.nextDouble(), _rnd.nextDouble(), _rnd.nextDouble(), _rnd.nextInt(3)));

  @override
  void paint(Canvas canvas, Size size) {
    final rect = Offset.zero & size;
    canvas.drawRect(rect, Paint()..shader = ui.Gradient.radial(Offset(size.width * 0.5, size.height * 0.28), size.longestSide * 0.85, colors, [0, 0.55, 1]));
    // halos de couleur
    final t = a.value * math.pi * 2;
    for (final (cx, cy, col, r) in [
      (0.15 + 0.05 * math.sin(t), 0.18, C.teal, 0.55),
      (0.9, 0.42 + 0.04 * math.cos(t * 2), C.pink, 0.5),
      (0.4, 0.95, C.violet, 0.6),
    ]) {
      final c = Offset(size.width * cx, size.height * cy);
      canvas.drawCircle(c, size.width * r, Paint()..shader = ui.Gradient.radial(c, size.width * r, [col.withValues(alpha: 0.22), col.withValues(alpha: 0)]));
    }
    final g = Ctx(canvas);
    for (final (x0, y0, sp, kind) in _seeds) {
      final y = ((y0 - a.value * (0.6 + sp)) % 1.0) * (size.height + 60) - 30;
      final x = x0 * size.width + math.sin(t * 3 + y0 * 10) * 14;
      final s = 4 + sp * 9;
      g.alpha = 0.18 + 0.2 * sp;
      switch (kind) {
        case 0:
          g.circle(x, y, s);
          g.stroke(C.white, 1.6);
        case 1:
          heartPath(g, x, y, s * 0.7);
          g.fill(C.pink);
        default:
          g.circle(x, y, s * 0.35);
          g.fill(C.white);
      }
    }
  }

  @override
  bool shouldRepaint(covariant _DreamPainter old) => false;
}

/* ------------------------------ bouton gelée ------------------------------ */

class JellyButton extends StatefulWidget {
  final String? label;
  final Widget? child;
  final IconData? icon;
  final Color color;
  final VoidCallback? onTap;
  final double height;
  final double fontSize;
  final bool expand;
  final int badge;
  final bool pulse;
  const JellyButton({
    super.key,
    this.label,
    this.child,
    this.icon,
    this.color = C.teal,
    this.onTap,
    this.height = 56,
    this.fontSize = 22,
    this.expand = false,
    this.badge = 0,
    this.pulse = false,
  });
  @override
  State<JellyButton> createState() => _JellyButtonState();
}

class _JellyButtonState extends State<JellyButton> with SingleTickerProviderStateMixin {
  bool _down = false;
  late final AnimationController _p = AnimationController(vsync: this, duration: const Duration(milliseconds: 1200));
  @override
  void initState() {
    super.initState();
    if (widget.pulse) _p.repeat(reverse: true);
  }

  @override
  void didUpdateWidget(covariant JellyButton old) {
    super.didUpdateWidget(old);
    if (widget.pulse && !_p.isAnimating) _p.repeat(reverse: true);
    if (!widget.pulse && _p.isAnimating) _p.stop();
  }

  @override
  void dispose() {
    _p.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final disabled = widget.onTap == null;
    final base = disabled ? const Color(0xFF6B6F8F) : widget.color;
    final hsl = HSLColor.fromColor(base);
    final light = hsl.withLightness((hsl.lightness + 0.14).clamp(0, 1)).toColor();
    final dark = hsl.withLightness((hsl.lightness - 0.2).clamp(0, 1)).toColor();
    final content =
        widget.child ??
        Row(
          mainAxisSize: MainAxisSize.min,
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            if (widget.icon != null)
              Icon(
                widget.icon,
                color: C.white,
                size: widget.fontSize * 1.15,
                shadows: const [Shadow(color: Color(0x661A1240), offset: Offset(0, 2))],
              ),
            if (widget.icon != null && widget.label != null) const SizedBox(width: 8),
            if (widget.label != null)
              Flexible(
                child: Text(widget.label!, style: fx(widget.fontSize), overflow: TextOverflow.ellipsis),
              ),
          ],
        );
    final btn = AnimatedBuilder(
      animation: _p,
      builder: (context, child) => Transform.scale(scale: _down ? 0.93 : 1 + (widget.pulse ? 0.04 * _p.value : 0), child: child),
      child: Container(
        height: widget.height,
        padding: EdgeInsets.only(bottom: _down ? 2 : 6),
        decoration: BoxDecoration(color: dark, borderRadius: BorderRadius.circular(widget.height * 0.42)),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 18),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(widget.height * 0.42),
            gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [light, base]),
            border: Border.all(color: Colors.white.withValues(alpha: 0.5), width: 2),
          ),
          child: Stack(
            alignment: Alignment.center,
            children: [
              Positioned(
                top: 4,
                left: 10,
                right: 10,
                child: Container(
                  height: widget.height * 0.22,
                  decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.32), borderRadius: BorderRadius.circular(20)),
                ),
              ),
              Center(child: content),
            ],
          ),
        ),
      ),
    );
    return Stack(
      clipBehavior: Clip.none,
      children: [
        GestureDetector(
          onTapDown: disabled ? null : (_) => setState(() => _down = true),
          onTapCancel: () => setState(() => _down = false),
          onTapUp: disabled
              ? null
              : (_) {
                  setState(() => _down = false);
                  haptic();
                  widget.onTap!();
                },
          child: widget.expand ? SizedBox(width: double.infinity, child: btn) : btn,
        ),
        if (widget.badge > 0) Positioned(right: -4, top: -6, child: CountBadge(widget.badge)),
      ],
    );
  }
}

class CountBadge extends StatelessWidget {
  final int n;
  const CountBadge(this.n, {super.key});
  @override
  Widget build(BuildContext context) => Container(
    constraints: const BoxConstraints(minWidth: 24),
    height: 24,
    padding: const EdgeInsets.symmetric(horizontal: 6),
    alignment: Alignment.center,
    decoration: BoxDecoration(
      color: C.red,
      borderRadius: BorderRadius.circular(12),
      border: Border.all(color: C.white, width: 2),
    ),
    child: Text('$n', style: fx(13, shadow: false)),
  );
}

/* --------------------------------- panneaux --------------------------------- */

class Glass extends StatelessWidget {
  final Widget child;
  final EdgeInsets padding;
  final Color? tint;
  final double radius;
  final Color? border;
  const Glass({super.key, required this.child, this.padding = const EdgeInsets.all(14), this.tint, this.radius = 24, this.border});
  @override
  Widget build(BuildContext context) => Container(
    padding: padding,
    decoration: BoxDecoration(
      borderRadius: BorderRadius.circular(radius),
      gradient: LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors: [(tint ?? Colors.white).withValues(alpha: 0.20), (tint ?? Colors.white).withValues(alpha: 0.07)],
      ),
      border: Border.all(color: border ?? Colors.white.withValues(alpha: 0.28), width: 1.6),
      boxShadow: const [BoxShadow(color: Color(0x40000000), blurRadius: 18, offset: Offset(0, 8))],
    ),
    child: child,
  );
}

/* ---------------------------------- icônes ---------------------------------- */

/// Pièce d'or frappée d'un cœur.
class CoinIcon extends StatelessWidget {
  final double size;
  const CoinIcon({super.key, this.size = 22});
  @override
  Widget build(BuildContext context) => CustomPaint(size: Size.square(size), painter: _CoinPainter());
}

class _CoinPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size s) {
    final g = Ctx(canvas);
    g.scale(s.width / 40);
    g.circle(20, 22, 17);
    g.fill(C.goldDark);
    g.circle(20, 19, 17);
    g.fillShader(g.lin(0, 2, 0, 36, const Color(0xFFFFF0A6), const Color(0xFFFFC531)));
    g.circle(20, 19, 12);
    g.stroke(const Color(0xFFE6A417), 2.4);
    heartPath(g, 20, 20, 6.5);
    g.fill(const Color(0xFFE6A417));
    g.alpha = 0.7;
    g.ell(13, 11, 4, 2.5, -0.6);
    g.fill(C.white);
  }

  @override
  bool shouldRepaint(covariant CustomPainter old) => false;
}

/// Crédit : gemme-cœur rose.
class GemIcon extends StatelessWidget {
  final double size;
  const GemIcon({super.key, this.size = 22});
  @override
  Widget build(BuildContext context) => CustomPaint(size: Size.square(size), painter: _GemPainter());
}

class _GemPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size s) {
    final g = Ctx(canvas);
    g.scale(s.width / 40);
    g.begin();
    g.moveTo(20, 37);
    g.lineTo(3, 15);
    g.lineTo(10, 5);
    g.lineTo(30, 5);
    g.lineTo(37, 15);
    g.close();
    g.fillShader(g.lin(0, 5, 0, 37, const Color(0xFFFFB3D9), const Color(0xFFE0267A)));
    g.stroke(const Color(0xFFB0145C), 2);
    g.begin();
    g.moveTo(3, 15);
    g.lineTo(37, 15);
    g.moveTo(14, 5);
    g.lineTo(11, 15);
    g.lineTo(20, 37);
    g.lineTo(29, 15);
    g.lineTo(26, 5);
    g.alpha = 0.6;
    g.stroke(C.white, 1.6);
    g.alpha = 0.8;
    g.begin();
    g.moveTo(12, 8);
    g.lineTo(17, 8);
    g.lineTo(14, 13);
    g.close();
    g.fill(C.white);
  }

  @override
  bool shouldRepaint(covariant CustomPainter old) => false;
}

class PlayIcon extends StatelessWidget {
  final double size;
  const PlayIcon({super.key, this.size = 22});
  @override
  Widget build(BuildContext context) => Icon(Icons.smart_display_rounded, size: size, color: C.white);
}

/* ------------------------------ barre de monnaies ------------------------------ */

class CurrencyPill extends StatelessWidget {
  final Widget icon;
  final String value;
  final VoidCallback? onPlus;
  const CurrencyPill({super.key, required this.icon, required this.value, this.onPlus});
  @override
  Widget build(BuildContext context) => GestureDetector(
    onTap: onPlus,
    child: Container(
      height: 36,
      padding: const EdgeInsets.only(left: 4, right: 4),
      decoration: BoxDecoration(
        color: const Color(0x991A1240),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: Colors.white.withValues(alpha: 0.25), width: 1.5),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          icon,
          const SizedBox(width: 6),
          Text(value, style: fx(17)),
          const SizedBox(width: 6),
          if (onPlus != null)
            Container(
              width: 24,
              height: 24,
              decoration: BoxDecoration(
                color: C.green,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: C.white, width: 1.5),
              ),
              child: const Icon(Icons.add_rounded, size: 18, color: C.white),
            ),
        ],
      ),
    ),
  );
}

/* -------------------------------- notifications -------------------------------- */

void toast(BuildContext context, String msg, {Color color = C.violet, IconData icon = Icons.info_rounded}) {
  final overlay = Overlay.of(context);
  late OverlayEntry entry;
  entry = OverlayEntry(
    builder: (_) => _Toast(msg: msg, color: color, icon: icon, onDone: () => entry.remove()),
  );
  overlay.insert(entry);
}

class _Toast extends StatefulWidget {
  final String msg;
  final Color color;
  final IconData icon;
  final VoidCallback onDone;
  const _Toast({required this.msg, required this.color, required this.icon, required this.onDone});
  @override
  State<_Toast> createState() => _ToastState();
}

class _ToastState extends State<_Toast> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 2600))..forward().whenComplete(widget.onDone);
  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Positioned(
    top: MediaQuery.of(context).padding.top + 70,
    left: 24,
    right: 24,
    child: IgnorePointer(
      child: AnimatedBuilder(
        animation: _c,
        builder: (_, child) {
          final v = _c.value;
          final k = v < 0.12 ? v / 0.12 : (v > 0.85 ? (1 - v) / 0.15 : 1.0);
          return Opacity(
            opacity: k.clamp(0, 1),
            child: Transform.translate(offset: Offset(0, -20 * (1 - k)), child: child),
          );
        },
        child: Material(
          color: Colors.transparent,
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: BoxDecoration(
              color: widget.color,
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: C.white, width: 2),
              boxShadow: const [BoxShadow(color: Color(0x55000000), blurRadius: 16, offset: Offset(0, 6))],
            ),
            child: Row(
              children: [
                Icon(widget.icon, color: C.white),
                const SizedBox(width: 10),
                Expanded(child: Text(widget.msg, style: fx(16))),
              ],
            ),
          ),
        ),
      ),
    ),
  );
}

/* ---------------------------------- dialogues ---------------------------------- */

Future<T?> showPop<T>(BuildContext context, Widget Function(BuildContext) builder, {bool dismissible = true}) => showGeneralDialog<T>(
  context: context,
  barrierDismissible: dismissible,
  barrierLabel: 'close',
  barrierColor: const Color(0xB30A0620),
  transitionDuration: const Duration(milliseconds: 320),
  pageBuilder: (ctx, _, _) => SafeArea(
    child: Center(
      child: Padding(padding: const EdgeInsets.all(18), child: builder(ctx)),
    ),
  ),
  transitionBuilder: (ctx, a, _, child) {
    final k = Curves.elasticOut.transform(a.value.clamp(0, 1));
    return Opacity(
      opacity: a.value.clamp(0, 1),
      child: Transform.scale(scale: 0.6 + 0.4 * k, child: child),
    );
  },
);

/// Carte de dialogue : en-tête coloré + contenu.
class PopCard extends StatelessWidget {
  final String title;
  final Widget child;
  final Color color;
  final VoidCallback? onClose;
  const PopCard({super.key, required this.title, required this.child, this.color = C.violet, this.onClose});
  @override
  Widget build(BuildContext context) => ConstrainedBox(
    constraints: const BoxConstraints(maxWidth: 420),
    child: Material(
      color: Colors.transparent,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Container(
            margin: const EdgeInsets.only(top: 22),
            padding: const EdgeInsets.fromLTRB(18, 36, 18, 18),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(30),
              gradient: const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFF3A2A8F), Color(0xFF1F1660)]),
              border: Border.all(color: Colors.white.withValues(alpha: 0.5), width: 2.5),
              boxShadow: const [BoxShadow(color: Color(0x80000000), blurRadius: 30, offset: Offset(0, 14))],
            ),
            child: child,
          ),
          Positioned(
            top: 0,
            left: 40,
            right: 40,
            child: Container(
              height: 46,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                gradient: LinearGradient(colors: [HSLColor.fromColor(color).withLightness(0.68).toColor(), color]),
                borderRadius: BorderRadius.circular(23),
                border: Border.all(color: C.white, width: 2.5),
                boxShadow: const [BoxShadow(color: Color(0x55000000), blurRadius: 10, offset: Offset(0, 4))],
              ),
              child: Text(title, style: fx(22), overflow: TextOverflow.ellipsis),
            ),
          ),
          if (onClose != null)
            Positioned(
              top: 10,
              right: -6,
              child: GestureDetector(
                onTap: onClose,
                child: Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: C.red,
                    shape: BoxShape.circle,
                    border: Border.all(color: C.white, width: 2.5),
                  ),
                  child: const Icon(Icons.close_rounded, color: C.white),
                ),
              ),
            ),
        ],
      ),
    ),
  );
}

/// Titre « LayJou Ball » en lettres bonbon.
class Logo extends StatelessWidget {
  final double size;
  const Logo({super.key, this.size = 46});
  @override
  Widget build(BuildContext context) {
    Widget word(String s, List<Color> cols, double sz) => Stack(
      children: [
        Text(
          s,
          style: TextStyle(
            fontFamily: 'Fredoka',
            fontSize: sz,
            fontWeight: FontWeight.w700,
            height: 1,
            foreground: Paint()
              ..style = PaintingStyle.stroke
              ..strokeWidth = sz * 0.2
              ..strokeJoin = StrokeJoin.round
              ..color = C.ink,
          ),
        ),
        Text(
          s,
          style: TextStyle(
            fontFamily: 'Fredoka',
            fontSize: sz,
            fontWeight: FontWeight.w700,
            height: 1,
            foreground: Paint()..shader = ui.Gradient.linear(Offset(0, sz * 0.1), Offset(0, sz), cols),
          ),
        ),
      ],
    );
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        word('LayJou', const [Color(0xFFB5FBFF), Color(0xFF1CC3D2)], size),
        Transform.translate(
          offset: Offset(0, -size * 0.12),
          child: Transform.rotate(angle: -0.04, child: word('BALL', const [Color(0xFFFFD0E4), Color(0xFFFF5C9D)], size * 1.12)),
        ),
      ],
    );
  }
}

String priceLabel(int n) => short(n);
