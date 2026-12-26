/**
 * "Stok az" filtresi ile sayaci ayni ilaclari gostermeli.
 *
 * Esigi yazilmamis eski kayitta filtre 0, sayac ve kart rozeti 5 varsayiyordu: cipte "1"
 * yazarken liste bos kaliyordu.
 */
import { renderHook, act } from '@testing-library/react-native';

jest.mock('@react-navigation/native', () => ({ useNavigation: () => ({ navigate: jest.fn() }) }));
jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({ colors: {}, isDark: false }),
}));
jest.mock('../../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: (k: string) => k, language: 'tr' }),
}));
jest.mock('../../../contexts/SubscriptionContext', () => ({
  useSubscription: () => ({ canAddMedicine: () => ({ allowed: true }) }),
}));
jest.mock('../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: jest.fn() }),
}));
const mockStore = {
  medicines: [] as unknown[],
  getReminderTimesForMedicine: () => [],
  toggleMedicineActive: jest.fn(),
  deleteMedicine: jest.fn(),
};
jest.mock('../../../stores/medicineStore', () => ({ useMedicineStore: () => mockStore }));

import { useMedicinesController } from '../../../screens/MedicinesScreen/hooks/useMedicinesController';

const med = (id: string, extra: object) => ({
  id,
  name: id,
  isActive: true,
  stockEnabled: true,
  ...extra,
});

describe('useMedicinesController - Stok az', () => {
  it('filtre ile sayac ayni sonucu verir (esiksiz eski kayit dahil)', () => {
    mockStore.medicines = [
      med('esiksiz-az', { stockCount: 3 }),
      med('esiksiz-cok', { stockCount: 6 }),
      med('esikli-az', { stockCount: 8, stockThreshold: 10 }),
      med('esik-sifir', { stockCount: 1, stockThreshold: 0 }),
      med('takipsiz', { stockCount: 1, stockEnabled: false }),
      med('duraklatilmis', { stockCount: 1, isActive: false }),
    ];
    const { result } = renderHook(() => useMedicinesController());
    act(() => result.current.setFilterMode('lowStock'));

    expect(result.current.activeMedicines.map(m => m.id)).toEqual(['esiksiz-az', 'esikli-az']);
    expect(result.current.inactiveMedicines).toEqual([]);
    expect(result.current.filterCounts.lowStock).toBe(2);
  });
});
