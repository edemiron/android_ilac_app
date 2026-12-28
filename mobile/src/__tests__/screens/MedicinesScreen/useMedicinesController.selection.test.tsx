/**
 * Toplu silme yalnız ekranda görünen ilaçlara dokunur.
 *
 * "Tümü" kayıtlı bütün ilaçları seçiyordu: süzülmüş listede 2 ilaç görünürken silme
 * onayı görünmeyenleri de kalıcı olarak siliyordu.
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

const ids = (set: Set<string>) => Array.from(set).sort();

describe('useMedicinesController - çoklu seçim', () => {
  beforeEach(() => {
    mockStore.deleteMedicine.mockClear();
    mockStore.medicines = [
      med('az-1', { stockCount: 1 }),
      med('az-2', { stockCount: 2 }),
      med('bol', { stockCount: 50 }),
      med('duraklatilmis', { stockCount: 50, isActive: false }),
    ];
  });

  const deletedIds = () => mockStore.deleteMedicine.mock.calls.map(([id]) => id).sort();

  it('süzgeç açıkken "Tümü" yalnız görünenleri seçer ve siler', () => {
    const { result } = renderHook(() => useMedicinesController());
    act(() => result.current.setFilterMode('lowStock'));
    act(() => result.current.enterSelectionMode('az-1'));
    act(() => result.current.selectAll());

    expect(ids(result.current.selectedIds)).toEqual(['az-1', 'az-2']);

    act(() => result.current.confirmDeleteSelected());
    expect(deletedIds()).toEqual(['az-1', 'az-2']);
  });

  it('arama açıkken "Tümü" yalnız eşleşenleri seçer', () => {
    const { result } = renderHook(() => useMedicinesController());
    act(() => result.current.setSearchQuery('bol'));
    act(() => result.current.selectAll());

    expect(ids(result.current.selectedIds)).toEqual(['bol']);
  });

  it('seçimden sonra süzgeç değişirse görünmeyen ilaç sayılmaz ve silinmez', () => {
    const { result } = renderHook(() => useMedicinesController());
    act(() => result.current.enterSelectionMode('bol'));
    act(() => result.current.toggleSelection('az-1'));
    act(() => result.current.setFilterMode('lowStock'));

    expect(ids(result.current.selectedIds)).toEqual(['az-1']);

    act(() => result.current.confirmDeleteSelected());
    expect(deletedIds()).toEqual(['az-1']);
  });

  it('süzgeç yokken "Tümü" duraklatılmışlar dahil hepsini seçer', () => {
    const { result } = renderHook(() => useMedicinesController());
    act(() => result.current.selectAll());

    expect(result.current.selectedIds.size).toBe(4);
  });
});
