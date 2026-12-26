/**
 * ereceteParser — kullanım talimatı yalnız reçetede yazıyorsa kaydedilir.
 *
 * Eskiden talimatsız ilaca önce "1x1 Tok" metni ekleniyor, sonra ilaç adına göre klinik
 * tahmin yapılıyordu; hasta hekimin yazmadığı "tok karnına" talimatını görüyordu.
 */
import { parseDosageInstruction, parseEReceteInput } from '../../utils/ereceteParser';

const firstMed = (sms: string) => parseEReceteInput(sms)!.medicines[0];

describe('parseDosageInstruction — talimat yazmıyorsa boş kalır', () => {
  it.each([
    ['2x1'],
    ['Gunde 1x1.0'],
    ['Günde 3 defa'],
    ['sabah akşam'],
    ['sabah gece'], // iki ayrı saat; "yatmadan önce" talimatı değil
    ['ACIKLAMA YOK 2x1'],
    ['1x1 bol su ile birlikte'],
  ])('"%s" -> talimat yok', text => {
    expect(parseDosageInstruction(text).instructions).toBeUndefined();
  });

  it('dosageText talimatsız metinde yalnız dozu yazar', () => {
    expect(parseDosageInstruction('2x1').dosageText).toBe('2x1');
    expect(parseDosageInstruction('2x1 yemekle').dosageText).toBe('2x1 Yemekle');
  });
});

describe('parseEReceteInput — talimatsız ilaç', () => {
  it.each([
    ['PAROL 500 MG TABLET (Gunde 1x1.0)'],
    ['MAJEZIK 100 MG TABLET (2x1)'],
    ['AUGMENTIN BID 1000 MG (2x1)'],
    ['BETMIGA 50 MG TABLET (Gunde 1x1.0)'],
    ['LANSOR 30 MG KAPSUL (1x1)'],
    ['EUTHYROX 100 MCG (1x1)'],
    ['BILINMEYENILAC 10 MG TABLET (1x1)'],
    ['BILINMEYENILAC 10 MG TABLET'],
    ['KETOKONAZOL 200 MG TABLET (1x1)'], // adın içinde "tok" geçer
    ['NIZORAL (KETOKONAZOL) 200 MG'],
    ['BENZAC AC %5 JEL (1x1)'], // adın içinde "AC" geçer
  ])('%s -> talimat yok', line => {
    expect(firstMed(`1 ADET ${line}`).instructions).toBeUndefined();
  });
});

describe('parseEReceteInput — reçetede yazan talimat korunur', () => {
  it.each([
    ['PAROL 500 MG TABLET (3x1 Tok)', 'after_meal'],
    ['PAROL 500 MG TABLET (2x1 TOK KARNINA)', 'after_meal'],
    ['PAROL 500 MG TABLET 2x1 Tok', 'after_meal'],
    ['PAROL 500 MG TABLET tok karnına', 'after_meal'],
    ['PAROL 500 MG TABLET (3x1) tok', 'after_meal'],
    ['PAROL 500 MG TABLET (yemekten sonra)', 'after_meal'],
    ['PAROL 500 MG TABLET (3x1) (yemekten sonra)', 'after_meal'],
    ['EUTHYROX 100 MCG 1x1 aç karnına', 'empty_stomach'],
    ['EUTHYROX 100 MCG aç karnına', 'empty_stomach'],
  ])('%s -> %s', (line, expected) => {
    expect(firstMed(`1 ADET ${line}`).instructions).toBe(expected);
  });

  it.each([
    ['LANSOR 30 MG KAPSUL (1x1 Yemekten sonra)', 'after_meal'],
    ['PAROL 500 MG TABLET (1x1 yatmadan önce)', 'before_sleep'],
  ])('ilaç sınıfına göre tahmin, yazılı talimatı ezmez: %s -> %s', (line, expected) => {
    expect(firstMed(`1 ADET ${line}`).instructions).toBe(expected);
  });

  it('talimat doz parantezinin dışındayken günlük doz sayısı kaybolmaz', () => {
    expect(firstMed('1 ADET PAROL 500 MG TABLET (3x1) (yemekten sonra)').frequency).toBe(3);
  });
});
