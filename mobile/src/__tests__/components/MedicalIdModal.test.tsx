import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

// Anahtar (MenuSwitch) tema ve dili bağlamdan alır.
jest.mock('../../contexts/ThemeContext', () => {
  const actual = jest.requireActual('../../contexts/ThemeContext');
  return { ...actual, useTheme: () => ({ colors: actual.lightColors, isDark: false }) };
});
jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr' }),
}));
jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  ScrollView: 'ScrollView',
  Modal: 'Modal',
  TextInput: 'TextInput',
  Switch: 'Switch',
  ActivityIndicator: 'ActivityIndicator',
  StyleSheet: {
    create: (s: any) => s,
    hairlineWidth: 1,
    flatten: (s: any) => s,
  },
  Linking: {
    openURL: jest.fn().mockResolvedValue(true),
  },
  Platform: {
    OS: 'android',
    select: (obj: any) => obj.android ?? obj.default,
  },
}));
jest.mock('../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: jest.fn() }),
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
// Chip dokunma bileşeni reanimated'a bağlı: testte düz host bileşeni.
jest.mock('../../components/common/MotiPressable', () => {
  const ReactLocal = require('react');
  return {
    MotiPressable: (props: { children?: React.ReactNode; [k: string]: unknown }) =>
      ReactLocal.createElement('MotiPressable', props, props.children),
  };
});
jest.mock('../../services/widgetService', () => ({
  updateWidgetData: jest.fn(),
  updateWidgetAdherence: jest.fn(),
}));

jest.mock('../../components/common/wheel', () => ({
  WheelDatePickerModal: ({ visible, onConfirm, onCancel }: any) => {
    const React = require('react');
    if (!visible) return null;
    return React.createElement(
      'View',
      { testID: 'wheel-date-picker-modal' },
      React.createElement('TouchableOpacity', {
        testID: 'confirm-wheel-date',
        accessibilityLabel: 'Tarihi Onayla',
        onPress: () => onConfirm('1985-06-20'),
      }),
      React.createElement('TouchableOpacity', {
        testID: 'cancel-wheel-date',
        accessibilityLabel: 'Tarihi İptal Et',
        onPress: onCancel,
      })
    );
  },
}));

import { Linking } from 'react-native';
import { MedicalIdModal } from '../../components/medicalId/MedicalIdModal';
import { useMedicalIdStore } from '../../stores/medicalIdStore';
import { useMedicineStore } from '../../stores/medicineStore';

const mockColors: any = {
  card: '#1E293B',
  border: '#334155',
  text: '#FFFFFF',
  textMuted: '#94A3B8',
  primary: '#0D9488',
};

describe('MedicalIdModal', () => {
  beforeEach(() => {
    useMedicalIdStore.getState().clearMedicalId();
    useMedicineStore.setState({ medicines: [] });
  });

  it('renders correctly with default empty profile', () => {
    const onClose = jest.fn();
    const { getByText } = render(
      <MedicalIdModal
        visible={true}
        onClose={onClose}
        colors={mockColors}
        isDark={true}
        language="tr"
      />
    );

    expect(getByText('Acil tıbbi kimlik kartı')).toBeTruthy();
    expect(getByText('112 acil çağrı yap')).toBeTruthy();
    expect(getByText('İsim girilmedi')).toBeTruthy();
    expect(getByText('Kan grubu')).toBeTruthy();
  });

  it('displays user medical details when populated', () => {
    useMedicalIdStore.getState().updateMedicalId({
      fullName: 'Enes Demir',
      bloodType: 'A+',
      allergies: ['Penisilin'],
      chronicConditions: ['Astım'],
    });

    const { getByText } = render(
      <MedicalIdModal
        visible={true}
        onClose={jest.fn()}
        colors={mockColors}
        isDark={true}
        language="tr"
      />
    );

    expect(getByText('Enes Demir')).toBeTruthy();
    expect(getByText('A+')).toBeTruthy();
    expect(getByText('Penisilin')).toBeTruthy();
    expect(getByText('Astım')).toBeTruthy();
  });

  it('calls onClose when close button is pressed', () => {
    const onClose = jest.fn();
    const { getByLabelText } = render(
      <MedicalIdModal
        visible={true}
        onClose={onClose}
        colors={mockColors}
        isDark={true}
        language="tr"
      />
    );

    const closeBtn = getByLabelText('Kapat');
    fireEvent.press(closeBtn);
    expect(onClose).toHaveBeenCalled();
  });

  it('formats birth date with calculated age in read mode', () => {
    useMedicalIdStore.getState().updateMedicalId({
      fullName: 'Enes Demir',
      birthDate: '1970-01-15',
      bloodType: 'A+',
    });

    const { getByText } = render(
      <MedicalIdModal
        visible={true}
        onClose={jest.fn()}
        colors={mockColors}
        isDark={true}
        language="tr"
      />
    );

    expect(getByText(/Doğum: 15 Ocak 1970/)).toBeTruthy();
  });

  it('allows opening wheel date picker and updating birth date in edit mode', () => {
    useMedicalIdStore.getState().updateMedicalId({
      fullName: 'Enes Demir',
      birthDate: '1970-01-15',
      bloodType: 'A+',
    });

    const { getByText, getByLabelText, queryByTestId } = render(
      <MedicalIdModal
        visible={true}
        onClose={jest.fn()}
        colors={mockColors}
        isDark={true}
        language="tr"
      />
    );

    // Switch to edit mode
    fireEvent.press(getByText('Kimlik bilgilerini düzenle'));

    // Verify date picker button exists and shows current date
    expect(getByText('15 Ocak 1970')).toBeTruthy();
    expect(getByText('1970-01-15')).toBeTruthy();

    // Wheel picker modal is closed initially
    expect(queryByTestId('wheel-date-picker-modal')).toBeNull();

    // Open wheel date picker modal
    fireEvent.press(getByLabelText('Doğum tarihi seçiciyi aç'));

    // Modal is now open
    expect(queryByTestId('wheel-date-picker-modal')).toBeTruthy();

    // Confirm new date
    fireEvent.press(getByLabelText('Tarihi Onayla'));

    // Form shows new updated date
    expect(getByText('1985-06-20')).toBeTruthy();
  });

  it('renders all blood group options with high contrast in dark mode and allows selecting a blood type', () => {
    const { getByText, getByLabelText } = render(
      <MedicalIdModal
        visible={true}
        onClose={jest.fn()}
        colors={mockColors}
        isDark={true}
        language="tr"
      />
    );

    // Switch to edit mode
    fireEvent.press(getByText('Kimlik bilgilerini düzenle'));

    // Verify all 8 blood types are present and accessible
    const bloodTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', '0+', '0-'];
    bloodTypes.forEach(bt => {
      expect(getByLabelText(`${bt} kan grubu`)).toBeTruthy();
    });

    // Select '0+'
    const oPlusBtn = getByLabelText('0+ kan grubu');
    fireEvent.press(oPlusBtn);

    // Kan grubu ortak Chip: tek seçim (radio), durum checked
    expect(oPlusBtn.props.accessibilityRole).toBe('radio');
    expect(oPlusBtn.props.accessibilityState).toMatchObject({ checked: true });

    // Save changes
    fireEvent.press(getByText('Kaydet'));

    // Verify store was updated
    expect(useMedicalIdStore.getState().data.bloodType).toBe('0+');
  });

  it('renders blood groups correctly in light mode with accessible labels', () => {
    const lightColors: any = {
      card: '#FFFFFF',
      border: '#E2E8F0',
      text: '#0F172A',
      textMuted: '#64748B',
      primary: '#0D9488',
    };

    const { getByText, getByLabelText } = render(
      <MedicalIdModal
        visible={true}
        onClose={jest.fn()}
        colors={lightColors}
        isDark={false}
        language="en"
      />
    );

    fireEvent.press(getByText('Edit medical ID'));

    const bMinusBtn = getByLabelText('B- blood type');
    expect(bMinusBtn).toBeTruthy();
    expect(bMinusBtn.props.accessibilityState).toMatchObject({ checked: false });

    fireEvent.press(bMinusBtn);
    expect(bMinusBtn.props.accessibilityState).toMatchObject({ checked: true });
  });

  it('112 düğmesi danger dolgulu ClinicalButton: basınca tel:112 açılır', () => {
    const { getByLabelText } = render(
      <MedicalIdModal visible={true} onClose={jest.fn()} language="tr" />
    );
    const call = getByLabelText('112 acil çağrı yap');
    expect(call.props.accessibilityRole).toBe('button');
    fireEvent.press(call);
    expect(Linking.openURL).toHaveBeenCalledWith('tel:112');
  });

  it('kan grubu seçenekleri radiogroup içinde 8 radio olarak okunur', () => {
    const { getByText, UNSAFE_queryAllByProps } = render(
      <MedicalIdModal visible={true} onClose={jest.fn()} language="tr" />
    );
    fireEvent.press(getByText('Kimlik bilgilerini düzenle'));
    expect(
      UNSAFE_queryAllByProps({ accessibilityRole: 'radiogroup' }).length
    ).toBeGreaterThanOrEqual(1);
    const radios = UNSAFE_queryAllByProps({ accessibilityRole: 'radio' }).filter(
      node => typeof node.type === 'string'
    );
    expect(radios).toHaveLength(8);
  });

  // Kart hiçbir yerde kilit ekranına yazılmıyor: ekran bunu vaat etmemeli.
  it.each([
    {
      language: 'tr' as const,
      edit: 'Kimlik bilgilerini düzenle',
      removedLabel: 'Kilit ekranında göster',
      note: 'Bu kart telefon kilitliyken görünmez. 112 ekiplerinin görebilmesi için bilgilerinizi telefonunuzun kendi acil durum bilgilerine de ekleyin.',
    },
    {
      language: 'en' as const,
      edit: 'Edit medical ID',
      removedLabel: 'Show on lock screen',
      note: "This card is not visible while your phone is locked. To let first responders see it, also add your details to your phone's own emergency information.",
    },
  ])(
    'kilit ekranı anahtarı yok, kartın kilitliyken görünmediği yazıyor ($language)',
    ({ language, edit, removedLabel, note }) => {
      const { getByText, queryByText, UNSAFE_queryAllByProps } = render(
        <MedicalIdModal visible={true} onClose={jest.fn()} language={language} />
      );
      fireEvent.press(getByText(edit));

      expect(queryByText(removedLabel)).toBeNull();
      expect(UNSAFE_queryAllByProps({ accessibilityRole: 'switch' })).toHaveLength(0);
      expect(getByText(note)).toBeTruthy();
    }
  );
});
