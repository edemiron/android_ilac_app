jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('../../services/widgetService', () => ({
  updateWidgetData: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('react-native/Libraries/BatchedBridge/NativeModules', () => ({
  WidgetDataModule: { updateData: jest.fn().mockResolvedValue(undefined) },
}));

import { renderHook, act } from '@testing-library/react-native';
import { useSeniorMode } from '../../hooks/useSeniorMode';
import { useMedicineStore } from '../../stores/medicineStore';

describe('useSeniorMode', () => {
  const initial = useMedicineStore.getState().settings;

  afterEach(() => {
    act(() => {
      useMedicineStore.setState({ settings: initial });
    });
  });

  it('seniorModeEnabled true ise true doner', () => {
    act(() => {
      useMedicineStore.setState({ settings: { ...initial, seniorModeEnabled: true } });
    });
    const { result } = renderHook(() => useSeniorMode());
    expect(result.current).toBe(true);
  });

  it('seniorModeEnabled false ise false doner', () => {
    act(() => {
      useMedicineStore.setState({ settings: { ...initial, seniorModeEnabled: false } });
    });
    const { result } = renderHook(() => useSeniorMode());
    expect(result.current).toBe(false);
  });

  it('seniorModeEnabled tanimsizsa false doner', () => {
    act(() => {
      useMedicineStore.setState({ settings: { ...initial, seniorModeEnabled: undefined } });
    });
    const { result } = renderHook(() => useSeniorMode());
    expect(result.current).toBe(false);
  });

  it('ayar degisince yeniden render olur', () => {
    act(() => {
      useMedicineStore.setState({ settings: { ...initial, seniorModeEnabled: false } });
    });
    const { result } = renderHook(() => useSeniorMode());
    expect(result.current).toBe(false);

    act(() => {
      useMedicineStore.setState({ settings: { ...initial, seniorModeEnabled: true } });
    });
    expect(result.current).toBe(true);
  });
});
