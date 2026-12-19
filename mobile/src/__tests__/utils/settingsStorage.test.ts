import { migrateMedicineStoreState, SETTINGS_STORAGE_VERSION } from '../../utils/settingsStorage';

const HAM_ZAMAN = {
  seconds: 1766131501,
  nanoseconds: 123_000_000,
  type: 'firestore/timestamp/1.0',
};

const bakiciLogu = (createdAtServer: unknown) => ({
  id: 'log-bakici',
  medicineId: '',
  scheduledTime: '2025-12-19T08:00:00.000Z',
  status: 'taken',
  source: 'caregiver_action',
  actorUid: 'bakici-uid',
  createdAtServer,
});

describe('migrateMedicineStoreState', () => {
  it('guncel surum', () => {
    expect(SETTINGS_STORAGE_VERSION).toBe(3);
  });

  it('v1 state atilir (yayin oncesi sozlesme korunur)', () => {
    expect(migrateMedicineStoreState({ medicines: [{ id: 'a' }] }, 1)).toBeUndefined();
  });

  it('guncel surumde state AYNEN doner', () => {
    const state = { medicineLogs: [bakiciLogu(HAM_ZAMAN)] };
    expect(migrateMedicineStoreState(state, SETTINGS_STORAGE_VERSION)).toBe(state);
  });

  describe('v2 -> v3: ham bakici zaman damgasi ISO olur', () => {
    it('ASIL REGRESYON: duz {seconds,nanoseconds} createdAtServer ISO string olur; diger alanlar korunur', () => {
      const state = {
        medicines: [{ id: 'm1' }],
        settings: { language: 'tr' },
        medicineLogs: [
          bakiciLogu(HAM_ZAMAN),
          {
            id: 'log-hasta',
            medicineId: 'm1',
            reminderTimeId: 'm1_0',
            scheduledTime: '2025-12-19T09:00:00.000Z',
            status: 'taken',
          },
        ],
      };

      const sonuc = migrateMedicineStoreState(state, 2) as typeof state;

      expect(sonuc.medicineLogs[0]).toEqual({
        ...bakiciLogu(HAM_ZAMAN),
        createdAtServer: '2025-12-19T08:05:01.123Z',
      });
      // Bakici olmayan kayit ve diger alanlar dokunulmadan kalir.
      expect(sonuc.medicineLogs[1]).toBe(state.medicineLogs[1]);
      expect(sonuc.medicines).toBe(state.medicines);
      expect(sonuc.settings).toBe(state.settings);
    });

    it('zaten ISO olan damga degismez; cevrilemeyen damga atilir', () => {
      const iso = bakiciLogu('2025-12-19T08:05:01.123Z');
      const bozuk = { ...bakiciLogu({ seconds: 'x' }), id: 'log-bozuk' };
      const sonuc = migrateMedicineStoreState({ medicineLogs: [iso, bozuk] }, 2) as {
        medicineLogs: Array<Record<string, unknown>>;
      };

      expect(sonuc.medicineLogs[0]).toBe(iso);
      expect('createdAtServer' in sonuc.medicineLogs[1]).toBe(false);
      expect(sonuc.medicineLogs[1].id).toBe('log-bozuk');
    });

    it('beklenmeyen sekillerde patlamaz', () => {
      expect(migrateMedicineStoreState(null, 2)).toBeNull();
      expect(migrateMedicineStoreState({ medicineLogs: 'x' }, 2)).toEqual({ medicineLogs: 'x' });
      expect(migrateMedicineStoreState({ medicineLogs: [null, 3] }, 2)).toEqual({
        medicineLogs: [null, 3],
      });
    });
  });
});
