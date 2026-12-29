/**
 * İlacın çizileceği biçim: kayıtlı biçim her zaman kazanır, yoksa doz ve stok birimi
 * metnindeki açık sözcüğe bakılır, hiçbiri yoksa `null` döner (genel ilaç çizilir).
 */
import { resolveMedicineForm } from '../../domain/medicineForm';
import type { Medicine } from '../../types';

const medicine = (
  patch: Partial<Pick<Medicine, 'form' | 'dosage' | 'stockUnit'>>
): Pick<Medicine, 'form' | 'dosage' | 'stockUnit'> => ({ dosage: '', ...patch });

describe('resolveMedicineForm', () => {
  it('kayıtlı biçim, metin başka bir şey söylese de kazanır', () => {
    expect(resolveMedicineForm(medicine({ form: 'injection', dosage: '1 tablet' }))).toBe(
      'injection'
    );
  });

  it('doz metnindeki açık sözcükten biçimi çıkarır', () => {
    expect(resolveMedicineForm(medicine({ dosage: '1 Tablet' }))).toBe('tablet');
    expect(resolveMedicineForm(medicine({ dosage: '2 damla' }))).toBe('drops');
    expect(resolveMedicineForm(medicine({ dosage: '1 ölçek toz' }))).toBe('powder');
  });

  it('doz metni yetmezse stok birimine bakar', () => {
    expect(resolveMedicineForm(medicine({ dosage: '500 mg', stockUnit: 'kapsül' }))).toBe(
      'capsule'
    );
  });

  it('Türkçe harfleri katlayarak eşleştirir', () => {
    expect(resolveMedicineForm(medicine({ dosage: '5 ml ŞURUP' }))).toBe('syrup');
    expect(resolveMedicineForm(medicine({ dosage: '1 İĞNE' }))).toBe('injection');
  });

  it('sıra önemli: jel kapsül kapsüldür, ml damla damladır', () => {
    expect(resolveMedicineForm(medicine({ dosage: '1 jel kapsül' }))).toBe('capsule');
    expect(resolveMedicineForm(medicine({ dosage: '10 ml damla' }))).toBe('drops');
  });

  it('bilinmeyen metinde ve boş alanlarda null döner', () => {
    expect(resolveMedicineForm(medicine({ dosage: '500 mg' }))).toBeNull();
    expect(resolveMedicineForm({ dosage: undefined as never })).toBeNull();
  });
});
