import { formatSymptomValue } from '../../utils/symptomLogDisplay';
import type { SymptomLog } from '../../stores/symptomStore';

const value = (log: Partial<SymptomLog>, language: 'tr' | 'en' = 'tr') =>
  formatSymptomValue({ id: '1', timestamp: '', type: 'other', ...log }, language);

describe('formatSymptomValue', () => {
  it('ölçülmeyen nabzı yazmaz', () => {
    expect(value({ type: 'blood_pressure', systolic: 134, diastolic: 86 })).toBe('134/86 mmHg');
  });

  it('nabzı dilin birimiyle yazar', () => {
    expect(value({ type: 'heart_rate', pulse: 64 })).toBe('64 atım/dk');
    expect(value({ type: 'heart_rate', pulse: 64 }, 'en')).toBe('64 bpm');
  });

  it('ondalığı dile göre yazar', () => {
    expect(value({ type: 'blood_sugar', glucose: 98.5 })).toBe('98,5 mg/dL');
    expect(value({ type: 'blood_sugar', glucose: 98.5 }, 'en')).toBe('98.5 mg/dL');
  });

  it('eski sürümde değersiz kaydedilen ölçümü uydurmadan "-" ile gösterir', () => {
    expect(value({ type: 'blood_pressure' })).toBe('-/- mmHg');
    expect(value({ type: 'blood_sugar' })).toBe('- mg/dL');
    expect(value({ type: 'heart_rate' })).toBe('- atım/dk');
  });

  it('şiddeti olmayan belirtiye şiddet uydurmaz', () => {
    expect(value({ type: 'nausea', severity: 'severe' }, 'en')).toBe('Severe');
    expect(value({ type: 'nausea' })).toBe('-');
  });
});
