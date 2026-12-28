/**
 * TİTCK ilaç listesini indirir ve uygulamaya gömülü çevrimdışı veri tabanını günceller.
 *
 * Kaynak: https://www.titck.gov.tr/dinamikmodul/43 (E-Reçete İlaç ve Diğer Farmasötik Ürünler,
 * her hafta yenilenir)
 *
 * Kullanım (mobile/ içinden):
 *   node scripts/importTITCK.js --download            en son listeyi indir ve veri tabanını güncelle
 *   node scripts/importTITCK.js --download --dry-run  yalnız neyin değişeceğini göster
 *   node scripts/importTITCK.js [dosya.xlsx]          eldeki listeden yeniden üret
 *
 * Not: globalMedicines Firestore koleksiyonu bu betikle yazılmaz (istemci yazımı kurallarca kapalı).
 */

// Parametreler
const args = process.argv.slice(2);

// Kaldırılan yükleme kolu: sessizce yok sayma YOK, açıkça hata. Bu kontrol
// ağır bağımlılıkları (xlsx) yüklemeden ve indirmeden ÖNCE çalışır.
if (args.includes('--upload-firebase')) {
  console.error(
    '--upload-firebase kaldirildi: Firestore ilac katalogu istemciden yazilamaz (firestore.rules: allow write: if false). Katalog yuklemesi gerekiyorsa server/ altinda Admin SDK ile yapilmali.'
  );
  process.exit(1);
}

const fs = require('fs');
const os = require('os');
const path = require('path');
const { generateTITCKData } = require('./generateTITCKData');

const LIST_PAGE = 'https://www.titck.gov.tr/dinamikmodul/43';
const EXCEL_PATH = path.join(__dirname, 'data', 'titck_ilac_listesi.xlsx');
const JSON_PATH = path.join(__dirname, '..', 'src', 'assets', 'data', 'titck_medicines.json');

async function fetchOk(url) {
  const response = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!response.ok) throw new Error(`${url} indirilemedi (HTTP ${response.status})`);
  return response;
}

/** Sayfa en yeni listeyi en üstte verir. */
async function downloadLatest(targetPath) {
  const html = await (await fetchOk(LIST_PAGE)).text();
  const row = (html.match(/<tr[\s\S]*?<\/tr>/gi) || []).find(r =>
    /href=["'][^"']+\.xlsx["']/i.test(r)
  );
  if (!row) throw new Error(`${LIST_PAGE} sayfasında Excel bağlantısı bulunamadı`);

  const url = new URL(row.match(/href=["']([^"']+\.xlsx)["']/i)[1], LIST_PAGE);
  console.log(
    `En son liste: ${row
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()}\n${url}`
  );
  fs.writeFileSync(targetPath, Buffer.from(await (await fetchOk(url)).arrayBuffer()));
}

function printReport(report) {
  console.log(
    `Aktif: ${report.active}, pasif: ${report.passive}, toplam: ${report.active + report.passive}`
  );
  console.log(`Yeni eklenen: ${report.added.length}`);
  console.log(`Pasife geçen: ${report.becamePassive.length}`);
  console.log(`Yeniden aktif olan: ${report.becameActive.length}`);
  console.log(`Adı değişen: ${report.renamed.length}`);
  console.log(`Listeden çıkan (pasif olarak tutuldu): ${report.keptMissing.length}`);
}

async function main() {
  const dryRun = args.includes('--dry-run');
  let excelPath = args.find(a => !a.startsWith('--')) || EXCEL_PATH;
  let tempDir = null;

  try {
    if (args.includes('--download')) {
      tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'titck-'));
      excelPath = path.join(tempDir, 'liste.xlsx');
      await downloadLatest(excelPath);
    }

    printReport(generateTITCKData(excelPath, JSON_PATH, { dryRun }));

    // Kaynak Excel ancak denetimden geçtikten sonra değişir
    if (!dryRun && excelPath !== EXCEL_PATH) fs.copyFileSync(excelPath, EXCEL_PATH);
    console.log(dryRun ? 'Deneme: hiçbir dosya yazılmadı.' : `Güncellendi: ${JSON_PATH}`);
  } finally {
    if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

main().catch(err => {
  console.error('HATA:', err.message);
  process.exit(1);
});
