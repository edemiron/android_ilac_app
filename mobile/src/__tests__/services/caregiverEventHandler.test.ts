/**
 * Bakıcı bildirimindeki "Hasta Aldı" eylemi — yük çözümü ve kayıt yazımı.
 *
 * Bildirim `data`sı doseTime/patientId/medicineId/reminderTimeId taşır; işleyici bunlarla doz
 * kaydını DOĞRU hastaya ve doza yazar. Eski yükte (alanlar yok) çökmez, eski davranışa düşer.
 */

const mockLogTaken = jest.fn().mockResolvedValue({ success: true, logId: 'log-1' });
// Jest dinamik `import()`u çalıştırmaz: yazıcı, işleyicinin yükleyici parametresiyle verilir.
const loadService = () => Promise.resolve({ logMedicineTakenByCaregiver: mockLogTaken });

jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

let mockForegroundListener: ((event: unknown) => void) | null = null;
jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    onForegroundEvent: jest.fn((cb: (event: unknown) => void) => {
      mockForegroundListener = cb;
      return jest.fn();
    }),
  },
  EventType: { ACTION_PRESS: 2, DISMISSED: 0 },
}));

import { renderHook } from '@testing-library/react-native';
import {
  handleCaregiverBackgroundAction,
  parseCaregiverTakenPayload,
  useCaregiverEventHandler,
} from '../../services/caregiverEventHandler';
import {
  CAREGIVER_ACTION_CALL,
  CAREGIVER_ACTION_TAKEN,
} from '../../services/caregiverNotification';

const FULL_DATA = {
  patientId: 'patient-1',
  medicineName: 'Aspirin',
  medicineId: 'med-1',
  reminderTimeId: 'rt-night',
  doseTime: '2026-12-19T23:30:00',
};

beforeEach(() => {
  mockLogTaken.mockClear();
  mockForegroundListener = null;
});

describe('parseCaregiverTakenPayload', () => {
  it('tam yükteki tüm alanları taşır', () => {
    expect(parseCaregiverTakenPayload(FULL_DATA)).toEqual(FULL_DATA);
  });

  it('doseTime yoksa eski scheduledTime alanına düşer', () => {
    const payload = parseCaregiverTakenPayload({
      patientId: 'p',
      medicineName: 'X',
      scheduledTime: '2026-12-19T08:00:00',
    });
    expect(payload.doseTime).toBe('2026-12-19T08:00:00');
  });

  it.each([undefined, null, 'metin', 42, {}])(
    'eski/boş yük (%p) çökmez, boş değerlere düşer',
    data => {
      expect(parseCaregiverTakenPayload(data)).toEqual({
        patientId: '',
        medicineName: 'Bilinmeyen ilaç',
        doseTime: '',
      });
    }
  );

  it('boş/metin olmayan kimlikler YOK sayılır (alan hiç eklenmez)', () => {
    const payload = parseCaregiverTakenPayload({
      patientId: 'p',
      medicineName: 'X',
      medicineId: '   ',
      reminderTimeId: 7,
    });
    expect(payload).not.toHaveProperty('medicineId');
    expect(payload).not.toHaveProperty('reminderTimeId');
  });
});

describe('handleCaregiverBackgroundAction (arka plan)', () => {
  it('tam yük: hasta, ilaç, hatırlatma ve günlü doz zamanıyla yazar', async () => {
    await handleCaregiverBackgroundAction(CAREGIVER_ACTION_TAKEN, FULL_DATA, loadService);
    expect(mockLogTaken).toHaveBeenCalledWith(
      'patient-1',
      'Aspirin',
      '2026-12-19T23:30:00',
      'med-1',
      'rt-night'
    );
  });

  it('eski yük (yalnız hasta+ad+saat): kimlikler undefined, çökmez', async () => {
    await handleCaregiverBackgroundAction(
      CAREGIVER_ACTION_TAKEN,
      {
        patientId: 'patient-1',
        medicineName: 'Aspirin',
        doseTime: '08:00',
      },
      loadService
    );
    expect(mockLogTaken).toHaveBeenCalledWith(
      'patient-1',
      'Aspirin',
      '08:00',
      undefined,
      undefined
    );
  });

  it('hasta kimliği yoksa yazılmaz ve çökmez; data undefined olsa da', async () => {
    await expect(
      handleCaregiverBackgroundAction(
        CAREGIVER_ACTION_TAKEN,
        { medicineName: 'Aspirin' },
        loadService
      )
    ).resolves.toBeUndefined();
    await expect(
      handleCaregiverBackgroundAction(CAREGIVER_ACTION_TAKEN, undefined, loadService)
    ).resolves.toBeUndefined();
    expect(mockLogTaken).not.toHaveBeenCalled();
  });
});

describe('useCaregiverEventHandler (ön plan)', () => {
  const press = (data: unknown, id = CAREGIVER_ACTION_TAKEN) =>
    mockForegroundListener?.({
      type: 2,
      detail: { pressAction: { id }, notification: { data } },
    });

  it('"Ara" bildirimin ait olduğu hastayla çağrılır (seçili hasta başkası olabilir)', () => {
    const onCallPatient = jest.fn();
    renderHook(() => useCaregiverEventHandler({ onCallPatient }));
    press({ patientId: 'patient-2' }, CAREGIVER_ACTION_CALL);
    expect(onCallPatient).toHaveBeenCalledWith('patient-2');
  });

  it('onPatientTook çözülmüş yükle (hasta + ilaç + hatırlatma + doz zamanı) çağrılır', () => {
    const onPatientTook = jest.fn();
    renderHook(() => useCaregiverEventHandler({ onPatientTook }));
    press(FULL_DATA);
    expect(onPatientTook).toHaveBeenCalledWith(FULL_DATA);
  });

  it('eski yükte onPatientTook yine çağrılır (hasta kimliği boş → çağıran aktif hastaya düşer)', () => {
    const onPatientTook = jest.fn();
    renderHook(() => useCaregiverEventHandler({ onPatientTook }));
    press(undefined);
    expect(onPatientTook).toHaveBeenCalledWith({
      patientId: '',
      medicineName: 'Bilinmeyen ilaç',
      doseTime: '',
    });
  });
});
