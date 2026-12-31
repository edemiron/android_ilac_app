/**
 * Arka plan görevinin bittiği native tarafa ulaşıyor mu? — sözleşme testi.
 *
 * React Native 0.81 yeni mimaride `HeadlessJsTaskSupport` modülünü kaydetmiyor. JS modülü
 * bulamayınca hata vermeden geçiyor; hizmet ve işlemci kilidi zaman aşımına kadar açık
 * kalıyordu. Yerine `HeadlessTaskFinishModule` konuyor. Çalıştığı emülatörde kanıtlandı;
 * burada bağlantının kopmaması denetlenir.
 */
/* global __dirname */

import fs from 'fs';
import path from 'path';

const ROOT = path.join(__dirname, '..', '..', '..');
const APP = path.join(ROOT, 'android', 'app', 'src', 'main', 'java', 'com', 'ilachatirlatici');
const RN = path.dirname(require.resolve('react-native/package.json'));

const read = (...parts: string[]): string =>
  fs
    .readFileSync(path.join(...parts), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');

describe('arka plan görevinin bitişi', () => {
  const spec = read(RN, 'src/private/specs_DEPRECATED/modules/NativeHeadlessJsTaskSupport.js');
  const nativeModule = read(APP, 'HeadlessTaskFinishModule.kt');

  it("yedek modül, React Native'in aradığı adla ve yöntemlerle kayıtlı", () => {
    const name = /TurboModuleRegistry\.get<Spec>\('(\w+)'\)/.exec(spec)?.[1];
    const methods = [...spec.matchAll(/\+(\w+): \(/g)].map(match => match[1]);

    expect(methods).toEqual(['notifyTaskFinished', 'notifyTaskRetry']);
    expect(nativeModule).toContain(`const val NAME = "${name}"`);
    methods.forEach(method =>
      expect(nativeModule).toMatch(new RegExp(`@ReactMethod\\s+fun ${method}\\(`))
    );
    expect(read(APP, 'AlarmPackage.kt')).toContain('HeadlessTaskFinishModule(reactContext)');
  });

  it("React Native modülü kendisi kaydetmeye başlarsa yedek silinmeli (0.86'da geliyor)", () => {
    const corePackage = read(
      RN,
      'ReactAndroid/src/main/java/com/facebook/react/runtime/CoreReactPackage.kt'
    );

    expect(corePackage).toContain('DeviceEventManagerModule');
    expect(corePackage).not.toContain('HeadlessJsTaskSupportModule');
  });
});
