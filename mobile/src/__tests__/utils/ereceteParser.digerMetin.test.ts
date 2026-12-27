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
