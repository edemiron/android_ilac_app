/**
 * e-recete ayristirici — klinik regresyonlar (bagimsiz inceleme bulgulari).
 *
 * 1) "SABAH ACLIK / ACLIKTA" aç karnına ilaçta (levotiroksin) 'Tok'a düşüyordu.
 * 2) Parantez kapısı katlanmamış metne bakıyordu: "(SABAH OGLE AKSAM)" ve "(2×1)" elenip sıklık 1 kalıyordu.
 * 3) NxM'deki M (tek seferdeki adet) atılıyordu: "1x2" -> "1x1" / dosageAmount '1'.
 */

import { parseDosageInstruction, parseEReceteInput } from '../../utils/ereceteParser';

const firstMed = (sms: string) => {
  const data = parseEReceteInput(sms);
  expect(data).not.toBeNull();
  expect(data!.medicines.length).toBeGreaterThan(0);
  return data!.medicines[0];
};

describe('aç karnı tespiti — parseDosageInstruction', () => {
  it.each([
    ['SABAH ACLIK'],
    ['SABAH AÇLIK'],
    ['SABAH AÇLIKTA'],
    ['sabah aclikta 1 tablet'],
    ['AC KARNINA'],
    ['AÇ KARNINA 1x1'],
    ['aç'],
    ['AC'],
    ['sabah acken'],
  ])('"%s" -> empty_stomach', text => {
    expect(parseDosageInstruction(text).instructions).toBe('empty_stomach');
  });

  it.each([['ACIKLAMA'], ['ACIKLAMA YOK 1x1'], ['ACIL DURUMDA'], ['acik kutu'], ['AÇIKLAMA']])(
    '"%s" -> empty_stomach OLMAMALI',
    text => {
      expect(parseDosageInstruction(text).instructions).not.toBe('empty_stomach');
    }
  );
});

describe('aç karnı — parseEReceteInput uçtan uca (levotiroksin)', () => {
  it.each([
    ['1 ADET EUTHYROX 100 MCG (SABAH ACLIK)'],
    ['1 ADET EUTHYROX 100 MCG (SABAH AÇLIK)'],
    ['1 ADET EUTHYROX 100 MCG (SABAH AÇLIKTA)'],
    ['1 ADET EUTHYROX 100 MCG (AC KARNINA)'],
    ['1 ADET EUTHYROX 100 MCG (1x1 AÇ)'],
  ])('%s -> empty_stomach', sms => {
    expect(firstMed(sms).instructions).toBe('empty_stomach');
  });

  it('"ACIKLAMA" içeren parantez aç karnı SAYILMAZ', () => {
    expect(firstMed('1 ADET PAROL 500 MG (1x1 ACIKLAMA)').instructions).not.toBe('empty_stomach');
  });
});

describe('sıklık — parantez kapısı katlanmış metin kullanır', () => {
  it.each([
    ['1 ADET PAROL 500 MG (SABAH OGLE AKSAM)', 3],
    ['1 ADET PAROL 500 MG (SABAH ÖĞLE AKŞAM)', 3],
    ['1 ADET PAROL 500 MG (Sabah Öğle Akşam)', 3],
    ['1 ADET PAROL 500 MG (SABAH AKSAM)', 2],
    ['1 ADET PAROL 500 MG (OGLE AKSAM)', 2],
    ['1 ADET PAROL 500 MG (2×1)', 2],
    ['1 ADET PAROL 500 MG (3x1)', 3],
    ['1 ADET PAROL 500 MG (3*1)', 3],
    ['1 ADET PAROL 2×1', 2],
    ['1 ADET PAROL 3×1 TOK', 3],
    ['1 ADET PAROL 3x1 TOK', 3],
  ])('%s -> frekans %i', (sms, freq) => {
    expect(firstMed(sms).frequency).toBe(freq);
  });

  it('"×" ile yazılan parantezsiz NxM ilaç adından ayrılır', () => {
    const med = firstMed('1 ADET PAROL 2×1');
    expect(med.name).toBe('PAROL');
  });

  it('ambalaj parantezi kullanım talimatı sayılmaz', () => {
    expect(firstMed('1 ADET BEPANTHOL (40 G TUP)').frequency).toBe(1);
  });
});

describe('NxM — M (tek seferdeki adet) korunur', () => {
  it.each([
    ['1x2', 1, '2', '1x2 Tok'],
    ['2x1', 2, '1', '2x1 Tok'],
    ['3x2 Tok', 3, '2', '3x2 Tok'],
    ['Günde 1x1.0', 1, '1', '1x1 Tok'],
    ['Günde 1x1.5', 1, '1.5', '1x1.5 Tok'],
    ['2x0.5', 2, '0.5', '2x0.5 Tok'],
    ['2×2', 2, '2', '2x2 Tok'],
  ])('parseDosageInstruction("%s")', (text, freq, amount, dosageText) => {
    const r = parseDosageInstruction(text);
    expect(r.frequency).toBe(freq);
    expect(r.dosageAmount).toBe(amount);
    expect(r.dosageText).toBe(dosageText);
  });

  it.each([
    ['1x0'],
    ['2x0.0'],
    ['2x11'],
    ['2x500'],
    ['12x1'], // N geçersiz: M de güvenilmez
    ['0x2'],
    ['günde 3 kez'], // NxM yok
  ])('"%s" geçersiz/yok -> adet tanımsız, dozaj metni 1', text => {
    const r = parseDosageInstruction(text);
    expect(r.dosageAmount).toBeUndefined();
    expect(r.dosageText).toMatch(/^\dx1 /);
  });

  it('parseEReceteInput: "1x2" reçetesi dozda 2 adet olarak kaydedilir', () => {
    const med = firstMed('1 ADET MAJEZIK (1x2)');
    expect(med.frequency).toBe(1);
    expect(med.dosageAmount).toBe('2');
    expect(med.dosage).toBe('2 tablet');
  });

  it('parantezsiz "PAROL 500 MG 3x2 Tok" -> frekans 3, adet 2, güç 500 mg korunur', () => {
    const med = firstMed('1 ADET PAROL 500 MG 3x2 Tok');
    expect(med.frequency).toBe(3);
    expect(med.dosageAmount).toBe('2');
    expect(med.dosage).toBe('500 MG');
  });

  it('M=1 veya NxM yok: eski davranış (dosageAmount 1)', () => {
    expect(firstMed('1 ADET MAJEZIK (1x1)').dosageAmount).toBe('1');
    expect(firstMed('1 ADET MAJEZIK (Günde 1x1.0)').dosageAmount).toBe('1');
    expect(firstMed('1 ADET MAJEZIK').dosageAmount).toBe('1');
  });

  it('M aşırı/sıfır ise yok sayılır (adet 1)', () => {
    expect(firstMed('1 ADET MAJEZIK (2x0)').dosageAmount).toBe('1');
    expect(firstMed('1 ADET MAJEZIK (2x99)').dosageAmount).toBe('1');
  });
});
