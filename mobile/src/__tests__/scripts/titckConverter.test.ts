/**
 * TİTCK Excel → titck_medicines.json dönüştürücüsü.
 *
 * Buradaki adların hepsi resmî listeden alınmıştır. Doz ve form uygulamada ilaç
 * ekleme formunu doldurur: yanlış okunan doz, hastanın kaydına yanlış doz yazar.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';

const XLSX = require('xlsx');
const {
  cleanBarcode,
  detectForm,
  extractDosage,
  generateTITCKData,
} = require('../../../scripts/generateTITCKData');

describe('cleanBarcode', () => {
  it.each([
    [8699809018891, '8699809018891'],
    ['8.699809018891E+12', '8699809018891'],
    [' 8699809018891 ', '8699809018891'],
    ['', null],
    [undefined, null],
  ])('%p → %p', (raw, expected) => {
    expect(cleanBarcode(raw)).toBe(expected);
  });
});

describe('extractDosage', () => {
  it.each([
    ['MIDAX %1 GOZ DAMLASI, COZELTI (5 ML)', '%1'],
    ['LATASOPT %0,005 GOZ DAMLASI, COZELTI (2,5 ML, 1 SISE)', '%0,005'],
    ['RIMONAL % 0.2 GOZ DAMLASI, COZELTI (1 SISE)', '%0.2'],
    ['KWASKAB %5 KREM (30 G)', '%5'],
    ['TENTRIT %2+%0,5 GOZ DAMLASI', '%2 + %0,5'],
    ['FLUREND PLUS % 0,25 + % 0,12 GARGARA (200 ML/SISE)', '%0,25 + %0,12'],
    ['BIOFLEKS DEKSTRAN 40 %5 DEKSTROZ SOL (PVC TORBA) 500 ML SETLI', '%5'],
    ['NUMETA PED G16 %E INFUZYONLUK EMULSIYON, 500 ML', '500 ML'],
    ['TANTUM VERDE DUO % 0,15 / % 0,12 ORAL SPREY,COZELTI (30 ML)', '%0,15/%0,12'],
    ['HEKSOBEN %0,15/0,12 GARGARA (200 ML)', '%0,15/0,12'],
    ['CONTUBEL %10/%0.04/%1 JEL (100 G)', '%10/%0.04/%1'],
    ['BARICUS 50 IU/%1/%10 JEL (100 G)', '50 IU/%1/%10'],
    ['PD4 DIA %1.36 1000/2000 CC.M.KAPAKLI CIFTLI (MX.)', '%1.36'],
  ])('yüzdeyi olduğu gibi okur: %s', (name, expected) => {
    expect(extractDosage(name)).toBe(expected);
  });

  // "%05" bir üründe %0,5, bir başkasında %0,05 demek: ayracı düşmüş yüzde tahmin edilmez.
  it.each([
    ['%09 IZOTONIK 1000 ML SOLUSYON', 'B05XA03', '1000 ML'],
    ['%5 DEKSTROZ %045 SODYUM KLORUR COZELTISI 500 ML', 'B05BB02', '%5'],
    ['PSOVATE %05 25 GR KREM', 'D07AD01', '25 G'],
    ['TIMOSOL %050 5 ML DAMLA', 'S01ED01', '5 ML'],
  ])('ondalık ayracı düşmüş yüzdeyi doz saymaz: %s', (name, atcCode, expected) => {
    expect(extractDosage(name, atcCode)).toBe(expected);
  });

  it.each([
    ['DEPOSILIN 1.200.000 IU ENJEKSIYONLUK COZELTI HAZIRLAMAK ICIN TOZ (1 FLAKON)', '1.200.000 IU'],
    ['FENOPEN 1.200.000 I.U. FILM KAPLI TABLET (20 TABLET)', '1.200.000 IU'],
    ['COLEDAN-D3 FORTE 50.000 IU/5 ML ORAL COZELTI (8 FLAKON)', '50.000 IU/5 ML'],
    ['ROVAMYCINE 3 MIU 10 TABLET', '3 MIU'],
    ['CLEXANE 6000 ANTI-XA IU/0,6 ML KULL.HAZIR ENJEKTOR', '6000 ANTI-XA IU/0,6 ML'],
    ['HUMULIN-NPH 100 IU/ML 3 ML 5 KARTUS', '100 IU/ML'],
  ])('ünite dozunun başını kesmez: %s', (name, expected) => {
    expect(extractDosage(name)).toBe(expected);
  });

  it.each([
    ['AMLIPIN 5/10 MG 30 FILM KAPLI TABLET', '5/10 MG'],
    ['CARDOFIX PLUS 10/160/25 MG 28 FILM KAPLI TABLET', '10/160/25 MG'],
    ['KLAVUNAT ES 600/42,9 MG ORAL SUSPANSIYON ICIN KURU TOZ 150 ML', '600/42,9 MG'],
    ['BUSCOPAN PLUS 10 MG / 500 MG FILM KAPLI TABLET (20 TABLET)', '10 MG/500 MG'],
    ['BREZIVA 137 MCG + 50 MCG BURUN SPREYI, SUSPANSIYON (23 G)', '137 MCG + 50 MCG'],
    ['A-FERIN PLUS 1 MG+15 MG+160MG/5 ML PEDIYATRIK SURUP (100 ML)', '1 MG + 15 MG + 160 MG/5 ML'],
    ['METIRASIN 1.5 MIU/250 MG FILM TABLET (10 TABLET)', '1.5 MIU/250 MG'],
    ['VOSEVI 400 MG-100 MG-100 MG FILM KAPLI TABLET', '400 MG/100 MG/100 MG'],
    ['NAC-C 1200-400 MG 30 EFERVESAN TABLET', '1200/400 MG'],
    ['SOLIQUA SOLOSTAR 100 U/ML VE 33 MCG/ML SC ENJEKSIYONLUK COZ.', '100 U/ML VE 33 MCG/ML'],
    ['MAXICAINE FORT (40 MG/ML 0,01 MG/ML) ENJEKSIYONLUK COZELTI', '40 MG/ML + 0,01 MG/ML'],
  ])('birleşik ilacın bütün etken miktarlarını tutar: %s', (name, expected) => {
    expect(extractDosage(name)).toBe(expected);
  });

  it.each([
    ['ZEPOSIA 0,23 MG VE 0,46 MG SERT KAPSUL TEDAVIYE BASLANGIC PAKETI', '0,23 MG VE 0,46 MG'],
    ['CHAMPIX 0,5 MG 11 + 1 MG 42 FILM KAPLI TABLET', '0,5 MG + 1 MG'],
    ['JIDREN 15 MG + 45 MG TABLET, TEDAVI PAKETI 56 ADET (28 ADET 15 MG VE 28)', '15 MG + 45 MG'],
  ])('başlangıç paketindeki bütün güçleri yazar: %s', (name, expected) => {
    expect(extractDosage(name)).toBe(expected);
  });

  it.each([
    ['SEF 500 MG/5 ML ORAL SUSPANSIYON TOZU (1 SISE)', '500 MG/5 ML'],
    ['SOULZAC 20MG/5ML ORAL COZELTI (70 ML)', '20 MG/5 ML'],
    ['KEPPRA 100 MG/ML ORAL COZELTI 150 ML + 3 ENJEKTOR', '100 MG/ML'],
    [
      'NELADEX 1 MG / ML + 3,5 MG /ML + 6000 IU /ML GOZ VE KULAK DAMLASI, SUSPANSIYON',
      '1 MG/ML + 3,5 MG/ML + 6000 IU/ML',
    ],
    ['DUROGESIC 25 MCG/SAAT 5 TRANSDERMAL FLASTER', '25 MCG/SAAT'],
    ['EXELON PATCH 9,5 MG/24 SAAT TRANSDERMAL FLASTER', '9,5 MG/24 SAAT'],
    ['NASACORT AQ 55 MCG/DOZ BURUN SPREYI, SUSPANSIYON', '55 MCG/DOZ'],
    ['METACARTIN 2G/10ML ORAL COZELTI ICEREN 10 FLAKON', '2 G/10 ML'],
  ])('derişimin paydasını atmaz: %s', (name, expected) => {
    expect(extractDosage(name)).toBe(expected);
  });

  it.each([
    ['PAROL 500 MG TABLET (20 TABLET)', '500 MG'],
    ['CARNITENE 1 GR 10 CIG.TAB.', '1 G'],
    ['ANAFRANIL 10 MG.30 DRAJE', '10 MG'],
    ['ARMASEFT 1 G IV ENJEKTABL TOZ ICEREN FLAKON (1 FLAKON+10 ML AMPUL)', '1 G'],
    ['ZINCOPLEX FORT 30 MG/5 ML', '30 MG/5 ML'],
  ])('tek etkenli dozu okur: %s', (name, expected) => {
    expect(extractDosage(name)).toBe(expected);
  });

  it.each([
    ['PARACETAMOL PED.120 MG/5 ML150 ML SURUP', '120 MG/5 ML'],
    ['SOMATULINE L.P.90 MG ENJEKTABL SOLUSYON', '90 MG'],
    ['TUTAST ARVOHALER18 MCG INHALASYON TOZU (30 DOZ)', '18 MCG'],
    ['ACECAP 20/200/200 MGYUMUSAK KAPSUL (30 YUMUSAK KAPSUL)', '20/200/200 MG'],
    ['DESIRETT 75 MIKROGRAM 28 FILM TABLET', '75 MCG'],
    ['ORALAIR 100 IR/300 IR DILALTI TABLET', '100 IR/300 IR'],
    ['RHOPHYLAC 300 μG/2 ML IM/IV ENJEKSIYON ICIN COZELTI', '300 MCG/2 ML'],
    ['PROVENIX 200 ΜCG/2 ML INFUZYONLUK COZELTI', '200 MCG/2 ML'],
    ['BYETTA 5 µG/20 µL SC KULLANIMA HAZIR DOLU ENJ. KALEMI', '5 MCG/20 µL'],
    ['ALLERMUNE 0,7 HEPD DILALTI SPREY', '0,7 HEPD'],
    ['ROXSIT 1000 TSU/ML ENJEKSIYONLUK SUSPANSIYON (CIMENLER)', '1000 TSU/ML'],
    ['DERI PRICK TEST COZELTISI 708, 50.000 SBU/ML', '50.000 SBU/ML'],
    ['D-COLEFOR-10000-IU-YUMUSAK-KAPSUL (30)', '10000 IU'],
  ])('bitişik ve farklı yazımları okur: %s', (name, expected) => {
    expect(extractDosage(name)).toBe(expected);
  });

  it.each([
    ['D3VIGEN 150.000 1U/10 ML ORAL DAMLA, COZELTI', '150.000 IU/10 ML'],
    ['HUMALOG 100/IU/ML 3 ML 5 KARTUS', '100 IU/ML'],
    ['MOLCEF 100 MG//5 ML ORAL SUSPANSIYON HAZIRLAMAK ICIN KURU TOZ 100 ML', '100 MG/5 ML'],
    // 0,1 mg/ml yüzde 0,1 değildir.
    ['DESMOVITAL %0,1 MG/ML 6 ML BURUN SPREYI', '0,1 MG/ML'],
    ['PEITEL %0,25 MG 30 GR KREM', '%0,25'],
  ])('listedeki yazım hatasını yanlış doza çevirmez: %s', (name, expected) => {
    expect(extractDosage(name)).toBe(expected);
  });

  it.each([
    ['RENNIE 100 ML SUSPANSIYON', '100 ML'],
    ['APTAMIL CONFORMIL 300 G', '300 G'],
    ['FORTIMEL COMPACT FIBRE CILEK AROMALI 4X125 ML', '125 ML'],
    [
      'EFLUELDA 0.5 ML IM/SC KULLANIMA HAZIR ENJEKTOR (1 ADET KULLANIMA HAZIR IGNELI ENJEKTOR)',
      '0.5 ML',
    ],
    // 13, aşının kapsadığı suş sayısıdır.
    ['PREVENAR 13/0,5 ML IM ENJEKSIYON ICIN SUS. ICEREN KUL.HAZIR ENJEKTOR', '0,5 ML'],
  ])('yalnız ambalaj miktarı yazıyorsa onu döndürür: %s', (name, expected) => {
    expect(extractDosage(name)).toBe(expected);
  });

  it('miktar olmayan sayıları doz saymaz', () => {
    expect(extractDosage('GYNOFLOR VAJINAL TABLET')).toBe('');
    expect(extractDosage('ORALAIR 90 DILALTI TABLET')).toBe('');
    // 31G iğne kalınlığıdır, 31 gram değil.
    expect(extractDosage('VIVA FINE PLUS INSULIN KALEM IGNESI 31G (0,25 X 8 MM)', 'V07AY')).toBe(
      ''
    );
  });
});

describe('detectForm', () => {
  it.each([
    // "SUSPANSIYON" içindeki "IY" iğne demek değildir.
    ['SEF 500 MG/5 ML ORAL SUSPANSIYON TOZU (1 SISE)', 'J01DC02', 'syrup'],
    ['A-FERIN PLUS 1 MG+15 MG+160MG/5 ML PEDIYATRIK SURUP (100 ML)', 'R05X', 'syrup'],
    ['METIGAST 40 MG/ML ORAL DAMLA, EMULSIYON', 'A03AX13', 'drops'],
    ['MIDAX %1 GOZ DAMLASI, COZELTI (5 ML)', 'S01AX', 'drops'],
    ['NIANCO %0,1 STERIL OFTALMIK COZELTI', 'S01GX09', 'drops'],
    ['DEPORES %0,05 OFTALMIK EMULSIYON ICEREN TEK DOZLUK 30 FLAKON', 'S01XA18', 'drops'],
    ['LUCENTIS 10 MG/ML INTRAVITREAL COZELTI ICEREN 1 FLAKON', 'S01LA04', 'injection'],
    ['BREZIVA 137 MCG + 50 MCG BURUN SPREYI, SUSPANSIYON (23 G)', 'R01AD58', 'spray'],
    ['NAXODER %1 DERIYE UYGULANACAK SPREY, COZELTI', 'D01AE22', 'spray'],
    ['AIRPACK 12 MCG-200 MCG INHALASYON ICIN TOZ ICEREN 60 KAPSUL', 'R03AK07', 'inhaler'],
    ['PEFSAL 25 MCG/ 250 MCG AEROSOL INHALER 120 DOZ', 'R03AK06', 'inhaler'],
    ['DOLOPROCT 10 SUPOZITUVAR', 'C05AA', 'suppository'],
    ['NIVOVUL 500 MG/200.000 I.U. OVUL (6 ADET)', 'G01AF20', 'suppository'],
    ['DUROGESIC 25 MCG/SAAT 5 TRANSDERMAL FLASTER', 'N02AB03', 'patch'],
    ['ADVANTAN S COZELTI %0,1 20 ML', 'D07AC14', 'cream'],
    ['KWASKAB %5 KREM (30 G)', 'P03AC04', 'cream'],
    ['PAROL 500 MG TABLET (20 TABLET)', 'N02BE01', 'tablet'],
    ['TAMGARD 80 MG 28 FTB', 'C09CA03', 'tablet'],
    // "ENJEKTABL" içindeki "TAB" tablet demek değildir.
    ['ARMASEFT 1 G IV ENJEKTABL TOZ ICEREN FLAKON (1 FLAKON+10 ML AMPUL)', 'J01DD04', 'injection'],
    [
      'COLIMYCIN 4.500.000 IU IM/IV ENJ. VE INHALASYON ICIN LIYOFILIZE TOZ ICEREN FLAKON',
      'J01XB01',
      'injection',
    ],
    ['COPAXONE 20 MG/ML KULLANIMA HAZIR DOLU ENJ.28 SIRINGA', 'L03AX13', 'injection'],
    ['% 0,9 SODYUM KLORUR SOLUSYONU 1000 ML(SETLI)', 'B05XA03', 'injection'],
    ['COLEDAN-D3 FORTE 50.000 IU/5 ML ORAL COZELTI (8 FLAKON)', 'A11CC05', 'syrup'],
    ['PAGAMAX 150 MG 56 SERT JELATIN KAPSUL', 'N02BF02', 'capsule'],
    ['ZOPROL 30 MG 14 MIKROPELLET', 'A02BC03', 'capsule'],
    ['MACROL 250 MG/5 ML 100 ML SUSP', 'J01FA09', 'syrup'],
    ['NICORETTE INVISI 25 MG 7 NIKOTIN BANDI', 'N07BA01', 'patch'],
    ['SEVORANE LIKIT %100 (100 ML SOLUSYON)', 'N01AB08', 'other'],
    [
      'IPRASAL NEBULIZASYON ICIN TEK DOZLUK INHALASYON COZELTISI ICEREN FLAKON',
      'R03AL02',
      'inhaler',
    ],
    ['ROTARIX ORAL SUS.HAZ.ICIN LIYOFILIZE TOZ ICEREN FLAKON', 'J07BH01', 'syrup'],
    ['LANTUS OPTISET 100 IU/ML 5X3 ML', 'A10AE04', 'injection'],
    ['ULTRACAIN-DS FORTE 100 KARPUL', 'N01BB58', 'injection'],
    ['SCABIN FORTE 250 MG 125 ML LIKIT', 'P03AX01', 'cream'],
    // "TTS" burada marka adıdır, flaster değil.
    [
      'TTS IZOTONIK %0.9 SODYUM KLORUR CERRAHI KULLANIM ICIN IRIGASYON COZELTISI',
      'B05CB01',
      'other',
    ],
    ['NICOTINELL TTS 10 17,5 MG 7 FLASTER', 'N07BA01', 'patch'],
    // Ağızdan ya da damardan verilmeyen sıvılar şurup sayılmaz.
    [
      'DIANEFROL 4 %1,36 GLUKOZ ICEREN PERITON DIYALIZ COZELTISI TEKLI TORBA 5000 ML',
      'B05D',
      'other',
    ],
    ['MESOSEL 4 G/60 G REKTAL SUSPANSIYON(7 ADET)', 'A07EC02', 'other'],
    ['INSULIN KALEM IGNESI 31GX5MM', 'V07AY', 'other'],
    ['INFASURF 35 MG/ML INTRATRAKEAL SUSPANSIYON 3 ML', 'R07AA02', 'other'],
    // Kutudan çıkan enjektör ağızdan ölçü içindir.
    ['KEPPRA 100 MG/ML ORAL COZELTI 150 ML + 3 ENJEKTOR', 'N03AX14', 'syrup'],
    ['ROTATEQ CANLI, ORAL, PENTAVALAN ROTAVIRUS ASISI', 'J07BH02', 'syrup'],
    ['CLEXANE 6000 ANTI-XA IU/0,6 ML KULL.HAZIR ENJEKTOR', 'B01AB05', 'injection'],
    [
      'VANKOPOL 500 MG IV INFUZYONLUK VE ORAL COZELTI HAZIRLAMAK ICIN LIYOFILIZE TOZ, 1 FLAKON',
      'J01XA01',
      'injection',
    ],
    ['DEPO-PROVERA 150 MG/ML STERIL AKOZ SUSPANSIYON', 'G03AC06', 'injection'],
    ['PULMOZYME 2,5 MG 30 AMPUL', 'R05CB13', 'inhaler'],
    // "CALPOSET" içindeki "POSET" ambalaj değil, marka adıdır.
    ['CALPOSET 120 MG/5 ML PEDIATRIK SURUP (150 ML)', 'N02BE01', 'syrup'],
    ['ALPHAGAN-P %0,15 5 ML', 'S01EA05', 'drops'],
    ['STREFEN INTENSİVE 8,75 MG BAL VE LIMON AROMALI PASTIL', 'R02AX01', 'tablet'],
    ['GRIPIN 1 KASE', 'N02BE51', 'tablet'],
  ])('%s → %s', (name, atcCode, expected) => {
    expect(detectForm(name, atcCode)).toBe(expected);
  });
});

describe('generateTITCKData', () => {
  const TITLE = ['SKRS E-REÇETE İLAÇ LİSTESİ'];
  const HEADER = [
    'İlaç Adı',
    'Barkod',
    'ATC Kodu',
    'ATC Adı',
    'Firma Adı',
    'Reçete Türü',
    'Durumu',
  ];
  type Row = [name: string, barcode: number, atcCode?: string, manufacturer?: string];

  let dir: string;
  let excelPath: string;
  let jsonPath: string;

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'titck-'));
    excelPath = path.join(dir, 'liste.xlsx');
    jsonPath = path.join(dir, 'titck_medicines.json');
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  function writeExcel(sheets: Record<string, Row[]>, header: string[] = HEADER) {
    const wb = XLSX.utils.book_new();
    for (const [sheetName, rows] of Object.entries(sheets)) {
      const body = rows.map(([name, barcode, atc = 'N02BE01', manufacturer = 'FİRMA A.Ş.']) => [
        name,
        barcode,
        atc,
        'etken',
        manufacturer,
        'Normal ',
      ]);
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.aoa_to_sheet([TITLE, [sheetName], header, ...body]),
        sheetName
      );
    }
    XLSX.writeFile(wb, excelPath);
  }

  const readJson = () => JSON.parse(fs.readFileSync(jsonPath, 'utf8'));

  it('aktif ve pasif ürünleri birlikte yazar', () => {
    writeExcel({
      'AKTİF ÜRÜNLER LİSTESİ': [['PAROL 500 MG TABLET', 8690000000011]],
      'PASİF ÜRÜNLER LİSTESİ': [['ESKI ILAC 5 MG TABLET', 8690000000028]],
    });

    generateTITCKData(excelPath, jsonPath);

    expect(readJson()['8690000000011']).toEqual({
      barcode: '8690000000011',
      name: 'PAROL 500 MG TABLET',
      genericName: 'etken',
      atcCode: 'N02BE01',
      dosage: '500 MG',
      form: 'tablet',
      manufacturer: 'FİRMA A.Ş.',
      prescriptionType: 'Normal',
      status: 'Aktif',
    });
    expect(readJson()['8690000000028'].status).toBe('Pasif');
  });

  it('hücrelerdeki satır sonu, çift ATC kodu ve "NULL" uygulamaya geçmez', () => {
    const passive: Record<string, Row[]> = {
      'PASİF ÜRÜNLER LİSTESİ': [['ESKI ILAC 5 MG TABLET', 8690000000028]],
    };
    writeExcel({
      'AKTİF ÜRÜNLER LİSTESİ': [
        ['SINOPRYL  5 MG\r\n30 TABLET', 8690000000011, 'C09AA03\r\nC09AA03', 'NULL'],
      ],
      ...passive,
    });

    generateTITCKData(excelPath, jsonPath);

    expect(readJson()['8690000000011']).toMatchObject({
      name: 'SINOPRYL 5 MG 30 TABLET',
      atcCode: 'C09AA03',
      manufacturer: 'Bilinmiyor',
    });

    // Eski veri tabanında boşluğu temizlenmemiş ad, ad değişikliği sayılmaz.
    const previous = readJson();
    previous['8690000000011'].name = 'SINOPRYL  5 MG\r\n30 TABLET';
    fs.writeFileSync(jsonPath, JSON.stringify(previous));
    expect(generateTITCKData(excelPath, jsonPath).renamed).toEqual([]);
  });

  it('listeye yeni eklenen ürün de aktiftir (aramada aktif önceliği alır)', () => {
    const added: Row = ['YENI ILAC 5 MG TABLET', 8690000000035];
    writeExcel({
      'AKTİF ÜRÜNLER LİSTESİ': [added],
      'PASİF ÜRÜNLER LİSTESİ': [['ESKI ILAC 5 MG TABLET', 8690000000028]],
      'LİSTEYE YENİ EKLENEN ÜRÜNLER': [added],
    });

    generateTITCKData(excelPath, jsonPath);

    expect(readJson()['8690000000035'].status).toBe('Aktif');
  });

  it('yeni listede hiç geçmeyen eski barkodu silmez, pasif olarak tutar', () => {
    writeExcel({
      'AKTİF ÜRÜNLER LİSTESİ': [
        ['PAROL 500 MG TABLET', 8690000000011],
        ['MIDAX %1 GOZ DAMLASI, COZELTI (5 ML)', 8690000000042, 'S01AX'],
      ],
      'PASİF ÜRÜNLER LİSTESİ': [['ESKI ILAC 5 MG TABLET', 8690000000028]],
    });
    generateTITCKData(excelPath, jsonPath);
    // Eski dönüştürücünün yanlış yazdığı kayıt: tutulurken yeniden hesaplanmalı.
    const previous = readJson();
    previous['8690000000042'].dosage = '1 G';
    previous['8690000000042'].form = 'syrup';
    fs.writeFileSync(jsonPath, JSON.stringify(previous));

    const kept = Array.from(
      { length: 11 },
      (_, i): Row => [`ILAC ${i} 5 MG TABLET`, 8691000000000 + i]
    );
    writeExcel({
      'AKTİF ÜRÜNLER LİSTESİ': [['PAROL 500 MG TABLET', 8690000000011], ...kept],
      'PASİF ÜRÜNLER LİSTESİ': [['ESKI ILAC 5 MG TABLET', 8690000000028]],
    });
    const report = generateTITCKData(excelPath, jsonPath);

    expect(readJson()['8690000000042']).toMatchObject({
      status: 'Pasif',
      dosage: '%1',
      form: 'drops',
    });
    expect(report.keptMissing).toEqual(['8690000000042']);
  });

  it('eklenen, pasife geçen, yeniden aktif olan ve adı değişen ürünleri raporlar', () => {
    writeExcel({
      'AKTİF ÜRÜNLER LİSTESİ': [
        ['A 5 MG TABLET', 8690000000011],
        ['B 5 MG TABLET', 8690000000028],
      ],
      'PASİF ÜRÜNLER LİSTESİ': [['C 5 MG TABLET', 8690000000035]],
    });
    generateTITCKData(excelPath, jsonPath);

    writeExcel({
      'AKTİF ÜRÜNLER LİSTESİ': [
        ['B 5 MG FILM KAPLI TABLET', 8690000000028],
        ['C 5 MG TABLET', 8690000000035],
        ['D 5 MG TABLET', 8690000000042],
      ],
      'PASİF ÜRÜNLER LİSTESİ': [['A 5 MG TABLET', 8690000000011]],
    });

    expect(generateTITCKData(excelPath, jsonPath)).toMatchObject({
      active: 3,
      passive: 1,
      added: ['8690000000042'],
      becamePassive: ['8690000000011'],
      becameActive: ['8690000000035'],
      renamed: ['8690000000028'],
      keptMissing: [],
    });
  });

  describe('bozuk liste mevcut veritabanını ezmez', () => {
    const active = Array.from(
      { length: 20 },
      (_, i): Row => [`ILAC ${i} 5 MG TABLET`, 8691000000000 + i]
    );
    const passive = Array.from(
      { length: 20 },
      (_, i): Row => [`ESKI ${i} 5 MG TABLET`, 8692000000000 + i]
    );
    let before: string;

    beforeEach(() => {
      writeExcel({ 'AKTİF ÜRÜNLER LİSTESİ': active, 'PASİF ÜRÜNLER LİSTESİ': passive });
      generateTITCKData(excelPath, jsonPath);
      before = fs.readFileSync(jsonPath, 'utf8');
    });

    it('pasif sayfası yoksa durur', () => {
      writeExcel({ 'AKTİF ÜRÜNLER LİSTESİ': active });

      expect(() => generateTITCKData(excelPath, jsonPath)).toThrow('PASİF ÜRÜNLER LİSTESİ');
      expect(fs.readFileSync(jsonPath, 'utf8')).toBe(before);
    });

    it('barkod sütunu yoksa durur', () => {
      writeExcel(
        { 'AKTİF ÜRÜNLER LİSTESİ': active, 'PASİF ÜRÜNLER LİSTESİ': passive },
        HEADER.map(h => (h === 'Barkod' ? 'Kod' : h))
      );

      expect(() => generateTITCKData(excelPath, jsonPath)).toThrow('Barkod');
      expect(fs.readFileSync(jsonPath, 'utf8')).toBe(before);
    });

    it('ürün sayısı onda birden çok düşerse durur', () => {
      writeExcel({
        'AKTİF ÜRÜNLER LİSTESİ': active.slice(0, 17),
        'PASİF ÜRÜNLER LİSTESİ': passive,
      });

      expect(() => generateTITCKData(excelPath, jsonPath)).toThrow('20 → 17');
      expect(fs.readFileSync(jsonPath, 'utf8')).toBe(before);
    });

    it('dryRun raporu verir ama dosyaya dokunmaz', () => {
      writeExcel({
        'AKTİF ÜRÜNLER LİSTESİ': [...active, ['YENI 5 MG TABLET', 8693000000000]],
        'PASİF ÜRÜNLER LİSTESİ': passive,
      });

      const report = generateTITCKData(excelPath, jsonPath, { dryRun: true });

      expect(report.added).toEqual(['8693000000000']);
      expect(fs.readFileSync(jsonPath, 'utf8')).toBe(before);
    });
  });
});
