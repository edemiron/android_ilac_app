/**
 * addMedicine — talimatsız ilaç "tok karnına" sayılmaz.
 */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('../../services/widgetService', () => ({
  updateWidgetData: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../../services/firestoreSync', () => ({
  uploadAllDataToCloud: jest.fn().mockResolvedValue(undefined),
  downloadAllDataFromCloud: jest.fn().mockResolvedValue(null),
  saveMedicineToCloud: jest.fn().mockResolvedValue({}),
  deleteMedicineFromCloud: jest.fn().mockResolvedValue(undefined),
  saveMedicineLogToCloud: jest.fn().mockResolvedValue(undefined),
  syncSettingsToCloud: jest.fn().mockResolvedValue(undefined),
  deleteAllUserData: jest.fn().mockResolvedValue(undefined),
}));

import { useMedicineStore } from '../../stores/medicineStore';
import type { MedicineInstruction } from '../../types';

const timesOf = (id: string) =>
  useMedicineStore
    .getState()
    .getReminderTimesForMedicine(id)
    .map(r => r.time);

const add = (instructions?: MedicineInstruction) =>
  useMedicineStore.getState().addMedicine({
    name: 'Betmiga',
    dosage: '50 mg',
    frequency: 1,
    instructions,
    startDate: '2026-12-26T00:00:00.000Z',
  } as Parameters<ReturnType<typeof useMedicineStore.getState>['addMedicine']>[0]);

describe('addMedicine — talimatsız ilaç', () => {
  it('kayıtta talimat boş kalır, "tok" saatine de kurulmaz', () => {
    const unknownId = add(undefined);
    const afterMealId = add('after_meal');

    expect(useMedicineStore.getState().getMedicineById(unknownId)?.instructions).toBeUndefined();
    expect(timesOf(unknownId)).not.toEqual(timesOf(afterMealId));
  });

  it('ilk kurulan saat, saatler yeniden hesaplanınca değişmez', () => {
    const id = add(undefined);
    const initial = timesOf(id);
    useMedicineStore.getState().regenerateReminderTimes(id);
    expect(timesOf(id)).toEqual(initial);
  });
});
