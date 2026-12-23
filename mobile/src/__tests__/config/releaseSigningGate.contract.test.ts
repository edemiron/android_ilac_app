/* global __dirname */
/**
 * Release imza kapisi sozlesmesi (fix2/yayin-takip).
 *
 * Gradle'i calistirmadan, kapinin kaynak sozlesmesini kilitler. Gercek
 * davranis `./gradlew -m assembleRelease` senaryolariyla ve ci.yml'deki
 * "Verify release signing gate" adimiyla her CI kosusunda dogrulanir.
 *
 * Yakaladigi hatalar:
 *  - Kapi yalniz release-keystore.properties/RELEASE_*'a bakiyordu; Android
 *    Studio sihirbazinin `android.injected.signing.*` ozelligi ve EAS Build'in
 *    release buildType'ina bagladigi signingConfig "imzasiz" sayiliyordu.
 *  - CI'daki debug imzali AAB "Upload Release AAB (Google Play)" adiyla
 *    yukleniyordu (yaniltici).
 */

import fs from 'fs';
import path from 'path';

const MOBILE_ROOT = path.join(__dirname, '..', '..', '..');
const read = (...segments: string[]) =>
  fs.readFileSync(path.join(MOBILE_ROOT, ...segments), 'utf8').replace(/\r\n/g, '\n');

describe('release imza kapisi (build.gradle)', () => {
  const gradle = read('android', 'app', 'build.gradle');
  const gate = gradle.slice(gradle.indexOf('gradle.taskGraph.whenReady'));

  it('kapi whenReady icinde kurulu', () => {
    expect(gradle).toContain('gradle.taskGraph.whenReady');
  });

  it('android.injected.signing.store.file tanimliysa imza mevcut sayilir', () => {
    expect(gate).toContain("findProperty('android.injected.signing.store.file')");
  });

  it("release buildType'inin etkin signingConfig'ine bakar; adi 'debug' imza sayilmaz", () => {
    expect(gate).toMatch(/android\.buildTypes\.findByName\('release'\)\?\.signingConfig/);
    expect(gate).toMatch(/effectiveSigningConfig\.name != 'debug'/);
  });

  it('allowDebugSigning bayragi korunuyor ve imza yokken hata firlatiliyor', () => {
    expect(gate).toContain('if (allowDebugSigning)');
    expect(gate).toContain('throw new GradleException');
  });
});

describe('CI imza kapisi adimi (ci.yml)', () => {
  const ci = fs
    .readFileSync(path.join(MOBILE_ROOT, '..', '.github', 'workflows', 'ci.yml'), 'utf8')
    .replace(/\r\n/g, '\n');

  it('bayraksiz -m assembleRelease basarisiz, bayrakli basarili olmali', () => {
    expect(ci).toContain('Verify release signing gate (dry-run)');
    expect(ci).toContain('./gradlew -m assembleRelease --no-daemon >');
    expect(ci).toContain('./gradlew -m assembleRelease --no-daemon -PallowDebugSigning=true');
    expect(ci).toContain('Release imza bilgisi eksik');
  });

  it('debug imzali artifact adlari yaniltici degil', () => {
    expect(ci).not.toContain('Upload Release AAB (Google Play)');
    expect(ci).not.toContain('name: app-release-aab');
    expect(ci).toContain('name: verification-aab-debug-signed');
    expect(ci).toContain('name: verification-apk-debug-signed');
  });
});
