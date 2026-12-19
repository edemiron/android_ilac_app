import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  TextInput: 'TextInput',
  ActivityIndicator: 'ActivityIndicator',
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: <T,>(s: T): T => s,
    hairlineWidth: 1,
  },
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

// Kolay Mod kancasi (store import zinciri bu kismi react-native mock'unda yuklenmesin)
jest.mock('../../../hooks/useSeniorMode', () => ({ useSeniorMode: jest.fn(() => false) }));

jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      primary: '#0D9488',
      card: '#FFFFFF',
      border: '#E2E8F0',
      text: '#0F172A',
      textSecondary: '#64748B',
      placeholder: '#94A3B8',
      surfaceContainer: '#F1F5F9',
      accent: '#F43F5E',
    },
    isDark: false,
  }),
}));

import { ClinicalCard } from '../../../components/common/ClinicalCard';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { ClinicalBadge } from '../../../components/common/ClinicalBadge';
import { ClinicalSearchBar } from '../../../components/common/ClinicalSearchBar';
import { ScreenHeader } from '../../../components/common/ScreenHeader';

describe('Clinical Clarity Components', () => {
  describe('ClinicalCard', () => {
    it('renders correctly', () => {
      const { toJSON } = render(
        <ClinicalCard>
          <></>
        </ClinicalCard>
      );
      expect(toJSON()).toBeTruthy();
    });

    it('handles onPress when provided', () => {
      const onPressMock = jest.fn();
      const { getByTestId } = render(
        <ClinicalCard onPress={onPressMock} testID="test-card">
          <></>
        </ClinicalCard>
      );
      fireEvent.press(getByTestId('test-card'));
      expect(onPressMock).toHaveBeenCalledTimes(1);
    });
  });

  describe('ClinicalButton', () => {
    it('renders title and triggers onPress', () => {
      const onPressMock = jest.fn();
      const { getByTestId } = render(
        <ClinicalButton title="Kaydet" onPress={onPressMock} testID="btn-kaydet" />
      );
      fireEvent.press(getByTestId('btn-kaydet'));
      expect(onPressMock).toHaveBeenCalledTimes(1);
    });

    it('renders different variants without throwing', () => {
      const { toJSON } = render(
        <>
          <ClinicalButton title="Primary" variant="primary" onPress={() => {}} />
          <ClinicalButton title="Secondary" variant="secondary" onPress={() => {}} />
          <ClinicalButton title="Inverted" variant="inverted" onPress={() => {}} />
          <ClinicalButton title="Outlined" variant="outlined" onPress={() => {}} />
          <ClinicalButton title="Danger" variant="danger" onPress={() => {}} />
        </>
      );
      expect(toJSON()).toBeTruthy();
    });

    const flatStyle = (style: unknown): Record<string, any> =>
      Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

    it('size="sm" yazisi a11y tabani olan 14sp altina inmez', () => {
      const { UNSAFE_root } = render(<ClinicalButton title="Kucuk" size="sm" onPress={() => {}} />);
      const text = flatStyle(UNSAFE_root.findByType('Text').props.style);
      expect(text.fontSize).toBeGreaterThanOrEqual(14);
      expect(text.lineHeight).toBeGreaterThanOrEqual(text.fontSize);
    });

    it('tum boyutlarda dokunma hedefi minHeight 48 (sabit height yok)', () => {
      for (const size of ['sm', 'md', 'lg'] as const) {
        const { UNSAFE_root, unmount } = render(
          <ClinicalButton title="X" size={size} onPress={() => {}} />
        );
        const style = flatStyle(UNSAFE_root.findByType('TouchableOpacity').props.style);
        expect(style.minHeight).toBe(48);
        expect(style.height).toBeUndefined();
        unmount();
      }
    });

    it('erisilebilirlik: button rolu, etiket=title, durum', () => {
      const { UNSAFE_root } = render(<ClinicalButton title="Kaydet" onPress={() => {}} />);
      const btn = UNSAFE_root.findByType('TouchableOpacity');
      expect(btn.props.accessibilityRole).toBe('button');
      expect(btn.props.accessibilityLabel).toBe('Kaydet');
      expect(btn.props.accessibilityState).toEqual({ disabled: false, busy: false });
    });

    it('disabled durumunda accessibilityState.disabled true', () => {
      const { UNSAFE_root } = render(<ClinicalButton title="Kaydet" disabled onPress={() => {}} />);
      expect(UNSAFE_root.findByType('TouchableOpacity').props.accessibilityState).toEqual({
        disabled: true,
        busy: false,
      });
    });

    it('loading: spinner cizilir ama ad (title) ekran okuyucuya korunur, busy true', () => {
      const { UNSAFE_root } = render(<ClinicalButton title="Kaydet" loading onPress={() => {}} />);
      const btn = UNSAFE_root.findByType('TouchableOpacity');
      expect(UNSAFE_root.findAllByType('Text')).toHaveLength(0);
      expect(btn.props.accessibilityLabel).toBe('Kaydet');
      expect(btn.props.accessibilityState).toEqual({ disabled: true, busy: true });
    });
  });

  describe('ClinicalBadge', () => {
    it('renders label with status variants', () => {
      const { toJSON } = render(
        <>
          <ClinicalBadge label="Alındı" variant="taken" />
          <ClinicalBadge label="Atlandı" variant="skipped" />
          <ClinicalBadge label="Kaçırıldı" variant="missed" />
          <ClinicalBadge label="Bekliyor" variant="pending" />
        </>
      );
      expect(toJSON()).toBeTruthy();
    });
  });

  describe('ClinicalSearchBar', () => {
    it('handles typing text', () => {
      const onChangeTextMock = jest.fn();
      const { getByPlaceholderText } = render(
        <ClinicalSearchBar value="" onChangeText={onChangeTextMock} placeholder="İlaç ara..." />
      );

      const input = getByPlaceholderText('İlaç ara...');
      fireEvent.changeText(input, 'Aspirin');
      expect(onChangeTextMock).toHaveBeenCalledWith('Aspirin');
    });
  });

  describe('ScreenHeader', () => {
    it('renders header with back button', () => {
      const onBackMock = jest.fn();
      const { toJSON } = render(
        <ScreenHeader
          title="Ana Başlık"
          subtitle="Açıklama alt başlığı"
          showBack
          onBack={onBackMock}
        />
      );
      expect(toJSON()).toBeTruthy();
    });
  });
});
