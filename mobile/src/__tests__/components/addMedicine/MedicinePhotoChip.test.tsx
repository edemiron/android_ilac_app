import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  Image: 'Image',
  TouchableOpacity: 'TouchableOpacity',
  Modal: ({ children, visible }: any) => (visible ? children : null),
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  Platform: { OS: 'android' },
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s, hairlineWidth: 1 },
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

// Silme onayı ortak ConfirmDialog'dur (ModalSheet + ClinicalButton): tema bağlamını okur.
jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: new Proxy({}, { get: () => '#000000' }),
    isDark: false,
  }),
}));
jest.mock('react-native-haptic-feedback', () => ({
  trigger: jest.fn(),
}));

import { MedicinePhotoChip } from '../../../components/addMedicine/MedicinePhotoChip';
import type { ThemeColors } from '../../../contexts/ThemeContext';

const mockColors = {
  background: '#ffffff',
  surface: '#f8f9fa',
  text: '#1a1a1a',
  textSecondary: '#6c757d',
  primary: '#10b981',
  border: '#e9ecef',
  card: '#ffffff',
} as unknown as ThemeColors;

describe('MedicinePhotoChip', () => {
  it('renders correctly when imageUri is provided', () => {
    const onRemove = jest.fn();
    const { getByText } = render(
      <MedicinePhotoChip
        imageUri="file:///path/to/box.jpg"
        onRemovePhoto={onRemove}
        colors={mockColors}
        language="tr"
      />
    );

    expect(getByText('Kutu fotoğrafı eklendi')).toBeTruthy();
    expect(getByText('Büyütmek için dokunun')).toBeTruthy();
  });

  it('returns null when imageUri is not provided', () => {
    const onRemove = jest.fn();
    const { queryByText } = render(
      <MedicinePhotoChip
        imageUri={undefined}
        onRemovePhoto={onRemove}
        colors={mockColors}
        language="tr"
      />
    );

    expect(queryByText('Kutu fotoğrafı eklendi')).toBeNull();
  });

  describe('silme onayı (sistem Alert yerine ConfirmDialog)', () => {
    const setup = () => {
      const onRemove = jest.fn();
      const utils = render(
        <MedicinePhotoChip
          imageUri="file:///path/to/box.jpg"
          onRemovePhoto={onRemove}
          colors={mockColors}
          language="tr"
        />
      );
      return { ...utils, onRemove };
    };

    it('sil düğmesi doğrudan silmez; onay penceresini açar', () => {
      const { getByLabelText, queryByText, onRemove } = setup();
      expect(queryByText('Kaldır')).toBeNull();

      fireEvent.press(getByLabelText('Fotoğrafı sil'));

      expect(onRemove).not.toHaveBeenCalled();
      expect(queryByText('Kaldır')).toBeTruthy();
      expect(queryByText('Vazgeç')).toBeTruthy();
    });

    it('Kaldır onaylanınca fotoğraf silinir', () => {
      const { getByLabelText, getByText, onRemove } = setup();
      fireEvent.press(getByLabelText('Fotoğrafı sil'));
      fireEvent.press(getByText('Kaldır'));
      expect(onRemove).toHaveBeenCalledTimes(1);
    });

    it('Vazgeç fotoğrafı silmez ve pencereyi kapatır', () => {
      const { getByLabelText, getByText, queryByText, onRemove } = setup();
      fireEvent.press(getByLabelText('Fotoğrafı sil'));
      fireEvent.press(getByText('Vazgeç'));
      expect(onRemove).not.toHaveBeenCalled();
      expect(queryByText('Kaldır')).toBeNull();
    });
  });
});
