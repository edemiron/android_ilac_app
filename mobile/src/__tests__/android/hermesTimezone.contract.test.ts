/**
 * Saat dilimi değişince JS motoru yeni dilimi öğreniyor mu? — sözleşme testi.
 *
 * Hermes saat dilimini önbellekte tutar, React Native 0.81 önbelleği hiç sıfırlamaz. Uygulama
 * açıkken dilim değişince 13:00 dozu eski dilimin 13:00'üne (Tokyo'da 19:00) kuruluyordu.
 * Düzeldiği emülatörde kanıtlandı; burada bağlantının kopmaması denetlenir.
 */
/* global __dirname */

import fs from 'fs';
import path from 'path';

const APP = path.join(__dirname, '..', '..', '..', 'android', 'app');
const MAIN = path.join(APP, 'src', 'main');
const KOTLIN = path.join(MAIN, 'java', 'com', 'ilachatirlatici');

const read = (...parts: string[]): string =>
  fs
    .readFileSync(path.join(...parts), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');

describe('saat dilimi değişikliği', () => {
  it('önbellek, alarmları yeniden kuran görev başlamadan sıfırlanıyor', () => {
    const receiver = read(KOTLIN, 'BootReceiver.kt');
    const reset = receiver.search(
      /if \(action == Intent\.ACTION_TIMEZONE_CHANGED\) HermesTimezone\.reset\(context\)/
    );

    expect(reset).toBeGreaterThan(-1);
    expect(reset).toBeLessThan(receiver.indexOf('startForegroundService('));
  });

  it("sıfırlama, görevle aynı sırada ve yalnız JS kuyruğunda yapılıyor (Hermes'e başka iş parçacığından dokunulmaz)", () => {
    expect(read(KOTLIN, 'HermesTimezone.kt')).toMatch(
      /runOnJSQueueThread \{[\s\S]*resetCache\(/
    );
  });

  it('native işlevin adı Kotlin bildirimiyle eşleşiyor ve uygulamaya derleniyor', () => {
    expect(read(KOTLIN, 'HermesTimezone.kt')).toMatch(/external fun resetCache\(\w+: Long\)/);

    const cpp = read(MAIN, 'jni', 'timezone', 'HermesTimezone.cpp');
    expect(cpp).toContain('Java_com_ilachatirlatici_HermesTimezone_resetCache(');
    expect(cpp).toContain('->resetTimezoneCache()');

    expect(read(MAIN, 'jni', 'CMakeLists.txt')).toContain('timezone/HermesTimezone.cpp');
    expect(read(APP, 'build.gradle')).toMatch(/path ['"]src\/main\/jni\/CMakeLists\.txt['"]/);
  });

  it("jni kökünde .cpp yok (olursa React Native kendi OnLoad.cpp'sini derlemez, modüller kaybolur)", () => {
    const files = fs.readdirSync(path.join(MAIN, 'jni'));
    expect(files.filter(name => name.endsWith('.cpp'))).toEqual([]);
  });
});
