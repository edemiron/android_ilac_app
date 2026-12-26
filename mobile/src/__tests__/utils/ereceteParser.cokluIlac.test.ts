/**
 * ereceteParser — aynı satırda yazan ilaçların hiçbiri kaybolmaz.
 *
 * Eskiden ilk dozdan sonraki her şey o ilacın kullanım bilgisi sayılıyordu:
 * "PAROL 500 MG 3x1, MAJEZIK 100 MG 3x1" yalnız Parol'ü veriyor, "2. İBURAMIN" gibi Türkçe
 * harfle başlayan ad ise bir önceki ilacın adına yapışıyordu.
 */
import { parseEReceteInput } from '../../utils/ereceteParser';

const medsOf = (text: string) => parseEReceteInput(text)!.medicines;
const summary = (text: string) => medsOf(text).map(m => [m.name, m.frequency]);

describe('adı ve gücü yazan ikinci ilaç ayrılır', () => {
  it.each([
    ['PAROL 500 MG 3x1, MAJEZIK 100 MG 3x1', 3],
    ['PAROL 500 MG 3x1, MAJEZIK 100 MG 2x1', 2],
    ['PAROL 500 MG (3x1), MAJEZIK 100 MG (2x1)', 2],
    ['PAROL 500 MG (3x1) MAJEZIK 100 MG (2x1)', 2],
    ['PAROL 500 MG 3x1 MAJEZIK 100 MG 2x1', 2],
    ['PAROL 500 MG 3x1 + MAJEZIK 100 MG 2x1', 2],
    ['PAROL 500 MG 3x1 ve MAJEZIK 100 MG 2x1', 2],
    ['1.PAROL 500 MG 3x1 2.MAJEZIK 100 MG 2x1', 2],
    ['1 ADET PAROL 500 MG (3x1) 1 ADET MAJEZIK 100 MG (2x1)', 2],
    ['PAROL 500 MG günde 3 kez tok karnına, MAJEZIK 100 MG 12 saatte bir', 2],
    ['PAROL 500 MG 3x1 bol su ile MAJEZIK 100 MG 2x1', 2],
    ['PAROL 500 MG 3 x 1. MAJEZIK 100 MG 2x1', 2],
    ['PAROL 500 MG (günde 3) MAJEZIK 100 MG (2x1)', 2],
  ])('%s', (text, second) => {
    expect(summary(text)).toEqual([
      ['PAROL 500 MG', 3],
      ['MAJEZIK 100 MG', second],
    ]);
    expect(medsOf(text).some(m => m.needsDoseReview)).toBe(false);
  });

  it('numaralı listede Türkçe harfle başlayan ad da ayrılır', () => {
    expect(
      summary(
        '1. PAROL 500 MG (3x1) 2. İBURAMIN 200 MG (3x1) 3) ÇİNKO 15 MG 1x1 4- ŞURUPSEL 5 MG 2x1'
      )
    ).toEqual([
      ['PAROL 500 MG', 3],
      ['İBURAMIN 200 MG', 3],
      ['ÇİNKO 15 MG', 1],
      ['ŞURUPSEL 5 MG', 2],
    ]);
  });

  it('üç ilaç, her biri kendi talimatıyla', () => {
    const meds = medsOf('PAROL 500 MG 3x1 tok, EUTHYROX 50 MCG 1x1 aç karnına, MAJEZIK 100 MG 2x1');
    expect(meds.map(m => [m.name, m.frequency, m.instructions])).toEqual([
      ['PAROL 500 MG', 3, 'after_meal'],
      ['EUTHYROX 50 MCG', 1, 'empty_stomach'],
      ['MAJEZIK 100 MG', 2, undefined],
    ]);
  });

  it('ondalık virgüllü güç adı bölmez; yalnız haftalık ilaç sorulur', () => {
    const meds = medsOf('PAROL 500 MG 3x1, METOTREKSAT 2,5 MG haftada bir');
    expect(meds.map(m => [m.name, m.needsDoseReview ?? false])).toEqual([
      ['PAROL 500 MG', false],
      ['METOTREKSAT 2,5 MG', true],
    ]);
  });

  it('dozu yazmayan ikinci ilaç kaybolmaz, dozu sorulur', () => {
    const meds = medsOf('PAROL 500 MG 3x1, MAJEZIK 100 MG');
    expect(meds.map(m => [m.name, m.needsDoseReview ?? false])).toEqual([
      ['PAROL 500 MG', false],
      ['MAJEZIK 100 MG', true],
    ]);
  });

  it('ilk ilacın yalnız talimatı yazıyorsa ikincinin dozu ona geçmez', () => {
    const [parol, majezik] = medsOf('PAROL 500 MG (Tok), MAJEZIK 100 MG (3x1)');
    expect(parol).toMatchObject({
      name: 'PAROL 500 MG',
      instructions: 'after_meal',
      needsDoseReview: true,
    });
    expect(majezik).toMatchObject({ name: 'MAJEZIK 100 MG', frequency: 3 });
    expect(majezik.instructions).toBeUndefined();
  });

  it('tek başına yazan "aç" önceki ilacın talimatıdır, sonraki ilacın adına yapışmaz', () => {
    const meds = medsOf('LANSOR 30 MG 1x1 aç EUTHYROX 50 MCG 1x1 tok');
    expect(meds.map(m => [m.name, m.instructions])).toEqual([
      ['LANSOR 30 MG', 'empty_stomach'],
      ['EUTHYROX 50 MCG', 'after_meal'],
    ]);
  });

  it('alt satırdaki doz satırın SON ilacına bağlanır', () => {
    const meds = medsOf('PAROL 500 MG 3x1, MAJEZIK 100 MG\n2x1 Tok');
    expect(meds.map(m => [m.name, m.frequency, m.instructions])).toEqual([
      ['PAROL 500 MG', 3, undefined],
      ['MAJEZIK 100 MG', 2, 'after_meal'],
    ]);
  });
});

describe('gücü yazmayan ikinci ad kesin değildir: ikisi de listelenir ve sorulur', () => {
  it.each([
    ['PAROL 3x1, MAJEZIK 3x1'],
    ['PAROL (3x1) MAJEZIK (3x1)'],
    ['PAROL 3x1 tok MAJEZIK 2x1'],
    ['PAROL 3x1, MAJEZIK'],
  ])('%s', text => {
    const meds = medsOf(text);
    expect(meds.map(m => m.name)).toEqual(['PAROL', 'MAJEZIK']);
    expect(meds[0].frequency).toBe(3);
    expect(meds.every(m => m.needsDoseReview)).toBe(true);
    expect(meds[0].doseReviewNote).toContain('birden fazla ilaç');
  });

  it('ayırıcısız yazılan, dozu olmayan ikinci ilaç kaybolmaz', () => {
    const meds = medsOf('PAROL 500 MG 3x1 MAJEZIK 100 MG');
    expect(meds.map(m => m.name)).toEqual(['PAROL 500 MG', 'MAJEZIK 100 MG']);
    expect(meds.every(m => m.needsDoseReview)).toBe(true);
  });

  it('tanınmayan sözcükle azaltılan doz sessizce kabul edilmez', () => {
    const [prednol] = medsOf('PREDNOL 16 MG 3x1, takiben 1x1');
    expect(prednol).toMatchObject({ name: 'PREDNOL 16 MG', needsDoseReview: true });
  });

  it('liste numarası ayrı ilaç olduğunu kesinleştirir', () => {
    const meds = medsOf('1.PAROL 3x1 2.İBURAMIN 2x1');
    expect(meds.map(m => [m.name, m.frequency, m.needsDoseReview ?? false])).toEqual([
      ['PAROL', 3, false],
      ['İBURAMIN', 2, false],
    ]);
  });
});

describe('kullanım cümlesi ikinci ilaç sanılmaz', () => {
  it.each([
    ['PAROL 500 MG 3x1, bol su ile'],
    ['PAROL 500 MG 3x1, 5 gün'],
    ['PAROL 500 MG 3x1, açıklama yok'],
    ['PAROL 500 MG 3x1 toplam 1500 mg'],
    ['PAROL 500 MG 3x1 yemekten sonra bol su ile alınız'],
    ['PAROL 500 MG 3x1 kahvaltıdan 30 dk önce'],
    ['PAROL 500 MG günde 3 kez, her seferinde 1 tablet'],
    ['PAROL 500 MG günde 3 kez, düzenli olarak 8 saatte bir'],
    ['PAROL 3x1 500 MG TABLET'],
    ['PAROL (3x1) 500 MG FILM KAPLI TABLET (20 TABLET)'],
    ['PAROL 500 MG sabah 1 tablet, öğle 1 tablet, akşam 1 tablet'],
    ['VIGAMOX GOZ DAMLASI sağ göze günde 3 kez, sol göze günde 3 kez'],
  ])('%s tek ilaçtır, günde 3', text => {
    const meds = medsOf(text);
    expect(meds).toHaveLength(1);
    expect(meds[0].frequency).toBe(3);
    expect(meds[0].needsDoseReview).toBeUndefined();
  });

  it.each([
    ['PAROL 500 MG 3x1, gerekirse 4x1'],
    ['PAROL 500 MG 3x1, ağrı olursa 1x1'],
    ['PAROL 500 MG 3x1 gargara yapılacak 2x1'],
  ])('%s tek ilaç kalır, çelişki sorulur', text => {
    const meds = medsOf(text);
    expect(meds.map(m => m.name)).toEqual(['PAROL 500 MG']);
    expect(meds[0].needsDoseReview).toBe(true);
  });

  it('tek ilacın etken maddeleri ("A 500 MG, B 65 MG 3x1") ayrılmaz', () => {
    expect(medsOf('PARASETAMOL 500 MG, KAFEIN 65 MG TABLET 3x1')).toHaveLength(1);
    expect(medsOf('NIMES COMBO 100 MG/ 8 MG 14 TABLET (Gunde 3x1.0)')).toHaveLength(1);
  });
});

it('uzun açıklama metni ayrıştırmayı kilitlemez', () => {
  const start = Date.now();
  const meds = medsOf(`PAROL 500 MG 3x1 ${'açıklama kelime '.repeat(4000)}`);
  expect(meds.map(m => m.name)).toEqual(['PAROL 500 MG']);
  expect(Date.now() - start).toBeLessThan(500);
});
