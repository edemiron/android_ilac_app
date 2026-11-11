/**
 * decideCloudWrite — "sadece degiseni yaz" ve "bayat cihaz ezmesin".
 * Gerekce: src/services/cloudWriteDecision.ts dosya basi.
 */

import { decideCloudWrite, hasSameContent, toEpochMs } from '../../services/cloudWriteDecision';

const local = {
  id: 'med-1',
  name: 'Parol',
  dosage: '500mg',
  frequency: 2,
  isActive: true,
  updatedAt: '2026-11-10T10:00:00.000Z',
  endDate: undefined,
};
const ts = (iso: string) => ({ toDate: () => new Date(iso) });

describe('toEpochMs', () => {
  it('Timestamp, {seconds}, ISO, Date ve sayiyi cevirir', () => {
    const iso = '2026-11-10T10:00:00.000Z';
    const ms = new Date(iso).getTime();
    expect(toEpochMs(ts(iso))).toBe(ms);
    expect(toEpochMs({ seconds: ms / 1000 })).toBe(ms);
    expect(toEpochMs({ _seconds: ms / 1000 })).toBe(ms);
    expect(toEpochMs(iso)).toBe(ms);
    expect(toEpochMs(new Date(iso))).toBe(ms);
    expect(toEpochMs(ms)).toBe(ms);
  });

  it('gecersiz deger icin null', () => {
    expect(toEpochMs(undefined)).toBeNull();
    expect(toEpochMs('bozuk')).toBeNull();
    expect(toEpochMs({})).toBeNull();
  });
});

describe('hasSameContent', () => {
  it('alan sirasi, undefined alan ve updatedAt bicimi farki ICERIK farki degildir', () => {
    const cloud = {
      updatedAt: ts('2026-11-10T10:00:05.000Z'),
      isActive: true,
      frequency: 2,
      dosage: '500mg',
      name: 'Parol',
      id: 'med-1',
    };
    expect(hasSameContent(cloud, local)).toBe(true);
  });

  it('gercek icerik farkini yakalar', () => {
    expect(hasSameContent({ ...local, dosage: '1000mg' }, local)).toBe(false);
  });

  it('ic ice dizi ve nesneleri karsilastirir', () => {
    expect(hasSameContent({ a: [1, { y: 2, x: 1 }] }, { a: [1, { x: 1, y: 2 }] })).toBe(true);
    expect(hasSameContent({ a: [1, 2] }, { a: [2, 1] })).toBe(false);
  });
});

describe('decideCloudWrite', () => {
  it('bulutta yoksa yazar', () => {
    expect(decideCloudWrite(undefined, local)).toBe('write');
  });

  it('icerik ayniysa YAZMAZ (eskiden her senkronda yeniden yaziliyordu)', () => {
    const cloud = { ...local, updatedAt: ts('2026-11-10T10:00:05.000Z') };
    expect(decideCloudWrite(cloud, local)).toBe('skip-same');
  });

  it('bulut daha YENIYSE bayat yerel kopyayi YAZMAZ', () => {
    const cloud = { ...local, dosage: '1000mg', updatedAt: ts('2026-11-11T09:00:00.000Z') };
    expect(decideCloudWrite(cloud, local)).toBe('skip-cloud-newer');
  });

  it('yerel daha yeniyse yazar', () => {
    const cloud = { ...local, dosage: '250mg', updatedAt: ts('2026-11-09T09:00:00.000Z') };
    expect(decideCloudWrite(cloud, local)).toBe('write');
  });

  it('damgasi olmayan kayit turunde icerik farkliysa yazar', () => {
    const cloudReminder = { id: 'rt-1', medicineId: 'med-1', time: '08:00', isEnabled: true };
    expect(decideCloudWrite(cloudReminder, { ...cloudReminder, time: '09:00' })).toBe('write');
    expect(decideCloudWrite(cloudReminder, { ...cloudReminder })).toBe('skip-same');
  });

  it('yerel damga gecersizse eski davranis: yazar', () => {
    const cloud = { ...local, dosage: '1000mg', updatedAt: ts('2026-11-11T09:00:00.000Z') };
    expect(decideCloudWrite(cloud, { ...local, updatedAt: 'bozuk' })).toBe('write');
  });
});
