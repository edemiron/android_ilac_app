import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s },
  Platform: {
    OS: 'android',
    select: <T,>(o: { default?: T; android?: T }) => o.android ?? o.default,
  },
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  ActivityIndicator: 'ActivityIndicator',
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 24, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({ colors: { background: '#fff', text: '#000', textSecondary: '#333' } }),
}));
jest.mock('../../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr', t: (key: string) => (key === 'back' ? 'Geri' : key) }),
}));
jest.mock('../../../hooks/useSeniorMode', () => ({ useSeniorMode: () => false }));

import { StackHeader } from '../../../components/navigation/StackHeader';

const goBack = jest.fn();
const base = {
  route: { key: 'k', name: 'AddMedicine' },
  navigation: { goBack },
};

describe('StackHeader', () => {
  beforeEach(() => goBack.mockClear());

  it('ekranın başlığını yazar, geri düğmesi önceki ekrana döner', () => {
    const { getByText, getByLabelText } = render(
      <StackHeader
        {...base}
        options={{ title: 'Yeni ilaç ekle' }}
        back={{ title: 'Bugün', href: undefined }}
      />
    );
    expect(getByText('Yeni ilaç ekle')).toBeTruthy();
    fireEvent.press(getByLabelText('Geri'));
    expect(goBack).toHaveBeenCalledTimes(1);
  });

  it('geri gidilecek ekran yoksa geri düğmesi çizilmez; başlık yoksa ekran adı yazılır', () => {
    const { queryByLabelText, getByText } = render(<StackHeader {...base} options={{}} />);
    expect(queryByLabelText('Geri')).toBeNull();
    expect(getByText('AddMedicine')).toBeTruthy();
  });
});
