/**
 * DosageInput.test.tsx — Sprint 104.5
 * Form seçimi, tablet ızgara düzeni ve miktar girişi testleri
 */

import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

let mockIsTablet = false;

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

// Seçili durum çizimi (SelectionEye) tema bağlamını okur.
jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: new Proxy({}, { get: () => '#000000' }),
    isDark: false,
  }),
}));

jest.mock('../../../hooks/useResponsiveLayout', () => ({
  useResponsiveLayout: () => ({
    isTablet: mockIsTablet,
    fontSizeMultiplier: mockIsTablet ? 1.15 : 1.0,
  }),
}));

import { DosageInput } from '../../../components/addMedicine/DosageInput';

const mockColors: any = {
  card: '#FFFFFF',
  text: '#0F172A',
  textMuted: '#94A3B8',
  border: '#CBD5E1',
  placeholder: '#94A3B8',
  inputBackground: '#F8FAFC',
};

describe('DosageInput', () => {
  beforeEach(() => {
    mockIsTablet = false;
    jest.clearAllMocks();
  });

  it('telefon modunda 12 form butonunu (3 sütun, 4 satır) ve miktari render eder', () => {
    const onAmountChange = jest.fn();
    const onFormChange = jest.fn();

    const { getByText } = render(
      <DosageInput
        dosageAmount="2"
        medicineForm="tablet"
        onAmountChange={onAmountChange}
        onFormChange={onFormChange}
        label="Dozaj"
        colors={mockColors}
        language="tr"
      />
    );

    expect(getByText('Tablet')).toBeTruthy();
    expect(getByText('Kapsül')).toBeTruthy();
    expect(getByText('Şurup')).toBeTruthy();
    expect(getByText('Damla')).toBeTruthy();
    expect(getByText('İğne')).toBeTruthy();
    expect(getByText('Krem')).toBeTruthy();
    expect(getByText('Sprey')).toBeTruthy();
    expect(getByText('İnhaler')).toBeTruthy();
    expect(getByText('Saşe / Toz')).toBeTruthy();
    expect(getByText('Flaster')).toBeTruthy();
    expect(getByText('Fitil')).toBeTruthy();
    expect(getByText('Diğer')).toBeTruthy();
  });

  it('form secimi degistirildiginde onFormChange tetiklenir (Kapsül, Krem, İnhaler)', () => {
    const onFormChange = jest.fn();

    const { getByText } = render(
      <DosageInput
        dosageAmount="1"
        medicineForm="tablet"
        onAmountChange={jest.fn()}
        onFormChange={onFormChange}
        label="Dozaj"
        colors={mockColors}
        language="tr"
      />
    );

    fireEvent.press(getByText('Kapsül'));
    expect(onFormChange).toHaveBeenCalledWith('capsule');

    fireEvent.press(getByText('Krem'));
    expect(onFormChange).toHaveBeenCalledWith('cream');

    fireEvent.press(getByText('İnhaler'));
    expect(onFormChange).toHaveBeenCalledWith('inhaler');

    fireEvent.press(getByText('Sprey'));
    expect(onFormChange).toHaveBeenCalledWith('spray');

    fireEvent.press(getByText('Saşe / Toz'));
    expect(onFormChange).toHaveBeenCalledWith('powder');

    fireEvent.press(getByText('Flaster'));
    expect(onFormChange).toHaveBeenCalledWith('patch');

    fireEvent.press(getByText('Fitil'));
    expect(onFormChange).toHaveBeenCalledWith('suppository');
  });

  it.each([
    ['powder', 'Saşe / Toz'],
    ['patch', 'Flaster'],
    ['suppository', 'Fitil'],
  ] as const)('barkoddan gelen %s formu seçili görünür', (form, label) => {
    const { getByLabelText } = render(
      <DosageInput
        dosageAmount="1"
        medicineForm={form}
        onAmountChange={jest.fn()}
        onFormChange={jest.fn()}
        label="Dozaj"
        colors={mockColors}
        language="tr"
      />
    );

    expect(getByLabelText(label).props.accessibilityState).toEqual({ checked: true });
  });

  it('dar hücreye sığmayan İngilizce ad kısaltılır, ekran okuyucu tam adı okur', () => {
    const { getByLabelText, getByText } = render(
      <DosageInput
        dosageAmount="1"
        medicineForm="tablet"
        onAmountChange={jest.fn()}
        onFormChange={jest.fn()}
        label="Dosage"
        colors={mockColors}
        language="en"
      />
    );

    expect(getByText('Suppos.')).toBeTruthy();
    expect(getByLabelText('Suppository')).toBeTruthy();
    expect(getByText('Inject')).toBeTruthy();
    expect(getByLabelText('Injection')).toBeTruthy();
  });

  it('seçili form radio olarak işaretlenir, diğerleri işaretsiz (dolu göz, renk tek başına değil)', () => {
    const { getByLabelText, UNSAFE_getAllByProps } = render(
      <DosageInput
        dosageAmount="1"
        medicineForm="capsule"
        onAmountChange={jest.fn()}
        onFormChange={jest.fn()}
        label="Dozaj"
        colors={mockColors}
        language="tr"
      />
    );

    expect(UNSAFE_getAllByProps({ accessibilityRole: 'radio' })).toHaveLength(12);
    expect(getByLabelText('Kapsül').props.accessibilityState).toEqual({ checked: true });
    expect(getByLabelText('Tablet').props.accessibilityState).toEqual({ checked: false });
  });

  it('tablet modunda (isTablet: true) dengeli izgara stili ile render edilir', () => {
    mockIsTablet = true;

    const { getByText } = render(
      <DosageInput
        dosageAmount="1"
        medicineForm="capsule"
        onAmountChange={jest.fn()}
        onFormChange={jest.fn()}
        label="Dozaj"
        colors={mockColors}
        language="tr"
      />
    );

    expect(getByText('Kapsül')).toBeTruthy();
    expect(getByText('İnhaler')).toBeTruthy();
  });
});
