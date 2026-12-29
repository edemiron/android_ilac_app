/** Stok alanı: yarım tabletten kalan ondalık stok görünür, düzenlenir ve bozulmaz. */
import { useState } from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  TextInput: 'TextInput',
  TouchableOpacity: 'TouchableOpacity',
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: <T,>(s: T): T => s,
  },
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../../../components/common/Chip', () => ({ Chip: 'Chip' }));
jest.mock('../../../components/common/ToggleRow', () => ({ ToggleRow: 'ToggleRow' }));

import { StockSection } from '../../../components/addMedicine/StockSection';
import type { ThemeColors } from '../../../contexts/ThemeContext';

const colors = new Proxy({}, { get: () => '#000000' }) as ThemeColors;

function renderSection(initial: number, language: 'tr' | 'en' = 'tr') {
  const onCountChange = jest.fn();
  function Host() {
    const [count, setCount] = useState(initial);
    return (
      <StockSection
        enabled
        count={count}
        threshold={5}
        unit="tablet"
        onEnabledChange={jest.fn()}
        onCountChange={next => {
          onCountChange(next);
          setCount(next);
        }}
        onThresholdChange={jest.fn()}
        onUnitChange={jest.fn()}
        label="Stok"
        colors={colors}
        language={language}
      />
    );
  }
  const utils = render(<Host />);
  const input = () => utils.UNSAFE_getByType('TextInput' as never);
  return { ...utils, input, onCountChange };
}

describe('StockSection — ondalık stok', () => {
  it('kalan yarımı dile göre yazar', () => {
    expect(renderSection(9.5, 'tr').input().props.value).toBe('9,5');
    expect(renderSection(9.5, 'en').input().props.value).toBe('9.5');
  });

  it('virgüllü sayı yazılabilir', () => {
    const { input, onCountChange } = renderSection(30);
    fireEvent.changeText(input(), '9');
    fireEvent.changeText(input(), '9,');
    expect(input().props.value).toBe('9,');
    fireEvent.changeText(input(), '9,5');
    expect(onCountChange).toHaveBeenLastCalledWith(9.5);
  });

  it('sayı olmayan girişi yok sayar', () => {
    const { input, onCountChange } = renderSection(30);
    fireEvent.changeText(input(), '3-');
    expect(onCountChange).not.toHaveBeenCalled();
    expect(input().props.value).toBe('30');
  });

  it('adım düğmesi yarımı korur ve yazılan taslağın yerine geçer', () => {
    const { input, getByLabelText } = renderSection(30);
    fireEvent.changeText(input(), '9,5');
    fireEvent.press(getByLabelText('Stok adedini azalt'));
    expect(input().props.value).toBe('8,5');
  });

  it('alan boş bırakılınca sıfır yazar', () => {
    const { input, onCountChange } = renderSection(30);
    fireEvent.changeText(input(), '');
    expect(onCountChange).toHaveBeenLastCalledWith(0);
    fireEvent(input(), 'blur');
    expect(input().props.value).toBe('0');
  });
});
