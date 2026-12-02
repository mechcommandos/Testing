import 'package:flutter_test/flutter_test.dart';
import 'package:layjou_ball/core/i18n.dart';

void main() {
  test('short() formate les grands nombres', () {
    Lang.fr = true;
    expect(short(950), '950');
    expect(short(12500), '12,5k');
    expect(short(1250000), '1,25M');
  });
}
