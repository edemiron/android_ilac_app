/**
 * Husky Kurulum Dogrulama Script'i
 *
 * Neden var: husky'nin CLI'i BASARISIZ OLDUGUNDA DA exit 0 doner. `bin.js`
 * kurulum fonksiyonunun dondurdugu mesaji yalnizca stdout'a basar; sadece
 * kullanildan kaldirilmis `add`/`set`/`uninstall` komutlari exit 1 verir.
 * husky 9.1.7'nin `index.js` kaynaginda sessizce exit 0 donen uc yol var:
 *
 *   HUSKY=0               -> 'HUSKY=0 skip install'
 *   dizin '..' iceriyorsa  -> '.. not allowed'
 *   CWD'de .git yoksa      -> ".git can't be found"   <- git config'den ONCE return
 *
 * Ucuncusu bu depo icin tehlikeli olan: hook dizini depo kokunde degil
 * `mobile/.husky` altinda, bu yuzden `prepare` scripti `cd ..` ile once
 * depo kokune gecmek ZORUNDA. `cd ..` atilirsa husky `mobile/` icinde `.git`
 * bulamaz, `.git can't be found` basar, exit 0 doner ve `npm install`
 * BASARILI gorunur — oysa `core.hooksPath` hic ayarlanmamis, yani lint-staged
 * kapisi tum commit'ler icin sessizce devre disi kalmistir.
 *
 * Bu script o sessiz basarisizligi sesli hale getirir. `prepare` zincirinin
 * son halkasi olarak calisir ve husky'nin gercekten kurdugunu kanitlar.
 *
 * v10 ileriye donuk uyumluluk: husky'nin kendi deprecation metninin soyledigi
 * tek somut v10 degisikligi `_/husky.sh` dosyasinin SILINMESI. Kullanici
 * hook'u o dosyayi source ederse v10'a gecildigi an `sh -e` altinda var
 * olmayan dosya source edilmeye calisilir, hook patlar ve TUM commit'ler
 * bloklanir. Asagidaki 4. kontrol bunu yoruma degil KODA bakarak engeller.
 *
 * Kullanim:
 *   node mobile/scripts/verify-husky.js      (depo kokunden)
 *   npm run prepare                          (mobile/ icinden, zincirli)
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

// __dirname'e gore cozulur; CWD'den BAGIMSIZ calisir. Bu bilerek boyle:
// `cd ..` atildiginda bile dogru mutlak yolu kontrol etmesi gerekiyor.
const mobileDir = path.join(__dirname, '..');
const repoRoot = path.join(mobileDir, '..');

// git config'e yazilan deger depo kokune goreli ve daima '/' ayiraciyla.
const EXPECTED_HOOKS_PATH = 'mobile/.husky/_';

const dotGitDir = path.join(repoRoot, '.git');
const userHookPath = path.join(mobileDir, '.husky', 'pre-commit');
const wrapperPath = path.join(mobileDir, '.husky', '_', 'pre-commit');
const dispatcherPath = path.join(mobileDir, '.husky', '_', 'h');

/**
 * husky'nin kasten toleransli kaldigi durumlari ayirt eder.
 *
 * Bu esikler husky'nin kendi esikleriyle birebir ayni: hook'larin calismasi
 * fiziksel olarak imkansizsa (git deposu yok) bagirmak yanlis olur; aksi
 * halde hook'lar calisabilecekken kurulmadiysa bu gercek bir hatadir.
 */
function shouldSkip() {
  if (process.env.HUSKY === '0') {
    return 'HUSKY=0 -> kurulum bilerek atlanmis, dogrulama da atlaniyor.';
  }
  if (!fs.existsSync(dotGitDir)) {
    return '.git bulunamadi (git deposu degil) -> hook zaten calisamaz, atlaniyor.';
  }
  return null;
}

/**
 * core.hooksPath degerini okur. Ayarli degilse bos string doner.
 */
function readHooksPath() {
  try {
    return execFileSync('git', ['config', 'core.hooksPath'], {
      cwd: repoRoot,
      encoding: 'utf-8',
    }).trim();
  } catch (error) {
    // git binary yoksa hook kurulumu zaten anlamsiz; husky de bu durumda
    // 'git command not found' deyip exit 0 doner. Ayni toleransi koru.
    if (error && error.code === 'ENOENT') {
      return '__GIT_BINARY_YOK__';
    }
    // Ayarli degilse git exit 1 verir -> bu normal bir "yok" durumudur.
    return '';
  }
}

/**
 * Kullanici hook'unun `_/husky.sh`'i source edip etmedigine bakar.
 *
 * YALNIZCA gercek kod satirlarini inceler, yorumlari DEGIL: hook dosyasinin
 * aciklama bloklari `_/husky.sh` adini defalarca aniyor. Yorumlari ayiklamadan
 * yapilacak bir tarama kesin yanlis pozitif uretir (bu depoda ayni tuzak
 * sozlesme testlerinde iki kez yasandi).
 */
function findHuskyShSourceLines() {
  if (!fs.existsSync(userHookPath)) {
    return [];
  }
  const violations = [];
  const lines = fs.readFileSync(userHookPath, 'utf-8').split(/\r?\n/);
  lines.forEach((raw, index) => {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) {
      return;
    }
    // POSIX source bicimleri: `. <yol>` ve `source <yol>`
    if (/^(\.|source)\s+.*husky\.sh/.test(line)) {
      violations.push(`${index + 1}: ${line}`);
    }
  });
  return violations;
}

function main() {
  const skipReason = shouldSkip();
  if (skipReason) {
    console.log(`⏭️  husky dogrulamasi atlandi: ${skipReason}`);
    process.exit(0);
  }

  const problems = [];

  const hooksPath = readHooksPath();
  if (hooksPath === '__GIT_BINARY_YOK__') {
    console.log('⏭️  husky dogrulamasi atlandi: git komutu PATH icinde bulunamadi.');
    process.exit(0);
  }
  if (hooksPath !== EXPECTED_HOOKS_PATH) {
    problems.push(
      `core.hooksPath beklenen degere esit degil.\n` +
        `     beklenen : ${EXPECTED_HOOKS_PATH}\n` +
        `     bulunan  : ${hooksPath === '' ? '(hic ayarli degil)' : hooksPath}`
    );
  }

  if (!fs.existsSync(wrapperPath)) {
    problems.push(`Sarmalayici uretilmemis: ${path.relative(repoRoot, wrapperPath)}`);
  }
  if (!fs.existsSync(dispatcherPath)) {
    problems.push(`Dagitici uretilmemis: ${path.relative(repoRoot, dispatcherPath)}`);
  }
  if (!fs.existsSync(userHookPath)) {
    problems.push(`Kullanici hook'u yok: ${path.relative(repoRoot, userHookPath)}`);
  }

  const huskyShLines = findHuskyShSourceLines();
  if (huskyShLines.length > 0) {
    problems.push(
      `mobile/.husky/pre-commit '_/husky.sh' dosyasini source ediyor (satir ` +
        `${huskyShLines.map(l => l.split(':')[0]).join(', ')}).\n` +
        `     Bu dosya husky 10'da SILINIYOR; source satiri v10'a gecildigi an\n` +
        `     hook'u patlatir ve TUM commit'leri bloklar. O satiri kaldirin —\n` +
        `     '_/h' bu hook'u zaten 'sh -e' ile calistiriyor, shebang/source gereksiz.`
    );
  }

  if (problems.length > 0) {
    console.error('❌ husky kurulumu DOGRULANAMADI:\n');
    problems.forEach((problem, index) => {
      console.error(`   ${index + 1}. ${problem}\n`);
    });
    console.error(
      '   Olasi neden: mobile/package.json icindeki "prepare" scriptinden\n' +
        '   `cd ..` kaldirilmis olabilir. husky depo kokunden calismak zorunda\n' +
        '   (`.git` orada) ve basarisiz oldugunda exit 0 dondugu icin bu hata\n' +
        '   aksi takdirde SESSIZ kalirdi.\n' +
        '\n' +
        '   Duzeltmek icin: mobile/ icinde `npm run prepare` calistirin.\n'
    );
    process.exit(1);
  }

  console.log(`✅ husky kurulumu dogrulandi: core.hooksPath=${hooksPath}`);
  process.exit(0);
}

main();
