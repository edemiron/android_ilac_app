import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  StyleSheet: {
    create: <T,>(styles: T): T => styles,
    flatten: <T,>(styles: T): T => styles,
  },
  Platform: { OS: 'android', select: (obj: any) => obj.android ?? obj.default },
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  TextInput: 'TextInput',
  ScrollView: 'ScrollView',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  ActivityIndicator: 'ActivityIndicator',
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

// Ortak ScreenHeader ve ClinicalButton tema bağlamı ister.
jest.mock('../../contexts/ThemeContext', () => {
  const actual = jest.requireActual('../../contexts/ThemeContext');
  return { ...actual, useTheme: () => ({ colors: actual.lightColors, isDark: false }) };
});
// ScreenHeader -> ThemedText zinciri Kolay Mod mağazasını yüklemesin.
jest.mock('../../hooks/useSeniorMode', () => ({ useSeniorMode: jest.fn(() => false) }));

import { PinFormView } from '../../screens/SecurityScreen/components/PinFormView';

describe('PinFormView', () => {
  const mockColors = {
    background: '#0F172A',
    card: '#1E293B',
    text: '#FFFFFF',
    textSecondary: '#94A3B8',
    inputBackground: '#334155',
    primary: '#14B8A6',
    error: '#EF4444',
    success: '#10B981',
  } as any;

  const defaultProps = {
    pinMode: 'create' as const,
    onBack: jest.fn(),
    pin: '',
    onChangePin: jest.fn(),
    confirmPin: '',
    onChangeConfirmPin: jest.fn(),
    oldPin: '',
    onChangeOldPin: jest.fn(),
    showPin: false,
    onToggleShowPin: jest.fn(),
    hasPin: false,
    onSave: jest.fn(),
    onRemovePin: jest.fn(),
    colors: mockColors,
    language: 'tr',
  };

  it('renders create mode correctly', () => {
    const { getByText } = render(<PinFormView {...defaultProps} />);
    expect(getByText('6 haneli PIN belirleyin')).toBeTruthy();
    expect(getByText('Güvenlik PIN’i')).toBeTruthy();
    expect(getByText('PIN tekrar (doğrulama)')).toBeTruthy();
  });

  it('renders change mode with current PIN field', () => {
    const { getByText } = render(<PinFormView {...defaultProps} pinMode="change" hasPin={true} />);
    expect(getByText('PIN kodunu değiştirin')).toBeTruthy();
    expect(getByText('Mevcut PIN')).toBeTruthy();
    expect(getByText('PIN korumasını kaldır')).toBeTruthy();
  });

  it('toggles show/hide PIN when button is pressed', () => {
    const onToggleShowPin = jest.fn();
    const { getByText } = render(
      <PinFormView {...defaultProps} onToggleShowPin={onToggleShowPin} />
    );
    const toggleBtn = getByText('Göster');
    fireEvent.press(toggleBtn);
    expect(onToggleShowPin).toHaveBeenCalledTimes(1);
  });

  it('calls onBack when back button is pressed', () => {
    const onBack = jest.fn();
    const { getByLabelText } = render(<PinFormView {...defaultProps} onBack={onBack} />);
    const backBtn = getByLabelText('Geri Dön');
    fireEvent.press(backBtn);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('Kaydet düğmesi PIN tamamlanıp eşleşene kadar pasif, sonra onSave çağırır', () => {
    const onSave = jest.fn();
    const incomplete = render(<PinFormView {...defaultProps} onSave={onSave} pin="13579" />);
    expect(
      incomplete.getByLabelText('PIN’i kaydet ve kilidi aç').props.accessibilityState.disabled
    ).toBe(true);
    incomplete.unmount();

    const ready = render(
      <PinFormView {...defaultProps} onSave={onSave} pin="135790" confirmPin="135790" />
    );
    const save = ready.getByLabelText('PIN’i kaydet ve kilidi aç');
    expect(save.props.accessibilityState.disabled).toBe(false);
    fireEvent.press(save);
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('PIN kaldırma yalnız PIN varken görünür ve onRemovePin çağırır', () => {
    const onRemovePin = jest.fn();
    const none = render(<PinFormView {...defaultProps} pinMode="change" hasPin={false} />);
    expect(none.queryByText('PIN korumasını kaldır')).toBeNull();
    none.unmount();

    const { getByText } = render(
      <PinFormView {...defaultProps} pinMode="change" hasPin onRemovePin={onRemovePin} />
    );
    fireEvent.press(getByText('PIN korumasını kaldır'));
    expect(onRemovePin).toHaveBeenCalledTimes(1);
  });

  it.each([
    { showPin: false, hidden: true },
    { showPin: true, hidden: false },
  ])('PIN alanları yalnız "Göster" açıkken düz metin (showPin=$showPin)', ({ showPin, hidden }) => {
    const { UNSAFE_getAllByType } = render(
      <PinFormView {...defaultProps} pinMode="change" hasPin showPin={showPin} />
    );
    const fields = UNSAFE_getAllByType('TextInput' as any);

    expect(fields).toHaveLength(3);
    fields.forEach(field => {
      expect(field.props.secureTextEntry).toBe(hidden);
      // Parola alanı olunca parola yöneticisi PIN'i kaydetmeyi önermesin.
      expect(field.props.importantForAutofill).toBe('no');
    });
  });
});
