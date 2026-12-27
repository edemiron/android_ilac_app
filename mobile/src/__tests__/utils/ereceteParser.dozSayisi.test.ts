/**
 * ereceteParser — günlük doz sayısı sessizce 1'e düşmez.
 *
 * Eskiden doz üç ayrı yerde, üç farklı kalıpla aranıyordu ve hiçbiri tutmazsa koda gömülü
 * "1x1" kullanılıyordu. "(3x1) (Tok)", parantezsiz "günde 3 kez" ve dozun alt satırda yazıldığı
 * reçeteler günde 1 alarmla kaydediliyordu; hasta doz kaçırabilirdi.
 */
import { parseEReceteInput } from '../../utils/ereceteParser';

const medsOf = (text: string) => parseEReceteInput(text)!.medicines;
const firstMed = (text: string) => medsOf(text)[0];

describe('sıklık ve talimat ayrı parantezlerde', () => {
  it.each([
    ['PAROL 500 MG (3x1) (Tok)', 3, 'after_meal'],
    ['PAROL 500 MG (Tok) (3x1)', 3, 'after_meal'],
    ['PAROL 500 MG (20 TABLET) (Günde 3x1.0) (AÇ KARNINA)', 3, 'empty_stomach'],
    ['PAROL 500 MG (günde 3 kez) (yemekten sonra)', 3, 'after_meal'],
    ['PAROL 500 MG (yemeklerden sonra) (günde 3 kez)', 3, 'after_meal'],
    ['PAROL 500 MG (sabah akşam) (tok)', 2, 'after_meal'],
    ['PAROL 500 MG (2x1) (gece yatarken)', 2, 'before_sleep'],
  ])('%s -> günde %i, %s', (line, frequency, instructions) => {
    const med = firstMed(line);
    expect(med).toMatchObject({ name: 'PAROL 500 MG', frequency, instructions });
    expect(med.needsDoseReview).toBeUndefined();
  });

  // Parantez içindeki rakam + ")" ya da " - " satır ayırıcısı sanılıp ilaç ikiye bölünüyordu.
  it.each([
    ['PAROL 500 MG (3 x 1) tok karnına'],
    ['PAROL 500 MG (3*1) Tok'],
    ['PAROL 500 MG (Gunde 3x1.0) TOK'],
    ['PAROL 500 MG (3x1 - Tok)'],
    ['PAROL 500 MG 3 x 1. Tok karnına'],
  ])('%s tek ilaç kalır', line => {
    expect(medsOf(line)).toHaveLength(1);
    expect(firstMed(line)).toMatchObject({
      name: 'PAROL 500 MG',
      frequency: 3,
      instructions: 'after_meal',
    });
  });

  it('parantezli dozdan sonra gelen numaralı ilaç yine ayrılır', () => {
    const meds = medsOf('1. PAROL 500 MG (3x1) 2. MAJEZIK 100 MG (2x1)');
    expect(meds.map(m => [m.name, m.frequency])).toEqual([
      ['PAROL 500 MG', 3],
      ['MAJEZIK 100 MG', 2],
    ]);
  });
});

describe('parantezsiz sıklık', () => {
  it.each([
    ['günde 3 kez', 3],
    ['günde 3 defa', 3],
    ['GÜNDE 3 KEZ', 3],
    ['GUNDE 3 DEFA', 3],
    ['günde 3 kere', 3],
    ['günde üç kez', 3],
    ['GÜNDE İKİ DEFA', 2],
    ['günde 5 kez', 5],
    ['günde 6 defa', 6],
    ['günde bir kez', 1],
    ['günde 3x1', 3],
    ['3×1', 3],
    ['3 * 1', 3],
    ['3 X 1', 3],
    ['1 tablet günde 3 kez', 3],
    ['günde 3 kez 1 tablet', 3],
    ['sabah akşam', 2],
    ['SABAH AKŞAM', 2],
    ['Sabah - Akşam', 2],
    ['sabah 08:00 akşam 20:00', 2],
    ['sabah 08.00, akşam 20.00', 2],
    ['sabah öğle akşam', 3],
    ['SABAH OGLE AKSAM', 3],
    ['sabah, öğle, akşam ve gece', 4],
    ['sabah gece', 2],
    ['sabah ve yatmadan önce', 2],
    ['akşam yatmadan önce', 1],
    ['8 saatte bir', 3],
    ['8 saatte 1', 3],
    ['8 SAATTE BİR', 3],
    ['her 12 saatte bir', 2],
    ['8 saatte bir defa', 3],
    ['sekiz saatte bir', 3],
    ['on iki saatte bir', 2],
    ['yirmi dört saatte bir', 1],
    ['6 saat arayla', 4],
    ['8 saat ara ile', 3],
  ])('PAROL 500 MG %s -> günde %i', (usage, frequency) => {
    const meds = medsOf(`PAROL 500 MG ${usage}`);
    expect(meds).toHaveLength(1);
    expect(meds[0]).toMatchObject({ name: 'PAROL 500 MG', frequency });
    expect(meds[0].needsDoseReview).toBeUndefined();
  });

  it('doz ile birlikte yazılan talimat da okunur', () => {
    expect(firstMed('PAROL 500 MG günde 3 kez tok karnına')).toMatchObject({
      name: 'PAROL 500 MG',
      frequency: 3,
      instructions: 'after_meal',
    });
    expect(firstMed('EUTHYROX 100 MCG aç karnına günde 1 kez')).toMatchObject({
      name: 'EUTHYROX 100 MCG',
      frequency: 1,
      instructions: 'empty_stomach',
    });
  });

  it('ayrık (NFD) Türkçe karakterle yapıştırılan metin de okunur', () => {
    expect(firstMed('PAROL 500 MG GÜNDE ÜÇ KEZ'.normalize('NFD')).frequency).toBe(3);
  });

  it.each([['3x1 aç veya tok'], ['(2x1) (aç/tok)'], ['sabah aç akşam tok']])(
    'çelişkili talimat ("%s") tahmin edilmez, boş kalır',
    usage => {
      expect(firstMed(`PAROL 500 MG ${usage}`).instructions).toBeUndefined();
    }
  );

  it('ilaç adındaki "GECE" talimat sayılmaz, adda kalır', () => {
    const med = firstMed('THERAFLU GECE 2x1');
    expect(med.name).toBe('THERAFLU GECE');
    expect(med.frequency).toBe(2);
    expect(med.instructions).toBeUndefined();
  });
});

describe('doz ilaç adının alt satırında', () => {
  it.each([
    ['3x1 Tok'],
    ['(3x1 Tok)'],
    ['(3x1) (Tok)'],
    ['3x1\nTok karnına'],
    ['Günde 3 kez tok karnına'],
    ['Kullanım: 3x1 Tok'],
    ['Kullanım Şekli : Günde 3 defa, tok'],
    ['1 tablet günde 3 kez tok'],
    ['Ağızdan 8 saatte bir, tok karnına'],
    ['- 3x1 tok'],
    ['1 KUTU\n3x1 Tok'],
    ['3x1 Tok\n5 gün'],
  ])('%j üstteki ilaca bağlanır', usage => {
    const meds = medsOf(`PAROL 500 MG TABLET\n${usage}`);
    expect(meds).toHaveLength(1);
    expect(meds[0]).toMatchObject({
      name: 'PAROL 500 MG TABLET',
      dosage: '500 MG',
      frequency: 3,
      instructions: 'after_meal',
    });
    expect(meds[0].needsDoseReview).toBeUndefined();
  });

  it('" - " ile ayrılan doz da ilaca bağlanır', () => {
    const meds = medsOf('PAROL 500 MG - 3x1 Tok');
    expect(meds).toHaveLength(1);
    expect(meds[0]).toMatchObject({ frequency: 3, instructions: 'after_meal' });
  });

  it('her doz kendi ilacına gider', () => {
    const meds = medsOf(
      [
        '1. PAROL 500 MG TABLET',
        '3x1 Tok',
        '2. EUTHYROX 50 MCG',
        'Günde 1 kez aç karnına',
        '3. MAJEZIK 100 MG',
        '12 saatte bir',
        'Geçmiş olsun.',
      ].join('\n')
    );
    expect(meds.map(m => [m.name, m.frequency, m.instructions])).toEqual([
      ['PAROL 500 MG TABLET', 3, 'after_meal'],
      ['EUTHYROX 50 MCG', 1, 'empty_stomach'],
      ['MAJEZIK 100 MG', 2, undefined],
    ]);
  });

  it('güç ve form ayrı satırdaysa ada karışmadan okunur', () => {
    const meds = medsOf('PAROL\n500 MG TABLET\n3x1');
    expect(meds).toHaveLength(1);
    expect(meds[0]).toMatchObject({ name: 'PAROL', dosage: '500 MG', frequency: 3 });
  });

  it('tedavi süresi ("5 gün") ilaç gücü sanılmaz', () => {
    expect(firstMed('MAJEZIK\n3x1 5 gün').dosage).toBe('1 tablet');
  });

  it('adlar ve dozlar ayrı bloklardaysa eşleştirme tahmin edilmez, ikisi de sorulur', () => {
    const meds = medsOf('PAROL 500 MG\nMAJEZIK 100 MG\n3x1\n2x1');
    expect(meds.map(m => m.name)).toEqual(['PAROL 500 MG', 'MAJEZIK 100 MG']);
    expect(meds.every(m => m.needsDoseReview)).toBe(true);
  });

  it.each([['SUREPOST 1 MG'], ['DOZYL 50 MG'], ['GUNEX 10 MG']])(
    'birim/süre kelimesine benzeyen ilaç adı (%s) üstteki ilaca yutulmaz',
    name => {
      const meds = medsOf(`PAROL 500 MG 3x1\n${name} 2x1`);
      expect(meds.map(m => [m.name, m.frequency])).toEqual([
        ['PAROL 500 MG', 3],
        [name, 2],
      ]);
    }
  );

  it('ilaç adı olmayan doz satırı kendi başına ilaç olmaz', () => {
    expect(medsOf('3x1 Tok')).toEqual([]);
  });
});

describe('günlük doz sayısı okunamıyorsa kullanıcıya sorulur', () => {
  it.each([
    ['PAROL 500 MG'],
    ['PAROL 500 MG (Tok)'],
    ['PAROL 500 MG\nKullanım: doktor tarifine göre'],
    ['PAROL 500 MG 1-0-1'],
    ['PAROL 500 MG günde 2-3 kez'],
    ['PAROL 500 MG günde 2-3'],
    ['PAROL 500 MG 2-3x1'],
    ['PAROL 500 MG 3x1-2'],
    ['PAROL 500 MG günde iki veya üç kez'],
    ['PAROL 500 MG 6-8 saatte bir'],
    ['PAROL 500 MG 6 - 8 saatte bir'],
    ['PAROL 500 MG günde en fazla 3 kez'],
    ['PAROL 500 MG 5 saatte bir'],
    ['PAROL 500 MG kırk sekiz saatte bir'],
    ['PAROL 500 MG günde 8 kez'],
    ['PAROL 500 MG günde 500 mg'],
    ['PAROL 500 MG (3x1) (2x1)'],
    ['PAROL 500 MG 3x1 5 gün sonra 1x1'],
    ['PAROL 500 MG sabah 1x1 akşam 1x1'],
  ])('%j işaretlenir', text => {
    const med = firstMed(text);
    expect(med.name).toMatch(/^PAROL 500 MG/);
    expect(med.needsDoseReview).toBe(true);
    expect(med.doseReviewNote).toContain('günlük doz sayısı');
  });

  // Uygulama bu alanı "günde kaç kez" diye okur; haftalık ilaç her güne alarm kurmamalı.
  it.each([
    ['METOTREKSAT 2.5 MG haftada bir'],
    ['METOTREKSAT 2.5 MG (Haftada 1x1.0)'],
    ['METOTREKSAT 2.5 MG haftada 3 kez'],
    ['METOTREKSAT 2.5 MG gün aşırı 1x1'],
    ['METOTREKSAT 2.5 MG 3 günde bir'],
    ['METOTREKSAT 2.5 MG iki günde bir'],
    ['METOTREKSAT 2.5 MG ayda bir'],
  ])('%s: her gün alınmayan ilaç işaretlenir', text => {
    const med = firstMed(text);
    expect(med.name).toBe('METOTREKSAT 2.5 MG');
    expect(med.needsDoseReview).toBe(true);
    expect(med.doseReviewNote).toContain('her gün');
  });

  it('SGK "1 Günde 3 x 1.0" yazımı günlüktür', () => {
    const med = firstMed('PAROL 500 MG (1 Günde 3 x 1.0)');
    expect(med.frequency).toBe(3);
    expect(med.needsDoseReview).toBeUndefined();
  });
});

describe('ambalaj bilgisi doz sayılmaz', () => {
  it.each([
    ['BEPANTHOL (40 G TUP)'],
    ['PAROL 500 MG (10 TABLET)'],
    ['PAROL 500 MG (2x10 TABLET)'],
    ['STERIL GAZLI BEZ (5x5 CM)'],
  ])('%s -> doz okunmaz, sorulur', line => {
    const med = firstMed(line);
    expect(med.frequency).toBe(1);
    expect(med.dosageAmount).toBe('1');
    expect(med.needsDoseReview).toBe(true);
  });

  it.each([
    ['PAROL 500 MG (2x10 TABLET) (3x1)'],
    ['PAROL 500 MG (3x1) (2x10 TABLET)'],
    ['PAROL 500 MG (10 TABLET) günde 3 kez'],
    ['PAROL 500 MG (3x1) (10 TABLET)'],
    ['VOLTAREN 75 MG (5x3 ML AMPUL) (3x1)'],
  ])('%s -> yalnız doz okunur', line => {
    const med = firstMed(line);
    expect(med.frequency).toBe(3);
    expect(med.dosageAmount).toBe('1');
    expect(med.needsDoseReview).toBeUndefined();
  });
});

describe('tek seferlik miktar sessizce 1 olmaz', () => {
  it.each([
    ['PAROL 500 MG günde 3 kez 2 tablet', '2 tablet'],
    ['PAROL 500 MG 2 tablet günde 3 kez', '2 tablet'],
    ['PAROL 500 MG günde 3 kez yarım tablet', 'yarım tablet'],
    ['CALPOL SURUP günde 3 kez 10 ml', '10 ml'],
    ['CALPOL SURUP\n10 ml günde 3 kez', '10 ml'],
  ])('%s: miktar sorulur', (line, amount) => {
    const med = firstMed(line);
    expect(med.frequency).toBe(3);
    expect(med.needsDoseReview).toBe(true);
    expect(med.doseReviewNote).toContain(amount);
  });

  it.each([
    ['PAROL 500 MG sabah 1 akşam 2', 'akşam 2'],
    ['PAROL 500 MG 2 sabah 1 akşam', '2 sabah'],
  ])('%s: vakte göre değişen miktar sorulur', (line, amount) => {
    const med = firstMed(line);
    expect(med).toMatchObject({ name: 'PAROL 500 MG', frequency: 2, needsDoseReview: true });
    expect(med.doseReviewNote).toContain(amount);
  });

  it.each([
    ['CALPOL SURUP günde 3 kez 5 ml'],
    ['CALPOL SURUP günde 3 kez 1 ölçek'],
    ['VIGAMOX GOZ DAMLASI günde 3 kez 2 damla'],
  ])('%s: kaydedilen miktarla aynıysa sorulmaz', line => {
    expect(firstMed(line).needsDoseReview).toBeUndefined();
  });

  it.each([
    ['PAROL 500 MG 2x1/2', '0.5'],
    ['PAROL 500 MG 2x1,5', '1.5'],
    ['PAROL 500 MG 2x1,5 gün', '1'],
    ['PAROL 500 MG 2x1, 5 gün', '1'],
  ])('%s -> adet %s', (line, dosageAmount) => {
    expect(firstMed(line)).toMatchObject({ frequency: 2, dosageAmount });
  });
});
