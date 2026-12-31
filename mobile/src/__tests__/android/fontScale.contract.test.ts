/**
 * Yazı boyutu uygulama açıkken değişince metinler kırpılmasın (Kotlin sözleşmesi).
 *
 * React Native 0.81'de iki ayrı eksik var:
 *   1. Metin ölçü önbelleği yazı ölçeğini bilmiyor → `FontScaleFeatureFlags` (MainApplication).
 *   2. Çizim ölçeği süreç başında bir kez alınıyor ve bayatlıyor → `refreshReactDisplayMetrics`
 *      (MainActivity), ekran kurulmadan önce.
 *
 * Kotlin jest ile çalışmaz; bu test yalnız çağrıların silinmesini ya da sırasının bozulmasını
 * yakalar. Davranış emülatörde `settings put system font_scale 2.0` ile denenir (1.0 → 2.0 → 1.0).
 */

/* global __dirname */
import fs from 'fs';
import path from 'path';

const readKotlin = (name: string): string =>
  fs
    .readFileSync(
      path.join(__dirname, '../../../android/app/src/main/java/com/ilachatirlatici', name),
      'utf8'
    )
    .replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');

const bodyOf = (source: string, signature: string): string => {
  const start = source.indexOf(signature);
  expect(start).toBeGreaterThan(-1);
  return source.slice(start, source.indexOf('\n  }', start));
};

describe('yazı ölçeği sözleşmesi', () => {
  it('bayraklar React Native yüklendikten hemen sonra değişir', () => {
    const app = readKotlin('MainApplication.kt');

    expect(bodyOf(app, 'override fun onCreate()')).toMatch(
      /loadReactNative\(this\)\s+applyFontScaleFeatureFlags\(\)/
    );
    expect(bodyOf(app, 'private fun applyFontScaleFeatureFlags()')).toContain(
      'dangerouslyForceOverride(FontScaleFeatureFlags)'
    );
  });

  it('ekran kurulmadan önce çizim ölçeği tazelenir', () => {
    const activity = readKotlin('MainActivity.kt');

    expect(bodyOf(activity, 'override fun onCreate(')).toMatch(
      /refreshReactDisplayMetrics\(\)\s+super\.onCreate\(null\)/
    );
    const refresh = bodyOf(activity, 'private fun refreshReactDisplayMetrics()');
    expect(refresh).toContain('DisplayMetricsHolder.initDisplayMetrics(applicationContext)');
    expect(refresh).toContain('DisplayMetricsHolder.setWindowDisplayMetrics(snapshot)');
  });
});
