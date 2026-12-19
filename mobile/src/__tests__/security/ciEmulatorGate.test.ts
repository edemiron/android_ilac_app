/* global __dirname */
/**
 * CI'daki Firestore emülatör adımı 0 testle YEŞİL geçemez.
 *
 * Kural davranış suite'i emülatör ortamı yoksa `describe.skip` olur ve jest
 * exit 0 döner; CI adımı bu yüzden hiçbir kuralı denemeden geçebilirdi. İki
 * bağımsız kapı: (1) REQUIRE_FIRESTORE_EMULATOR=1 ile suite atlanmak yerine
 * başarısız olur, (2) jest JSON çıktısında çalışan test sayısı doğrulanır.
 */

import fs from 'fs';
import path from 'path';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const { checkJestReport }: any = require(
  path.join(__dirname, '..', '..', '..', 'scripts', 'assertJestRan.js')
);

const ROOT = path.join(__dirname, '..', '..', '..', '..');
const ci = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
const suite = fs.readFileSync(path.join(__dirname, 'firestoreRules.behavioral.test.ts'), 'utf8');

describe('checkJestReport', () => {
  it('⚠️ hiç test çalışmadıysa (suite atlandı) hata verir', () => {
    expect(checkJestReport({ numPassedTests: 0, numPendingTests: 90 })).toMatch(/Hic test/);
    expect(checkJestReport({})).toMatch(/Hic test/);
  });

  it('basarisiz veya atlanan test varsa hata verir', () => {
    expect(checkJestReport({ numPassedTests: 5, numFailedTests: 1 })).toMatch(/Basarisiz/);
    expect(checkJestReport({ numPassedTests: 5, numPendingTests: 2 })).toMatch(/Atlanan/);
  });

  it('testler gecti ve atlanan yoksa null', () => {
    expect(
      checkJestReport({ numPassedTests: 42, numFailedTests: 0, numPendingTests: 0 })
    ).toBeNull();
  });
});

describe('CI emülatör adımı sözleşmesi', () => {
  const step = ci.slice(ci.indexOf('Run Firestore rules behavioral tests (emulator)'));
  const stepBody = step.slice(0, step.indexOf('- name: Run full test suite'));

  it('adım REQUIRE_FIRESTORE_EMULATOR=1 ile çalışıyor', () => {
    expect(stepBody).toMatch(/REQUIRE_FIRESTORE_EMULATOR:\s*'1'/);
  });

  it('adım jest JSON çıktısını assertJestRan ile doğruluyor', () => {
    expect(stepBody).toMatch(/--json --outputFile=\$RULES_JSON/);
    expect(stepBody).toMatch(/node scripts\/assertJestRan\.js "\$RULES_JSON"/);
  });

  it('suite, bayrak varken emülatör yoksa başarısız oluyor (atlanmıyor)', () => {
    expect(suite).toMatch(/REQUIRE_FIRESTORE_EMULATOR === '1'/);
    expect(suite).toMatch(/!EMULATOR_HOST && REQUIRE_EMULATOR/);
  });
});
