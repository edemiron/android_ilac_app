/**
 * TİTCK Excel listesini uygulamaya gömülü çevrimdışı ilaç veri tabanına dönüştürür.
 * Aktif ve pasif ürünlerin ikisini de yazar: evdeki eski kutular da tanınmalı.
 *
 * Çıktı: mobile/src/assets/data/titck_medicines.json
 * Komut satırından kullanım: scripts/importTITCK.js
 */

const XLSX = require('xlsx');
const fs = require('fs');

const ACTIVE_SHEET = 'AKTİF ÜRÜNLER LİSTESİ';
const PASSIVE_SHEET = 'PASİF ÜRÜNLER LİSTESİ';

// Yeni listede bir durumun ürün sayısı eskisinin bu oranının altına inerse liste eksik sayılır.
const MIN_COUNT_RATIO = 0.9;

/** Büyük harf, aksansız: "Şurup (İnfüzyon)" → "SURUP (INFUZYON)" */
function normalizeTurkish(str) {
  return (str || '')
    .replace(/[ıİ]/g, 'I')
    .toUpperCase()
    .replace(/İ/g, 'I')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// ============ FORM ============

/** Damar, kas ya da cilt altı yolu adda açıkça yazıyor */
const INJECTED =
  /NJEK(?!TOR)|\bENJ\b|INFUZ|PERFUZ|\bINF\b|\bI\.?[VM]\b|\bS\.?C\b|SUBKUTAN|INTRA(VEN|MUSK|VIT|KAM|OK|ART|TEK|DERM)/;
/** Tek başına yol bildirmeyen kap: nebül çözeltisi flakonda, ağızdan alınan şurup enjektörle satılır */
const INJECTION_CONTAINER =
  /ENJEKTOR|AMPUL|\bAMP\b|FLAKON|\bFLK\b|\bVIAL|SIRINGA|KARTUS|KARPUL|PENFILL|\bKALEM/;
const LIQUID =
  /SURU[PB]|SUSPANS|COZELTI|SOLUSYON|\bSOL\b|\bSUSP?\b|\bCOZ\b|EMULSIYON|ELIKSIR|LIKI[TD]/;

/**
 * Sıra önemli: özgül form önce gelir ("INHALASYON ICIN TOZ ICEREN KAPSUL" inhalerdir).
 * `atc`, adında yalnız "COZELTI" yazan ürünün nereye uygulandığını ayırt eder.
 */
const FORM_RULES = [
  // İğne ucu, ölçüm çubuğu, cihaz ve hastanede soluk borusuna verilen sürfaktan
  { form: 'other', test: (n, atc) => /^(V07AY|R07AA)/.test(atc) },
  {
    form: 'inhaler',
    test: n => /INHAL|\bINH\b|NEBUL|DISKUS|DISCUS|TURBUHALER/.test(n) && !INJECTED.test(n),
  },
  // Dornaz alfa (R05CB13) ampulde satılır ama yalnız nebülizatörle alınır
  {
    form: 'inhaler',
    test: (n, atc) => atc === 'R05CB13' || (atc.startsWith('R03') && /AEROSOL|SPREY/.test(n)),
  },
  { form: 'drops', test: n => /\bDAMLA(SI|LARI)?\b|\bKOLIR/.test(n) },
  { form: 'spray', test: n => /SPREY|SPRAY|AEROSOL/.test(n) },
  { form: 'suppository', test: n => /SUPP?OZIT|\bSUPP?\b|FITIL|\bOVUL/.test(n) },
  { form: 'patch', test: n => /FLASTER|\bPATCH\b|\bBANDI\b/.test(n) },
  { form: 'tablet', test: n => /TABL?ET|\bTAB\b|\bF?TB\b|DRAJE|\bPASTIL|\bKASE\b/.test(n) },
  { form: 'capsule', test: n => /KAPSUL|\bKAPS?\b|PELLET/.test(n) },
  { form: 'cream', test: n => /\bKREM|MERHEM|\bPOMA[DT]|\bJELI?\b|EMULSIYOJEL|LOSYON/.test(n) },
  { form: 'powder', test: n => /\bSASE|\bPOSET/.test(n) },
  { form: 'injection', test: n => INJECTED.test(n) || /\bDEPO-/.test(n) },
  { form: 'drops', test: (n, atc) => /^S0[123]/.test(atc) && LIQUID.test(n) },
  {
    form: 'syrup',
    test: (n, atc) => /\bORAL\b/.test(n) && (LIQUID.test(n) || atc.startsWith('J07')),
  },
  { form: 'injection', test: n => INJECTION_CONTAINER.test(n) },
  // Ağızdan da damardan da verilmeyen sıvılar: lavman, diyaliz, yıkama, gargara, cilt testi, fibrin, uçucu anestezik
  {
    form: 'other',
    test: (n, atc) =>
      /REKTAL|LAVMAN|ENEMA|DIYALIZ|IRR?IGAS|GARGARA/.test(n) ||
      /^(B05[CDZ]|B02BC|N01AB|V04|V07)/.test(atc),
  },
  // Serum, kontrast madde, insülin ve aşı adında çoğu zaman uygulama yolu yazmaz
  { form: 'injection', test: (n, atc) => /^(B05|V08[AC]|A10A|J07)/.test(atc) },
  {
    form: 'cream',
    test: (n, atc) => (/^(D|P03A)/.test(atc) || /TOPIKAL|HARICEN/.test(n)) && LIQUID.test(n),
  },
  { form: 'syrup', test: n => LIQUID.test(n) },
  { form: 'powder', test: n => /\bTOZU?\b|GRANUL/.test(n) },
  { form: 'drops', test: (n, atc) => atc.startsWith('S01') },
];

function detectForm(name, atcCode) {
  const normalizedName = normalizeTurkish(name);
  const atc = atcCode || '';
  const rule = FORM_RULES.find(r => r.test(normalizedName, atc));
  return rule ? rule.form : 'other';
}

// ============ DOZ ============

const NUM = String.raw`\d+(?:[.,]\d+)*`;
// MG ve MCG'nin ardına boşluk konmadan sonraki kelime yazılabiliyor ("200 MGYUMUSAK")
const UNIT = String.raw`(?:MGI(?![A-Z])|MC?G|(?:(?:ANTI-XA )?(?:IU|I\.U\.?)|[MK]IU|TSU|SBU|[MT]U|IR|HEPD|MIKROGRAM|GR(?:AM)?|G|ML|CC|MIKROMOL|MMOL|MEQ|[KMG]BQ|U(?:NITE)?)(?![A-Z]))`;
const PER = String.raw`(?:${NUM} ?)?(?:ML|MCL|CC|LT?|GR?|DOZ|SAAT|SA|GUN)(?![A-Z])`;
// "10/160/25 MG", "500 MG/5 ML", "50 MCG/SAAT"
const AMOUNT = String.raw`(?:${NUM} ?/ ?)*${NUM} ?${UNIT}(?: ?/ ?(?:(?:${NUM} ?/ ?)*${NUM} ?${UNIT}|${PER}))*`;
// "%0,5", "%0,15/0,12"; "40 %5" yazımındaki 40 yüzde değildir. Ayracı düşmüş "%05" bir üründe
// %0,5, bir başkasında %0,05 demektir: tahmin edilmez.
const PERCENT = String.raw`% ?(?!0\d)${NUM}(?: ?/ ?${NUM}(?![\d.,]| ?${UNIT}))*|${NUM} ?%(?! ?\d|[A-Z])`;
const DOSAGE = new RegExp(
  String.raw`(?<!\d[.,]?)(?:${PERCENT}|${AMOUNT})(?:(?: ?[+/-] ?| VE )(?:${PERCENT}|${AMOUNT}))*`,
  'g'
);

/** Listedeki yazım farkları ve hataları; düzeltilmezse doz eksik ya da yanlış okunur */
const DOSAGE_SPELLINGS = [
  [/\u039CC?(?=[GL]\b)/g, 'MC'], // büyük harfe çevrilmiş "µg", "µcg", "µL"
  [/(\d) 1U\b/g, '$1 IU'],
  [/\/\//g, '/'],
  [/(\d)[/-](?=IU\b)/g, '$1 '], // "100/IU/ML", "10000-IU"
  [/%(?= ?[\d.,]+ ?MG ?\/ ?ML)/g, ''], // "%0,1 MG/ML" derişimdir, yüzde değil
  [/(?<= )(\d+)-(?=\d+ ?MG\b)/g, '$1/'], // "1200-400 MG"
  [/(MG) \d+ ?\+ ?(?=[\d.,]+ ?MG\b)/g, '$1 + '], // "0,5 MG 11 + 1 MG 42 TABLET"
  [/(\/ML) (?=[\d.,]+ ?MG\/ML)/g, '$1 + '],
];

function normalizeDosageText(name) {
  return DOSAGE_SPELLINGS.reduce(
    (text, [pattern, replacement]) => text.replace(pattern, replacement),
    normalizeTurkish(name)
  );
}

function formatDosage(raw) {
  return raw
    .replace(/(?<=[A-Z]) ?- ?(?=[\d%])| ?\/ ?/g, '/')
    .replace(/ ?\+ ?/g, ' + ')
    .replace(/% /g, '%')
    .replace(/(\d)(?=[A-Z])/g, '$1 ')
    .replace(/I\.U\.?/g, 'IU')
    .replace(/MIKROGRAM/g, 'MCG')
    .replace(/\bMCL\b/g, 'µL')
    .replace(/\bGR(AM)?\b/g, 'G')
    .replace(/\bUNITE\b/g, 'ÜNİTE')
    .replace(/\bGUN\b/g, 'GÜN');
}

/**
 * Addaki doz ifadesini kutuda yazdığı bütünlükte okur: birleşik ilacın bütün etkenleri,
 * derişimin paydası ve yüzde korunur. "30 G" gibi ambalaj miktarı ancak başka doz yoksa döner.
 */
function extractDosage(name, atcCode) {
  // İğne ucundaki "31G" kalınlıktır, gram değil
  if ((atcCode || '').startsWith('V07AY')) return '';

  const found = normalizeDosageText(name).match(DOSAGE) || [];
  const isTopical = detectForm(name, atcCode) === 'cream';
  const isPackageSize = dosage =>
    /^[\d., /]+(ML|CC)$/.test(dosage) || (isTopical && /^[\d., /]+G(R|RAM)?$/.test(dosage));
  const dosage = found.find(d => !isPackageSize(d));
  if (dosage) return formatDosage(dosage);
  return found.length > 0 ? formatDosage(found[0].replace(/^.*\//, '').trim()) : '';
}

// ============ EXCEL ============

function cleanBarcode(raw) {
  if (!raw) return null;
  let str = raw.toString().trim();
  if (/e\+/i.test(str)) {
    str = Number(str).toFixed(0);
  }
  return str.replace(/\D/g, '') || null;
}

const COLUMNS = {
  name: 'ILAC ADI',
  barcode: 'BARKOD',
  atcCode: 'ATC KODU',
  genericName: 'ATC ADI',
  manufacturer: 'FIRMA ADI',
  prescriptionType: 'RECETE TURU',
};

/** Hücredeki satır sonu ve çift boşluk aramada adı bölüyor; boş hücre bazen "NULL" yazıyor. */
function cleanText(value) {
  const text = String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim();
  return /^null$/i.test(text) ? '' : text;
}

function buildRecord(
  { barcode, name, genericName, atcCode, manufacturer, prescriptionType },
  status
) {
  return {
    barcode,
    name,
    genericName: genericName || undefined,
    atcCode: atcCode || undefined,
    dosage: extractDosage(name, atcCode) || undefined,
    form: detectForm(name, atcCode),
    manufacturer: manufacturer || 'Bilinmiyor',
    prescriptionType: prescriptionType || undefined,
    status,
  };
}

function parseSheet(workbook, sheetName, status) {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) throw new Error(`Excel içinde "${sheetName}" sayfası yok; liste biçimi değişmiş.`);

  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
  const headerIndex = rows.findIndex(row =>
    row.some(c => normalizeTurkish(String(c)) === COLUMNS.name)
  );
  const headers = Array.from(rows[headerIndex] || [], c => normalizeTurkish(String(c ?? '')));
  const columnIndex = {};
  for (const [field, header] of Object.entries(COLUMNS)) {
    columnIndex[field] = headers.indexOf(header);
    if (columnIndex[field] === -1) {
      const label = { name: 'İlaç Adı', barcode: 'Barkod' }[field] || header;
      throw new Error(`"${sheetName}" sayfasında "${label}" sütunu yok; liste biçimi değişmiş.`);
    }
  }

  const records = [];
  for (const row of rows.slice(headerIndex + 1)) {
    const fields = {};
    for (const [field, index] of Object.entries(columnIndex)) {
      fields[field] = cleanText(row[index]);
    }
    // Bir hücrede aynı kod iki kez yazılabiliyor
    fields.atcCode = fields.atcCode.split(' ')[0];
    fields.barcode = cleanBarcode(row[columnIndex.barcode]);
    if (fields.name && fields.barcode) records.push(buildRecord(fields, status));
  }
  return records;
}

// ============ ÜRETİM ============

const countByStatus = (medicines, status) =>
  Object.values(medicines).filter(m => (m.status === 'Pasif' ? 'Pasif' : 'Aktif') === status)
    .length;

function assertNotTruncated(previous, next) {
  for (const status of ['Aktif', 'Pasif']) {
    const before = countByStatus(previous, status);
    const after = countByStatus(next, status);
    if (after < before * MIN_COUNT_RATIO) {
      throw new Error(
        `${status} ürün sayısı beklenmedik biçimde düştü (${before} → ${after}); veri tabanı yazılmadı.`
      );
    }
  }
}

function buildReport(previous, next, keptMissing) {
  const isPassive = m => m.status === 'Pasif';
  const shared = Object.keys(next).filter(b => previous[b] && !keptMissing.includes(b));
  return {
    active: countByStatus(next, 'Aktif'),
    passive: countByStatus(next, 'Pasif'),
    added: Object.keys(next).filter(b => !previous[b]),
    becamePassive: shared.filter(b => !isPassive(previous[b]) && isPassive(next[b])),
    becameActive: shared.filter(b => isPassive(previous[b]) && !isPassive(next[b])),
    renamed: shared.filter(b => cleanText(previous[b].name) !== next[b].name),
    keptMissing,
  };
}

/**
 * Excel'i okur, denetler ve JSON'u yazar. Liste eksik ya da biçimi değişmişse hata verir;
 * bu durumda mevcut JSON'a dokunulmaz.
 */
function generateTITCKData(excelFilePath, outputFilePath, { dryRun = false } = {}) {
  const workbook = XLSX.readFile(excelFilePath);
  const previous = fs.existsSync(outputFilePath)
    ? JSON.parse(fs.readFileSync(outputFilePath, 'utf8'))
    : {};

  // Aktif sonra gelir: iki sayfada da olan ürün aktiftir
  const medicines = {};
  for (const record of [
    ...parseSheet(workbook, PASSIVE_SHEET, 'Pasif'),
    ...parseSheet(workbook, ACTIVE_SHEET, 'Aktif'),
  ]) {
    medicines[record.barcode] = record;
  }
  assertNotTruncated(previous, medicines);

  // Listeden tümüyle çıkan ürünün kutusu hâlâ evde olabilir
  const keptMissing = Object.keys(previous).filter(barcode => !medicines[barcode]);
  for (const barcode of keptMissing) {
    medicines[barcode] = buildRecord(previous[barcode], 'Pasif');
  }

  if (!dryRun) {
    fs.writeFileSync(outputFilePath, JSON.stringify(medicines, null, 2) + '\n');
  }
  return buildReport(previous, medicines, keptMissing);
}

module.exports = { generateTITCKData, detectForm, extractDosage, cleanBarcode };
