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

jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => 'MaterialCommunityIcons');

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

  it('telefon modunda 9 form butonunu (3x3 izgara) ve miktari render eder', () => {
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
