/**
 * notifyCaregiverLocally — "Hasta Aldı" eylemi için `data` yükü.
 */

jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));

const mockDisplay = jest.fn().mockResolvedValue('notif-1');
jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    createChannel: jest.fn().mockResolvedValue('ch'),
    displayNotification: (...args: unknown[]) => mockDisplay(...args),
    cancelNotification: jest.fn(),
  },
  AndroidImportance: { DEFAULT: 3 },
  AndroidVisibility: { PUBLIC: 1 },
}));

import { notifyCaregiverLocally } from '../../services/caregiverNotification';

describe('notifyCaregiverLocally data yükü', () => {
  beforeEach(() => mockDisplay.mockClear());

  it("hasta/ilaç/hatırlatma/günlü doz zamanı verilirse data'ya yazılır", async () => {
    await notifyCaregiverLocally({
      type: 'missed',
      medicineName: 'Aspirin',
      patientId: 'patient-1',
      medicineId: 'med-1',
      reminderTimeId: 'rt-am',
      doseTime: '2026-12-20T08:00:00',
    });
    expect(mockDisplay.mock.calls[0][0].data).toEqual({
      type: 'missed',
      medicineName: 'Aspirin',
      patientId: 'patient-1',
      medicineId: 'med-1',
      reminderTimeId: 'rt-am',
      doseTime: '2026-12-20T08:00:00',
    });
  });

  it("eski çağrı (yalnız tür + ad): tanımsız alan data'ya HİÇ girmez", async () => {
    await notifyCaregiverLocally({ type: 'missed', medicineName: 'Aspirin' });
    const data = mockDisplay.mock.calls[0][0].data;
    expect(data).toEqual({ type: 'missed', medicineName: 'Aspirin' });
    expect(Object.values(data).every(v => typeof v === 'string')).toBe(true);
  });
});
