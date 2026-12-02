import 'dart:ui' show PlatformDispatcher;

/// Bilingue FR / EN, détection automatique de la langue du téléphone.
class Lang {
  static bool fr = PlatformDispatcher.instance.locale.languageCode == 'fr';
}

/// Texte traduit en ligne : `t('Jouer', 'Play')`.
String t(String fr, String en) => Lang.fr ? fr : en;

/// Texte de catalogue (nom d'objet, de monde…).
class Txt {
  final String fr;
  final String en;
  const Txt(this.fr, this.en);
  String get s => Lang.fr ? fr : en;
  @override
  String toString() => s;
}

/// Remplace `{clé}` par les valeurs.
String fmt(String s, Map<String, Object> vars) {
  var out = s;
  vars.forEach((k, v) => out = out.replaceAll('{$k}', '$v'));
  return out;
}

/// 12500 -> « 12,5k », 1250000 -> « 1,25M ».
String short(num n) {
  final sep = Lang.fr ? ',' : '.';
  String f(double v, int d) {
    var s = v.toStringAsFixed(d);
    if (s.contains('.')) s = s.replaceAll(RegExp(r'0+$'), '').replaceAll(RegExp(r'\.$'), '');
    return s.replaceAll('.', sep);
  }

  if (n >= 1000000) return '${f(n / 1000000, 2)}M';
  if (n >= 10000) return '${f(n / 1000, 1)}k';
  return n.round().toString();
}
