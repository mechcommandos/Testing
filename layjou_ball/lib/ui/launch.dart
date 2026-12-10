import 'dart:async';
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

/// Tablettes et iPad : la mise en page du téléphone est agrandie pour remplir l'écran, avec les mêmes proportions
/// (même principe que les autres jeux Layjou). Sur téléphone, rien ne change.
class TabletScale extends StatelessWidget {
  final Widget child;
  const TabletScale({super.key, required this.child});

  static const double _refW = 390, _refH = 844;

  /// Échelle appliquée à l'interface pour un écran donné (1 sur téléphone).
  static double scaleFor(Size size) {
    if (size.shortestSide < 600) return 1;
    return math.min(2.2, math.max(1.0, math.min(size.width / _refW, size.height / _refH)));
  }

  @override
  Widget build(BuildContext context) {
    final mq = MediaQuery.of(context);
    final s = scaleFor(mq.size);
    if (s <= 1.001) return child;
    final w = mq.size.width / s, h = mq.size.height / s;
    return MediaQuery(
      data: mq.copyWith(
        size: Size(w, h),
        devicePixelRatio: mq.devicePixelRatio * s,
        padding: mq.padding / s,
        viewPadding: mq.viewPadding / s,
        viewInsets: mq.viewInsets / s,
      ),
      child: OverflowBox(
        alignment: Alignment.topLeft,
        minWidth: w,
        maxWidth: w,
        minHeight: h,
        maxHeight: h,
        child: Transform.scale(scale: s, alignment: Alignment.topLeft, child: child),
      ),
    );
  }
}

/// Écran de lancement : illustration plein écran et loader circulaire, affiché 3 secondes au minimum.
class LaunchGate extends StatefulWidget {
  final Widget child;

  /// Durée minimale d'affichage (ramenée à zéro pour les captures et les tests).
  final Duration minimum;
  const LaunchGate({super.key, required this.child, this.minimum = const Duration(seconds: 3)});

  @override
  State<LaunchGate> createState() => _LaunchGateState();
}

class _LaunchGateState extends State<LaunchGate> {
  static const _art = AssetImage('assets/images/launch/splash.webp');
  bool _fading = false, _gone = false;
  bool _started = false;
  Timer? _timer;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_started) return;
    _started = true;
    if (widget.minimum == Duration.zero) {
      _gone = true;
      return;
    }
    // le délai démarre quand l'illustration est prête à être affichée
    precacheImage(_art, context).catchError((_) {}).whenComplete(() {
      _timer = Timer(widget.minimum, () {
        if (mounted) setState(() => _fading = true);
      });
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_gone) return widget.child;
    return Stack(
      fit: StackFit.expand,
      children: [
        widget.child,
        IgnorePointer(
          ignoring: _fading,
          child: AnimatedOpacity(
            opacity: _fading ? 0 : 1,
            duration: const Duration(milliseconds: 380),
            onEnd: () {
              if (_fading && mounted) setState(() => _gone = true);
            },
            child: const _LaunchArt(image: _art),
          ),
        ),
      ],
    );
  }
}

class _LaunchArt extends StatelessWidget {
  final ImageProvider image;
  const _LaunchArt({required this.image});

  @override
  Widget build(BuildContext context) {
    final mq = MediaQuery.of(context);
    final tablet = mq.size.shortestSide >= 600;
    return ColoredBox(
      color: const Color(0xFF34212E),
      child: Stack(
        fit: StackFit.expand,
        children: [
          // téléphone : image centrée sur toute la hauteur ; tablette : cadrage haut, pour garder le logo entier
          Image(image: image, fit: BoxFit.cover, alignment: tablet ? const Alignment(0, -0.8) : Alignment.center, filterQuality: FilterQuality.medium),
          Positioned(
            left: 0,
            right: 0,
            bottom: mq.padding.bottom + mq.size.height * 0.07,
            // le loader suit l'échelle tablette (l'écran de lancement est hors de TabletScale)
            child: Center(child: Transform.scale(scale: TabletScale.scaleFor(mq.size), alignment: Alignment.bottomCenter, child: const _Spinner())),
          ),
        ],
      ),
    );
  }
}

/// Loader circulaire : anneau clair et arc blanc qui tourne.
class _Spinner extends StatefulWidget {
  const _Spinner();
  @override
  State<_Spinner> createState() => _SpinnerState();
}

class _SpinnerState extends State<_Spinner> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 850))..repeat();

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Container(
    width: 62,
    height: 62,
    padding: const EdgeInsets.all(8),
    decoration: const BoxDecoration(color: Color(0x9E0C0A28), shape: BoxShape.circle),
    child: RotationTransition(turns: _c, child: const CustomPaint(painter: _RingPainter())),
  );
}

class _RingPainter extends CustomPainter {
  const _RingPainter();
  @override
  void paint(Canvas canvas, Size size) {
    const w = 5.0;
    final r = Rect.fromLTWH(w / 2, w / 2, size.width - w, size.height - w);
    final track = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = w
      ..color = const Color(0x4DFFFFFF);
    final arc = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = w
      ..strokeCap = StrokeCap.round
      ..color = const Color(0xFFFFFFFF);
    canvas.drawArc(r, 0, math.pi * 2, false, track);
    canvas.drawArc(r, -math.pi / 2, math.pi * 0.6, false, arc);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
