/**
 * Jest `--json` ciktisinda testlerin GERCEKTEN calistigini dogrular.
 *
 * Neden var: Firestore kural davranis suite'i `FIRESTORE_EMULATOR_HOST` yoksa
 * `describe.skip` ile atlanir ve jest bu durumda exit 0 doner. CI'daki emulator
 * adimi bu yuzden 0 calisan testle YESIL gecebilirdi. Bu kontrol, jest cikisindan
 * bagimsiz olarak su kosullari arar: en az 1 test GECTI, hicbiri BASARISIZ ya da
 * ATLANMIS/BEKLEYEN degil.
 *
 * Kullanim: node scripts/assertJestRan.js <jest-json-dosyasi>
 */

/* eslint-env node */
const fs = require('fs');

/**
 * @param {{ numPassedTests?: number, numFailedTests?: number, numPendingTests?: number, numTodoTests?: number }} report
 * @returns {string | null} Hata metni; sorun yoksa null.
 */
function checkJestReport(report) {
  const passed = report.numPassedTests || 0;
  const failed = report.numFailedTests || 0;
  const skipped = (report.numPendingTests || 0) + (report.numTodoTests || 0);
  const summary = `gecen=${passed} basarisiz=${failed} atlanan=${skipped}`;
  if (passed === 0) return `Hic test calismadi (${summary}).`;
  if (failed > 0) return `Basarisiz test var (${summary}).`;
  if (skipped > 0) return `Atlanan test var; suite sessizce atlanmis olabilir (${summary}).`;
  return null;
}

module.exports = { checkJestReport };

if (require.main === module) {
  const file = process.argv[2];
  if (!file || !fs.existsSync(file)) {
    console.error(`[assertJestRan] jest JSON ciktisi bulunamadi: ${file}`);
    process.exit(1);
  }
  const problem = checkJestReport(JSON.parse(fs.readFileSync(file, 'utf8')));
  if (problem) {
    console.error(`[assertJestRan] ${problem}`);
    process.exit(1);
  }
  console.log('[assertJestRan] testler gercekten calisti.');
}
