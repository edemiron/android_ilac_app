/**
 * ereceteParser — ilaçla aynı satırdaki başka metin (reçete başlığı, dilek, Mersis) ilacı düşürmez.
 *
 * Eskiden "GECMIS OLSUN", "RECETE TURU:" gibi bir ifade görülünce satırın TAMAMI atlanıyordu:
 * "1 ADET PAROL 500 MG (Gunde 3x1.0) GECMIS OLSUN" hiç ilaç vermiyordu.
 */
import { parseEReceteInput } from '../../utils/ereceteParser';

const medsOf = (text: string) => parseEReceteInput(text)!.medicines;

describe('ilaçla aynı satırdaki başka metin yalnız kendisi atlanır', () => {
  it.each([
    ['PAROL 500 MG (3x1) RECETE TURU: NORMAL'],
    ['REÇETE TÜRÜ: NORMAL PAROL 500 MG 3x1'],
    ['Reçete Alt Türü: Ayaktan Reçete PAROL 500 MG 3x1'],
    ['RECETE TARIHI: 07.09.2026 14:30 PAROL 500 MG 3x1'],
    ['RECETE NO: 20W0T04 PAROL 500 MG 3x1'],
    ['NUMARANIZ: 2QJQRFP PAROL 500 MG (3x1)'],
    ['9AB87C nolu e-receteniz: PAROL 500 MG (3x1)'],
    ['SN. ALI VELI 07.09.2026 TARIHLI E-RECETENIZ: PAROL 500 MG 3x1'],
    ['1 ADET PAROL 500 MG (Gunde 3x1.0) GECMIS OLSUN'],
    ['PAROL 500 MG 3x1, GEÇMİŞ OLSUN'],
    ['PAROL 500 MG (3x1). ACİL ŞİFALAR DİLERİZ B002'],
    ['PAROL 500 MG 3x1 Mersis: 0859012345600011'],
    ['PAROL 500 MG KIRMIZI RECETE 3x1'],
    ['PAROL 500 MG (YEŞİL REÇETE) (3x1)'],
  ])('%s', text => {
    const meds = medsOf(text);
    expect(meds.map(m => [m.name, m.frequency])).toEqual([['PAROL 500 MG', 3]]);
    expect(meds[0].needsDoseReview).toBeUndefined();
  });

  it('parantezdeki talimat korunur', () => {
    expect(medsOf('PAROL 500 MG (3x1 Tok) RECETE TURU: NORMAL')[0].instructions).toBe('after_meal');
  });

  it('numarayla ya da "ILACLARINIZ:" ile aynı satırda başlayan İLK ilaç kaybolmaz', () => {
    const text =
      'SN. E*** D**** 07.09.2026 TARIHLI E-RECETE NUMARANIZ: 2QJQRFP İLAÇLARINIZ: 1 ADET PREPAGEL JEL (Gunde 1x1.0), 1 ADET NIMES 100 MG (Gunde 2x1.0) GECMIS OLSUN';
    expect(parseEReceteInput(text)!.recipeNo).toBe('2QJQRFP');
    expect(medsOf(text).map(m => [m.name, m.frequency])).toEqual([
      ['PREPAGEL JEL', 1],
      ['NIMES 100 MG', 2],
    ]);
  });

  it('dozu ve gücü yazmayan liste de başlıkla birlikte kaybolmaz', () => {
    const meds = medsOf('E-RECETE NUMARANIZ: 2QJQRFP ILACLARINIZ: PAROL');
    expect(meds.map(m => m.name)).toEqual(['PAROL']);
    expect(meds[0].needsDoseReview).toBe(true);

    const numbered = medsOf('1. PAROL 2. İBURAMIN GECMIS OLSUN');
    expect(numbered.map(m => m.name)).toEqual(['PAROL', 'İBURAMIN']);
    expect(numbered.every(m => m.needsDoseReview)).toBe(true);
  });

  it('araya giren renk notu ("KIRMIZI RECETE") sonraki ilacı etkilemez', () => {
    const meds = medsOf('CONCERTA 18 MG KIRMIZI RECETE 1x1 PAROL 500 MG 3x1 tok');
    expect(meds.map(m => [m.name, m.frequency, m.instructions])).toEqual([
      ['CONCERTA 18 MG', 1, undefined],
      ['PAROL 500 MG', 3, 'after_meal'],
    ]);
  });
});

it.each([
  ['SN. E*** D**** PAROL 500 MG (3x1)'],
  ['RECETE SAHIBI ALI VELI PAROL 500 MG 3x1'],
  ['RECETE TURU: PAROL 500 MG 3x1'],
  ['E-RECETE NUMARANIZ: PAROL 500 MG 3x1'],
])('%s: adın nerede başladığı belli değil; ilaç düşmez, sorulur', text => {
  const meds = medsOf(text);
  expect(meds).toHaveLength(1);
  expect(meds[0].name).toContain('PAROL 500 MG');
  expect(meds[0].frequency).toBe(3);
  expect(meds[0].needsDoseReview).toBe(true);
});

it.each([
  ['GEÇMİŞ OLSUN'],
  ['ACİL ŞİFALAR DİLERİZ B002'],
  ['B002'],
  ['RECETE TURU: NORMAL'],
  ['RECETE TARIHI: 07.09.2026 14:30'],
  ['RECETE SAHIBI: ALI VELI'],
  ['SN. E*** D****'],
  ['E-RECETE NUMARANIZ: 2QJQRFP'],
  ['İLAÇLARINIZI 3 GÜN İÇİNDE ALINIZ GEÇMİŞ OLSUN'],
  ['MERSIS NO: 0859012345600011'],
])('ilaç olmayan satır ("%s") ilaç diye listelenmez', notice => {
  expect(medsOf(`PAROL 500 MG 3x1\n${notice}`).map(m => m.name)).toEqual(['PAROL 500 MG']);
});

describe('"ilaçlarınızı … kullanınız" cümlesi ilaç sanılmaz', () => {
  it.each([
    ['PAROL 500 MG 3x1. Geçmiş olsun. İlaçlarınızı düzenli kullanınız.'],
    ['PAROL 500 MG 3x1\nIlaclarinizi almayi unutmayiniz'],
    ['PAROL 500 MG 3x1, ilacınızı düzenli kullanınız'],
    ['Ilaclarinizi duzenli kullaniniz\nPAROL 500 MG 3x1'],
  ])('%s', text => {
    const meds = medsOf(text);
    expect(meds.map(m => [m.name, m.frequency])).toEqual([['PAROL 500 MG', 3]]);
    expect(meds[0].needsDoseReview).toBeUndefined();
  });

  it('cümledeki doz ilacınkiyle çelişirse kullanıcıya sorulur', () => {
    const meds = medsOf(
      'PAROL 500 MG 3x1 - Gecmis olsun. Ilaclarinizi gunde 2 kez almayi unutmayiniz'
    );
    expect(meds.map(m => m.name)).toEqual(['PAROL 500 MG']);
    expect(meds[0].needsDoseReview).toBe(true);
  });

  it('cümledeki doz ve talimat, dozu yazmayan ilaca aittir', () => {
    const meds = medsOf('PAROL 500 MG\nİlacınızı günde 3 kez yemekten sonra alınız');
    expect(meds.map(m => [m.name, m.frequency, m.instructions])).toEqual([
      ['PAROL 500 MG', 3, 'after_meal'],
    ]);
    expect(meds[0].needsDoseReview).toBeUndefined();
  });

  it('yalnız cümle varsa ilaç uydurulmaz', () => {
    expect(medsOf('Ilaclarinizi gunde 3 kez kullaniniz.')).toEqual([]);
  });

  it.each([
    ['Ilaclarinizi ALDACTONE 25 MG 1x1 kullaniniz', 'ALDACTONE 25 MG'],
    ['Ilacinizi ALLEGRA 180 MG 1x1', 'ALLEGRA 180 MG'],
    ['Ilaclarinizi ICLUSIG 15 MG 1x1 aliniz', 'ICLUSIG 15 MG'],
    ['NEXIUM 40 MG 1x1 - Ilaclarinizi MAJEZIK kullaniniz', 'MAJEZIK'],
  ])('cümlenin içindeki ilaç adı kesilmez: %s', (text, name) => {
    expect(medsOf(text).some(m => m.name.includes(name))).toBe(true);
  });

  it('cümleden sonra ya da önce gelen ilaç adı düşmez', () => {
    expect(medsOf('PAROL. İlaçlarınızı düzenli kullanınız').map(m => m.name)).toEqual(['PAROL']);
    expect(medsOf('İLACINIZ: PAROL 500 MG 3x1')[0].name).toContain('PAROL 500 MG');
    expect(medsOf('İLAÇ ADI: PAROL 500 MG 3x1')[0].name).toContain('PAROL 500 MG');
  });
});

describe('dozu ve gücü yazmayan ilaç, aynı satırdaki başka metinle birlikte kaybolmaz', () => {
  it.each([
    [
      'E-recete numaraniz: 2QJQRFP. Ilaclariniz: PAROL, MAJEZIK, AUGMENTIN. Gecmis olsun.',
      ['PAROL', 'MAJEZIK', 'AUGMENTIN'],
    ],
    ['İLAÇLARINIZ: PAROL GEÇMİŞ OLSUN', ['PAROL']],
    ['PAROL, MAJEZIK. Geçmiş olsun', ['PAROL', 'MAJEZIK']],
    ['PAROL, MAJEZIK ve AUGMENTIN. Acil şifalar dileriz', ['PAROL', 'MAJEZIK', 'AUGMENTIN']],
    ['9AB87C nolu e-receteniz: PAROL, MAJEZIK', ['PAROL', 'MAJEZIK']],
    ['E-RECETE NUMARANIZ: 2QJQRFP PAROL', ['PAROL']],
    ['KIRMIZI RECETE: CONCERTA', ['CONCERTA']],
    [
      'PAROL (agri kesici), MAJEZIK (ates dusurucu). Gecmis olsun',
      ['PAROL (agri kesici)', 'MAJEZIK (ates dusurucu)'],
    ],
    ['NITRODERM TTS 5 30 FLASTER. GECMIS OLSUN', ['NITRODERM TTS 5 30 FLASTER']],
    ['Merhaba. PAROL. Geçmiş olsun', ['PAROL']],
    ['İyi günler, PAROL. MAJEZIK. Geçmiş olsun', ['PAROL', 'MAJEZIK']],
    ['Doktor: ALI VELI. PAROL. Gecmis olsun', ['Doktor: ALI VELI', 'PAROL']],
    ['PAROL. Sağlık dileriz', ['PAROL']],
    ['PAROL, MAJEZIK. Sağlıklı günler dileriz', ['PAROL', 'MAJEZIK']],
    ['Ilaclariniz: PAROL / MAJEZIK / AUGMENTIN. Gecmis olsun', ['PAROL', 'MAJEZIK', 'AUGMENTIN']],
    ['E-recete: 2QJQRFP. PAROL, MAJEZIK. Gecmis olsun', ['PAROL', 'MAJEZIK']],
    ['PENTASA UZATILMIS SALIMLI GRANUL. Gecmis olsun', ['PENTASA UZATILMIS SALIMLI GRANUL']],
    ['DOLVEN COLD & FLU. Gecmis olsun', ['DOLVEN COLD & FLU']],
    ['Sn. AYSE KAYA, PAROL. Gecmis olsun', ['PAROL']],
    [
      'Ilaclariniz: PAROL FILM KAPLI TABLET, DE-NOL. Gecmis olsun',
      ['PAROL FILM KAPLI TABLET', 'DE-NOL'],
    ],
  ])('%s', (text, names) => {
    const meds = medsOf(text);
    expect(meds.map(m => m.name)).toEqual(names);
    expect(meds.every(m => m.needsDoseReview)).toBe(true);
  });

  it.each([
    ['Sn. AYSE KAYA, 2QJQRFP nolu e-receteniz hazirlanmistir. Gecmis olsun'],
    ['Sayın hastamız, geçmiş olsun'],
    ['Merhaba, iyi günler, geçmiş olsun'],
    ['Merhaba, sağlıklı günler dileriz'],
    ['Sayın Mehmet Kaya, tetkik sonuçlarınız hazırdır. Geçmiş olsun'],
    ['Randevunuz iptal edildi. Geçmiş olsun, Dahiliye'],
    ['Ankara Şehir Hastanesi, Kardiyoloji. Geçmiş olsun'],
    ['Kırmızı Reçete: Dr. Ahmet Can, Dahiliye'],
    ['Değerli hastamız geçmiş olsun dileriz'],
    ['ACIBADEM HASTANESI GECMIS OLSUN DILERIZ'],
    ['Eczanemizi tercih ettiginiz icin tesekkurler, gecmis olsun'],
    ['E-receteniz olusturulmustur. Recete No: 2QJQRFP'],
    ['RECETE NO: 2QJQRFP TARIH: 07.09.2026'],
    ['RECETE TURU: NORMAL HASTA: AYSE KAYA'],
    ['Dr. ALI VELI RECETE NO: 2QJQRFP'],
  ])('ilaç yazmayan satır ilaç üretmez: %s', text => {
    expect(medsOf(text)).toEqual([]);
  });
});

describe('dozu hiç yazmayan virgüllü liste ayrı ilaçlardır', () => {
  it('her ad ayrı listelenir ve sorulur', () => {
    const meds = medsOf('PAROL 500 MG 20 TB, MAJEZIK 100 MG 30 TB');
    expect(meds.map(m => m.name)).toEqual(['PAROL 500 MG 20 TB', 'MAJEZIK 100 MG 30 TB']);
    expect(meds.every(m => m.needsDoseReview)).toBe(true);
  });

  it.each([
    ['NAZOSTER %0.05 BURUN SPREYI, SUSPANSIYON (18 G)'],
    ['PAROL 500 MG, FILM KAPLI TABLET'],
    ['LEVOLON %0,5 GOZ DAMLASI, COZELTI'],
    ['GENOTROPIN TOZ VE COZUCU 5 MG'],
  ])('form bilgisi ayrı ilaç değildir: %s', text => {
    expect(medsOf(text)).toHaveLength(1);
  });
});

it('"Ayaktan hasta:" başlığı dozu okunan ilacın adına bulaşmaz', () => {
  const [med, ...rest] = medsOf('Reçete türü: Ayaktan hasta: PAROL 500 MG 3x1');
  expect(rest).toEqual([]);
  expect(med).toMatchObject({ name: 'PAROL 500 MG', frequency: 3 });
  expect(med.needsDoseReview).toBeFalsy();
});

it.each([
  [
    'COLIMYCIN 150 MG IM/IV ENJ. VE INHALASYON ICIN LIYOFILIZE TOZ ICEREN FLAKON',
    ['COLIMYCIN 150 MG IM/IV ENJ. VE INHALASYON ICIN LIYOFILIZE TOZ ICEREN FLAKON'],
  ],
  ['CANTHACUR PS %1,%5,%30 TOPIKAL SOLUSYON', ['CANTHACUR PS %1,%5,%30 TOPIKAL SOLUSYON']],
  // İki güç aynı ürünün paketindedir; "180 MG" yeni bir ad değildir.
  ['ALUNBRIG 90 MG VE 180 MG FILM KAPLI TABLET', ['ALUNBRIG 90 MG VE 180 MG FILM KAPLI TABLET']],
  ['PAROL 500 MG, acil', ['PAROL 500 MG, acil']],
])('dozsuz satırda ilaç olmayan parça ayrı ilaç sayılmaz: %s', (text, names) => {
  const meds = medsOf(text);
  expect(meds.map(m => m.name)).toEqual(names);
  expect(meds.every(m => m.needsDoseReview)).toBe(true);
});

it.each([
  // Kişi adı ile ilaç adı ayırt edilemez; silmek yerine sorulur.
  ['Hasta: PAROL', 'PAROL'],
  ['Hasta: PAROL, MAJEZIK', 'PAROL'],
  ['Dr. Ali: PAROL', 'PAROL'],
  // Selamlama, ada benzemeyen uzun ürün adını düşürmez.
  ['Merhaba, MIRENA RAHIM ICI SISTEM', 'MIRENA RAHIM ICI SISTEM'],
  ['MIRENA RAHIM ICI SISTEM. İyi günler', 'MIRENA RAHIM ICI SISTEM'],
  // Bir markanın adı form sözcüğüyle, bir ürünün adı not sözcüğüyle çakışabilir.
  ['PAROL 500 MG TABLET, GRANULOFER 40 MG 1x1', 'GRANULOFER 40 MG'],
  ['PAROL 500 MG 3x1, CONTOUR PLUS KONTROL SOLUSYONU (NORMAL)', 'CONTOUR PLUS'],
])('ilaç uyarısız kaybolmaz: %s', (text, name) => {
  const med = medsOf(text).find(m => m.name.includes(name));
  expect(med?.needsDoseReview).toBe(true);
});
