import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import '../data/catalog.dart';
import '../game/art.dart';

/// Layjou en pose « coucou », avec son skin et son accessoire, qui se dandine.
class HeroView extends StatefulWidget {
  final String skin;
  final String accessory;
  final double height;
  final bool stand;
  const HeroView({super.key, required this.skin, required this.accessory, this.height = 260, this.stand = false});
  @override
  State<HeroView> createState() => _HeroViewState();
}

class _HeroViewState extends State<HeroView> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(seconds: 3))..repeat();
  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final def = skins.firstWhere((s) => s.id == widget.skin, orElse: () => skins.first);
    final asset = widget.stand ? def.stand : def.wave;
    final ratio = widget.stand ? 237 / 420 : 573 / 760;
    final h = widget.height, w = h * ratio;
    final screen = widget.stand ? standScreen : waveScreen;
    return AnimatedBuilder(
      animation: _c,
      builder: (context, child) {
        final t = _c.value * math.pi * 2;
        return Transform.translate(
          offset: Offset(0, math.sin(t) * 5),
          child: Transform.rotate(angle: math.sin(t + 0.6) * 0.025, child: child),
        );
      },
      child: SizedBox(
        width: w,
        height: h,
        child: Stack(
          clipBehavior: Clip.none,
          children: [
            Positioned.fill(
              child: Image.asset(asset, fit: BoxFit.contain, filterQuality: FilterQuality.medium, gaplessPlayback: true),
            ),
            Positioned.fill(
              child: AnimatedBuilder(
                animation: _c,
                builder: (_, _) => CustomPaint(painter: _AccPainter(widget.accessory, screen, widget.stand ? 0 : waveTilt, _c.value * 3)),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _AccPainter extends CustomPainter {
  final String id;
  final Rect screen;
  final double tilt, t;
  _AccPainter(this.id, this.screen, this.tilt, this.t);
  @override
  void paint(Canvas canvas, Size size) {
    final sb = Rect.fromLTRB(screen.left * size.width, screen.top * size.height, screen.right * size.width, screen.bottom * size.height);
    drawAccessory(canvas, id, sb, tilt: tilt, t: t);
  }

  @override
  bool shouldRepaint(covariant _AccPainter old) => old.id != id || old.t != t;
}
