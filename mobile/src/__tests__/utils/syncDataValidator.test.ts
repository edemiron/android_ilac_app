import {
  validateSyncData,
  validateSyncDataOrThrow,
  SyncDataValidationError,
} from '../../utils/syncDataValidator';

const FULL_SETTINGS = {
  wakeUpTime: '08:00',
  sleepTime: '23:00',
  notificationSound: 'default',
  vibrationEnabled: true,
  fullScreenAlarmEnabled: true,
  language: 'tr' as const,
  alarmSound: 'alarm' as const,
  alarmVolume: 80,
  snoozeDuration: 5,
  maxSnoozeCount: 3,
  quietHoursEnabled: false,
  quietHoursStart: '22:00',
  quietHoursEnd: '07:00',
  alarmModeEnabled: true,
  conflictIntervalMinutes: 10,
};

describe('syncDataValidator utils', () => {
  describe('validateSyncData', () => {
    it('returns success: true for valid medicines-only data', () => {
      const valid = {
        medicines: [],
        reminderTimes: [],
        medicineLogs: [],
        settings: FULL_SETTINGS,
      };
      const result = validateSyncData(valid);
      expect(result.success).toBe(true);
    });

    it('returns success: true for valid data with one medicine', () => {
      const valid = {
        medicines: [
          {
            id: 'med-1',
            name: 'Aspirin',
            dosage: '500mg',
            frequency: 1,
            color: '#FF0000',
            isActive: true,
            createdAt: '2024-01-01T00:00:00Z',
            updatedAt: '2024-01-01T00:00:00Z',
            startDate: '2024-01-01',
          },
        ],
        reminderTimes: [],
        medicineLogs: [],
        settings: FULL_SETTINGS,
      };
      const result = validateSyncData(valid);
      expect(result.success).toBe(true);
    });

    it('returns success: false for invalid medicine (missing required fields)', () => {
      const invalid = {
        medicines: [{ id: 'med-1' /* name eksik */ }],
        reminderTimes: [],
        medicineLogs: [],
        settings: FULL_SETTINGS,
      };
      const result = validateSyncData(invalid);
      expect(result.success).toBe(false);
    });

    it('returns success: false for completely malformed data', () => {
      const result = validateSyncData('not an object');
      expect(result.success).toBe(false);
    });
  });

  describe('bakici ("Hasta aldi") doz logu', () => {
    // caregiverService.logMedicineTakenByCaregiver'in yazdigi dokumanin hasta
    // cihazina inmis hali: reminderTimeId yok, medicineId bos olabilir.
    const bakiciLogu = (overrides: Record<string, unknown> = {}) => ({
      id: 'log-bakici-1',
      medicineId: '',
      medicineName: 'Aspirin',
      scheduledTime: '2026-12-19T08:00:00.000Z',
      status: 'taken',
      takenAt: '2026-12-19T08:05:00.000Z',
      source: 'caregiver_action',
      actorUid: 'bakici-uid',
      createdAtServer: '2026-12-19T08:05:01.000Z',
      ...overrides,
    });
    const yedekle = (logs: unknown[]) => ({
      medicines: [],
      reminderTimes: [],
      medicineLogs: logs,
      settings: FULL_SETTINGS,
    });

    it('source/actorUid/createdAtServer + eksik reminderTimeId + bos medicineId KABUL edilir', () => {
      const result = validateSyncData(yedekle([bakiciLogu()]));
      expect(result.success).toBe(true);
      if (!result.success) return;
      const [log] = result.data.medicineLogs;
      expect(log.source).toBe('caregiver_action');
      expect(log.actorUid).toBe('bakici-uid');
      expect(log.medicineId).toBe('');
    });

    it('ASIL REGRESYON: reminderTimeId UYDURULMAZ (anahtar bile yazilmaz; bos string buluttaki dokumandan farkli olurdu)', () => {
      const result = validateSyncData(yedekle([bakiciLogu()]));
      expect(result.success).toBe(true);
      if (!result.success) return;
      const [log] = result.data.medicineLogs;
      expect(log.reminderTimeId).toBeUndefined();
      expect('reminderTimeId' in log).toBe(false);
    });

    it("eski surumun yedege yazdigi bos reminderTimeId ('') de yok sayilir", () => {
      const result = validateSyncData(yedekle([bakiciLogu({ reminderTimeId: '' })]));
      expect(result.success).toBe(true);
      if (!result.success) return;
      expect(result.data.medicineLogs[0].reminderTimeId).toBeUndefined();
    });

    it('ASIL REGRESYON: createdAtServer ATILMAZ; ISO korunur, JSON-Timestamp ISO string olur', () => {
      const jsonTimestamp = bakiciLogu({
        id: 'log-ts',
        createdAtServer: {
          seconds: 1766131501,
          nanoseconds: 123_456_789,
          type: 'firestore/timestamp/1.0',
        },
      });
      const result = validateSyncData(yedekle([bakiciLogu(), jsonTimestamp]));
      expect(result.success).toBe(true);
      if (!result.success) return;
      const [iso, ts] = result.data.medicineLogs;
      expect(iso.createdAtServer).toBe('2026-12-19T08:05:01.000Z');
      // Timestamp.toDate() ile BIREBIR: nanosaniye milisaniyeye kirpilir.
      expect(ts.createdAtServer).toBe('2025-12-19T08:05:01.123Z');
    });

    it('hastanin kendi logu (reminderTimeId dolu) degismeden gecer', () => {
      const result = validateSyncData(
        yedekle([
          {
            id: 'l1',
            medicineId: 'm1',
            reminderTimeId: 'm1_0',
            scheduledTime: '2026-12-19T08:00:00.000Z',
            status: 'taken',
          },
        ])
      );
      expect(result.success).toBe(true);
      if (result.success) expect(result.data.medicineLogs[0].reminderTimeId).toBe('m1_0');
    });

    it('GUVENLIK GEVSEMEDI: bilinmeyen anahtar, hatali tip ve gecersiz status hala reddedilir', () => {
      expect(validateSyncData(yedekle([bakiciLogu({ __proto_x: 'enjekte' })])).success).toBe(false);
      expect(validateSyncData(yedekle([bakiciLogu({ actorUid: { a: 1 } })])).success).toBe(false);
      expect(validateSyncData(yedekle([bakiciLogu({ createdAtServer: 42 })])).success).toBe(false);
      expect(validateSyncData(yedekle([bakiciLogu({ status: 'hacked' })])).success).toBe(false);
      expect(validateSyncData(yedekle([bakiciLogu({ id: '' })])).success).toBe(false);
      expect(validateSyncData(yedekle([bakiciLogu({ note: 'x'.repeat(501) })])).success).toBe(
        false
      );
    });
  });

  describe('validateSyncDataOrThrow', () => {
    it('returns parsed data on valid input', () => {
      const valid = {
        medicines: [],
        reminderTimes: [],
        medicineLogs: [],
        settings: FULL_SETTINGS,
      };
      const parsed = validateSyncDataOrThrow(valid);
      // settings.userId yok (UserSettings tipinde tanimli degil)
      // Bu test sadece parsed objenin valid medicines-only validate oldugunu kontrol eder.
      expect(parsed.medicines).toEqual([]);
    });

    it('throws SyncDataValidationError on invalid input', () => {
      expect(() => validateSyncDataOrThrow({})).toThrow(SyncDataValidationError);
    });
  });
});
