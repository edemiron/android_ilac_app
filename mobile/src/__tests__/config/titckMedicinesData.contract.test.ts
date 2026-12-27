/**
 * Gömülü TİTCK veri tabanının sözleşmesi.
 *
 * Veri `node scripts/importTITCK.js --download` ile üretilir, elle düzenlenmez.
 * Barkod ve ad araması gerçek servislerle ve gerçek veriyle denenir.
 */

import type { GlobalMedicine, MedicineAutocompleteResult } from '../../types';
import { deduceMedicineDetails } from '../../utils/clinicalMedicineDeduction';
import { searchTITCKAutocomplete, searchTITCKCache } from '../../services/turkishMedicineService';

const { detectForm, extractDosage } = require('../../../scripts/generateTITCKData');

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn().mockResolvedValue(null),
}));

interface TitckRecord {
  barcode: string;
  name: string;
  atcCode?: string;
  dosage?: string;
  form: string;
  status: string;
}

const medicines: Record<string, TitckRecord> = require('../../assets/data/titck_medicines.json');
const records = Object.values(medicines);

/** Ekrandaki kancaların yaptığı gibi: arama sonucundan ilaç ekleme formuna */
const deduceFrom = (item: Partial<GlobalMedicine> | MedicineAutocompleteResult) => {
  const { form, dosage } = deduceMedicineDetails({
    name: item.name,
    rawDosage: item.dosage,
    titckForm: item.form,
    atcCode: item.atcCode,
    genericName: item.genericName,
    fromCatalogue: item.fromCatalogue,
  });
  return { form, dosage };
};

describe('titck_medicines.json', () => {
  it('aktif ve pasif ürünlerin ikisini de taşır', () => {
    expect(records.filter(m => m.status === 'Aktif').length).toBeGreaterThan(7900);
    expect(records.filter(m => m.status === 'Pasif').length).toBeGreaterThan(10200);
    expect(records.filter(m => !['Aktif', 'Pasif'].includes(m.status))).toEqual([]);
  });

  it('anahtar ile barkod aynıdır', () => {
    expect(Object.entries(medicines).filter(([key, m]) => key !== m.barcode)).toEqual([]);
  });

  it('doz ve form dönüştürücünün bugünkü kurallarıyla üretilmiştir', () => {
    const stale = records.filter(
      m =>
        (m.dosage ?? '') !== extractDosage(m.name, m.atcCode) ||
        m.form !== detectForm(m.name, m.atcCode)
    );
    expect(stale.map(m => m.name)).toEqual([]);
  });

  it('Ağustos 2026 sonrasında eklenen ilacı karekoddan tanır', async () => {
    await expect(searchTITCKCache('010868076009290721SERI123')).resolves.toMatchObject({
      name: 'EMPAVERA MET 5 MG/1000 MG FILM KAPLI TABLET (60 ADET)',
      dosage: '5 MG/1000 MG',
      form: 'tablet',
    });
  });

  it('yeni ilacı ad aramasında önerir', async () => {
    const names = (await searchTITCKAutocomplete('empavera met')).map(r => r.name);
    expect(names).toContain('EMPAVERA MET 5 MG/1000 MG FILM KAPLI TABLET (60 ADET)');
  });

  it.each([
    ['midax', '%1', 'drops'],
    ['deposilin 1.200', '1.200.000 IU', 'injection'],
    ['cardofix plus 10/160/25', '10/160/25 MG', 'tablet'],
    ['a-ferin plus 1 mg', '1 MG + 15 MG + 160 MG/5 ML', 'syrup'],
    ['sinmont 4 mg', '4 MG', 'tablet'],
  ])('aramadan ilaç ekleme formuna doğru doz ve form gider: %s', async (query, dosage, form) => {
    const [item] = await searchTITCKAutocomplete(query);
    expect(deduceFrom(item)).toEqual({ dosage, form });
  });

  it('iğne ucunun kalınlığı ne aramada ne barkodda doz olur', async () => {
    const needle = records.find(m => m.name === 'NOVOFINE 31G 6MM IGNE UCU')!;
    const [fromSearch] = await searchTITCKAutocomplete(needle.name);
    const fromBarcode = await searchTITCKCache(needle.barcode);

    expect(deduceFrom(fromSearch)).toEqual({ form: 'other', dosage: '1 doz' });
    expect(deduceFrom(fromBarcode!)).toEqual({ form: 'other', dosage: '1 doz' });
  });

  it('hiçbir metinde satır sonu ya da "NULL" yoktur', () => {
    const dirty = records.filter(m =>
      Object.values(m).some(value => /[\r\n]|\s{2}|^null$/i.test(value))
    );
    expect(dirty.map(m => m.name)).toEqual([]);
  });
});
