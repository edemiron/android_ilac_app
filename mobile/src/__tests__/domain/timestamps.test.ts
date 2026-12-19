import { Timestamp } from 'firebase/firestore';
import { toIsoString } from '../../domain/timestamps';

describe('toIsoString', () => {
  it('bos / taninmayan degerler icin undefined', () => {
    expect(toIsoString(undefined)).toBeUndefined();
    expect(toIsoString(null)).toBeUndefined();
    expect(toIsoString('')).toBeUndefined();
    expect(toIsoString(42)).toBeUndefined();
    expect(toIsoString({})).toBeUndefined();
    expect(toIsoString({ seconds: 'x' })).toBeUndefined();
  });

  it('string ve Date oldugu gibi / ISO olarak doner; gecersiz Date patlamaz', () => {
    expect(toIsoString('2026-12-19T08:05:01.000Z')).toBe('2026-12-19T08:05:01.000Z');
    expect(toIsoString(new Date(Date.UTC(2026, 11, 19)))).toBe('2026-12-19T00:00:00.000Z');
    expect(toIsoString(new Date('gecersiz'))).toBeUndefined();
  });

  it('Firestore Timestamp sinifi toDate() ile cevrilir', () => {
    const ts = Timestamp.fromMillis(1766131501123);
    expect(toIsoString(ts)).toBe(new Date(1766131501123).toISOString());
  });

  it('ASIL REGRESYON: JSON-Timestamp, Timestamp.toDate() ile BIREBIR ayni dizgiyi verir (nanosaniye dahil)', () => {
    // Eski kod `nanoseconds`i yok sayip milisaniyeyi atiyordu; yerel kayit ile
    // bulut dokumani farkli gorunup bakici dokumani yeniden yaziliyordu.
    const ts = Timestamp.fromMillis(1766131501123);
    const json = ts.toJSON();
    expect(json.nanoseconds).toBe(123_000_000);
    expect(toIsoString({ seconds: json.seconds, nanoseconds: json.nanoseconds })).toBe(
      toIsoString(ts)
    );
    // Milisaniyeden ince kisim kirpilir (Timestamp.toDate() ile ayni).
    expect(toIsoString({ seconds: 1766131501, nanoseconds: 123_999_999 })).toBe(
      new Timestamp(1766131501, 123_999_999).toDate().toISOString()
    );
  });

  it('nanoseconds yoksa 0 sayilir; Admin SDK (_seconds/_nanoseconds) bicimi de cevrilir', () => {
    expect(toIsoString({ seconds: 1766131501 })).toBe('2025-12-19T08:05:01.000Z');
    expect(toIsoString({ _seconds: 1766131501, _nanoseconds: 500_000_000 })).toBe(
      '2025-12-19T08:05:01.500Z'
    );
  });
});
