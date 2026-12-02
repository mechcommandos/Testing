import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/foundation.dart';

import 'store.dart';

/// Effets sonores (fichiers WAV synthétisés par tool/build_sfx.py).
/// Faible latence, mélangés à la musique du téléphone, et limités en cadence.
class Sfx {
  static const _names = ['shoot', 'bounce', 'hit', 'crit', 'kill', 'boom', 'coin', 'levelup', 'hurt', 'win', 'lose', 'click', 'zap', 'freeze'];
  static const _voices = {'hit': 4, 'kill': 3, 'shoot': 2, 'crit': 2, 'coin': 2, 'boom': 2};
  static final Map<String, List<AudioPlayer>> _players = {};
  static final Map<String, int> _next = {};
  static final Map<String, int> _last = {};
  static bool _ready = false;

  static Future<void> init() async {
    try {
      await AudioPlayer.global.setAudioContext(AudioContextConfig(focus: AudioContextConfigFocus.mixWithOthers, respectSilence: true).build());
      for (final n in _names) {
        final list = <AudioPlayer>[];
        for (var i = 0; i < (_voices[n] ?? 1); i++) {
          final p = AudioPlayer();
          await p.setPlayerMode(PlayerMode.lowLatency);
          await p.setReleaseMode(ReleaseMode.stop);
          await p.setSource(AssetSource('sfx/$n.wav'));
          list.add(p);
        }
        _players[n] = list;
        _next[n] = 0;
      }
      _ready = true;
    } catch (e) {
      debugPrint('Audio indisponible : $e');
    }
  }

  /// Joue un son. [minGapMs] évite la saturation quand 20 balles touchent en même temps.
  static void play(String name, {double volume = 1, int minGapMs = 45}) {
    if (!_ready || !Store.I.sound) return;
    final now = DateTime.now().millisecondsSinceEpoch;
    if (now - (_last[name] ?? 0) < minGapMs) return;
    _last[name] = now;
    final list = _players[name];
    if (list == null || list.isEmpty) return;
    final i = _next[name]!;
    _next[name] = (i + 1) % list.length;
    final p = list[i];
    p.setVolume(volume);
    p.stop().then((_) => p.resume()).catchError((_) {});
  }
}
