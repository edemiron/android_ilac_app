/**
 * CaregiverPermissionsModal — ortak ModalSheet + ToggleRow düzeni.
 * Kayıt ve vazgeç davranışı ile anahtar satırlarının erişilebilirlik durumu.
 */
import React from 'react';
import { render, fireEvent, act } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  StyleSheet: {
    create: <T,>(styles: T): T => styles,
    flatten: <T,>(styles: T): T => styles,
  },
  Platform: { OS: 'android' },
  View: 'View',
  Text: 'Text',
  Switch: 'Switch',
  TouchableOpacity: 'TouchableOpacity',
  ActivityIndicator: 'ActivityIndicator',
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

// Kabuk: görünürken başlık, gövde ve eylem alanını düz çizer (Modal/Pressable gerekmez).
jest.mock('../../components/common/ModalSheet', () => ({
  ModalSheet: ({
    visible,
    title,
    children,
    actions,
  }: {
    visible: boolean;
    title?: string;
    children?: React.ReactNode;
    actions?: React.ReactNode;
  }) => {
    const R = jest.requireActual('react');
    return visible
      ? R.createElement('View', null, R.createElement('Text', null, title), children, actions)
      : null;
  },
}));

jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr', t: (key: string) => key }),
}));

jest.mock('../../hooks/useHaptics', () => ({
  useHaptics: () => ({ light: jest.fn(), trigger: jest.fn() }),
}));

import { mockUseTheme } from '../helpers/themeMock';

jest.mock('../../contexts/ThemeContext', () => {
  const actual = jest.requireActual('../../contexts/ThemeContext');
  return { ...actual, useTheme: () => mockUseTheme() };
});

import { CaregiverPermissionsModal } from '../../screens/CaregiverScreen/components/CaregiverPermissionsModal';

const caregiver = {
  id: 'rel-1',
  caregiverName: 'Ayşe',
  caregiverEmail: 'ayse@example.com',
  canReceiveAlerts: true,
  canViewSchedule: false,
  canViewHistory: true,
} as never;

describe('CaregiverPermissionsModal', () => {
  const { colors } = mockUseTheme();

  it('izin satırları switch rolü ve mevcut durumla gelir', () => {
    const { UNSAFE_getAllByProps } = render(
      <CaregiverPermissionsModal
        visible
        caregiver={caregiver}
        onClose={jest.fn()}
        onSave={jest.fn()}
        colors={colors}
        language="tr"
      />
    );
    const rows = UNSAFE_getAllByProps({ accessibilityRole: 'switch' });
    expect(rows).toHaveLength(3);
    expect(rows.map(r => r.props.accessibilityState.checked)).toEqual([true, false, true]);
    expect(rows.map(r => r.props.accessibilityLabel)).toEqual([
      'Doz uyarıları',
      'İlaç takvimini görme',
      'Tedavi geçmişi ve raporlar',
    ]);
  });

  it('satıra dokunmak izni çevirir ve kaydet güncel izinleri gönderir', async () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    const onClose = jest.fn();
    const { UNSAFE_getAllByProps, getByText } = render(
      <CaregiverPermissionsModal
        visible
        caregiver={caregiver}
        onClose={onClose}
        onSave={onSave}
        colors={colors}
        language="tr"
      />
    );
    const rows = UNSAFE_getAllByProps({ accessibilityRole: 'switch' });
    fireEvent.press(rows[1]);
    await act(async () => {
      fireEvent.press(getByText('Yetkileri kaydet'));
    });
    expect(onSave).toHaveBeenCalledWith('rel-1', {
      canReceiveAlerts: true,
      canViewSchedule: true,
      canViewHistory: true,
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('vazgeç kaydetmeden kapatır', () => {
    const onSave = jest.fn();
    const onClose = jest.fn();
    const { getByText } = render(
      <CaregiverPermissionsModal
        visible
        caregiver={caregiver}
        onClose={onClose}
        onSave={onSave}
        colors={colors}
        language="tr"
      />
    );
    fireEvent.press(getByText('Vazgeç'));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
  });
});
