import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import 'core/ads.dart';
import 'core/config.dart';
import 'core/iap.dart';
import 'core/retention.dart';
import 'core/sfx.dart';
import 'core/store.dart';
import 'ui/launch.dart';
import 'ui/shell.dart';
import 'ui/theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await SystemChrome.setPreferredOrientations([DeviceOrientation.portraitUp]);
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(statusBarColor: Colors.transparent, statusBarIconBrightness: Brightness.light, systemNavigationBarColor: Color(0xFF15103F)),
  );
  await Store.I.load();
  if (_devStage >= 0) {
    Store.I.stage = _devStage;
    Store.I.coins = 25000;
    Store.I.tutorialDone = true;
    Store.I.runs = 12;
  }
  FlowEngine.sessionStart();
  runApp(const LayJouBall());
  // services en arrière-plan : ne bloquent pas l'affichage
  Sfx.init();
  Ads.init();
  Purchases.I.init();
}

// Captures d'écran / tests uniquement (jamais utilisé en production).
const _devStage = int.fromEnvironment('DEV_STAGE', defaultValue: -1);

class LayJouBall extends StatelessWidget {
  const LayJouBall({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
    title: AppConfig.appName,
    debugShowCheckedModeBanner: false,
    theme: buildTheme(),
    // écran de lancement (3 s minimum) par-dessus le jeu, lui-même agrandi sur tablette
    builder: (context, child) => LaunchGate(minimum: _devStage >= 0 ? Duration.zero : const Duration(seconds: 3), child: TabletScale(child: child!)),
    home: const Shell(),
  );
}
