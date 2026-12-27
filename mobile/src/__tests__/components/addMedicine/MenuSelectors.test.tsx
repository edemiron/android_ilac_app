/**
 * "Dolu Göz" menü dili: kategori, renk, talimat, titreşim, stok birimi ve SKT hatırlatma
 * seçicileri ortak Chip/ToggleRow ile çizilir; rol ve durum ekran okuyucuya bildirilir.
 */
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  TextInput: 'TextInput',
  TouchableOpacity: 'TouchableOpacity',
  Platform: { OS: 'android' },
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s, hairlineWidth: 1 },
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');

jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: new Proxy({}, { get: () => '#000000' }),
    isDark: false,
  }),
}));
jest.mock('../../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr', t: (key: string) => key }),
}));
jest.mock('../../../components/common/MotiPressable', () => {
  const ReactLocal = require('react');
  return {
    MotiPressable: (props: { children?: React.ReactNode; [k: string]: unknown }) =>
      ReactLocal.createElement('MotiPressable', props, props.children),
  };
});
jest.mock('../../../components/common/MenuSwitch', () => ({ MenuSwitch: () => null }));
jest.mock('../../../stores/medicineStore', () => ({
  MEDICINE_COLORS: ['#FF6B6B', '#4ECDC4'],
  MEDICINE_CATEGORIES: [
    { key: 'painkiller', color: '#FF6B6B', emoji: '💊', label: 'Ağrı Kesici' },
    { key: 'vitamin', color: '#FFD93D', emoji: '💛', label: 'Vitamin/Takviye' },
  ],
}));

import { ColorPicker } from '../../../components/addMedicine/ColorPicker';
import { InstructionSelector } from '../../../components/addMedicine/InstructionSelector';
import { AdvancedSettingsSection } from '../../../components/addMedicine/AdvancedSettingsSection';
import { StockSection } from '../../../components/addMedicine/StockSection';
import { ExpirySection } from '../../../components/addMedicine/ExpirySection';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import type { AddMedicineFormState } from '../../../types/addMedicine.types';

const colors = new Proxy({}, { get: () => '#000000' }) as unknown as ThemeColors;

describe('ColorPicker', () => {
  it('kategori çipleri radio; seçili kategori checked, emoji metne karışmaz', () => {
    const onSelect = jest.fn();
    const onCategorySelect = jest.fn();
    const { getByLabelText, queryByText } = render(
      <ColorPicker
        value="#FF6B6B"
        onSelect={onSelect}
        category="painkiller"
        onCategorySelect={onCategorySelect}
        label="Tema rengi"
        colors={colors}
      />
    );

    const painkiller = getByLabelText('Ağrı Kesici');
    expect(painkiller.props.accessibilityRole).toBe('radio');
    expect(painkiller.props.accessibilityState.checked).toBe(true);
    expect(getByLabelText('Vitamin/Takviye').props.accessibilityState.checked).toBe(false);
    expect(queryByText(/💊/)).toBeNull();

    // Kategori seçmek ilaç rengini de kategori rengine çeker (eski davranış)
    fireEvent.press(getByLabelText('Vitamin/Takviye'));
    expect(onCategorySelect).toHaveBeenCalledWith('vitamin');
    expect(onSelect).toHaveBeenCalledWith('#FFD93D');
  });

  it('renk noktaları radio ve adlı; seçili renk adı görünür', () => {
    const onSelect = jest.fn();
    const { getByLabelText, getByText } = render(
      <ColorPicker value="#4ECDC4" onSelect={onSelect} label="Tema rengi" colors={colors} />
    );

    const turquoise = getByLabelText('Turkuaz');
    expect(turquoise.props.accessibilityRole).toBe('radio');
    expect(turquoise.props.accessibilityState.checked).toBe(true);
    expect(getByLabelText('Kırmızı').props.accessibilityState.checked).toBe(false);
    // Seçili rengin adı renge güvenmeden metinle de söylenir
    expect(getByText('Turkuaz')).toBeTruthy();

    fireEvent.press(getByLabelText('Kırmızı'));
    expect(onSelect).toHaveBeenCalledWith('#FF6B6B');
  });
});

describe('InstructionSelector', () => {
  it('talimat çipleri radio ve seçimi bildirir', () => {
    const onSelect = jest.fn();
    const { getByLabelText } = render(
      <InstructionSelector
        value="after_meal"
        onSelect={onSelect}
        options={[
          { value: 'any_time', label: 'Fark etmez' },
          { value: 'after_meal', label: 'Yemekten sonra' },
        ]}
        label="Kullanım talimatı"
        colors={colors}
      />
    );

    expect(getByLabelText('Yemekten sonra').props.accessibilityRole).toBe('radio');
    expect(getByLabelText('Yemekten sonra').props.accessibilityState.checked).toBe(true);
    fireEvent.press(getByLabelText('Fark etmez'));
    expect(onSelect).toHaveBeenCalledWith('any_time');
  });
});

describe('AdvancedSettingsSection', () => {
  const formState = { isCritical: false, vibrationPattern: 'soft' } as AddMedicineFormState;

  it('titreşim deseni çipleri radio; kritik ilaç anahtarı switch ve değeri çevirir', () => {
    const onPattern = jest.fn();
    const onCritical = jest.fn();
    const { getByLabelText } = render(
      <AdvancedSettingsSection
        formState={formState}
        onVibrationPatternChange={onPattern}
        onIsCriticalChange={onCritical}
        label="Özel titreşim ve hayati alarm"
        colors={colors}
        language="tr"
      />
    );

    expect(getByLabelText('Yumuşak').props.accessibilityState.checked).toBe(true);
    fireEvent.press(getByLabelText('Acil'));
    expect(onPattern).toHaveBeenCalledWith('urgent');

    const critical = getByLabelText('Hayati / kritik ilaç');
    expect(critical.props.accessibilityRole).toBe('switch');
    expect(critical.props.accessibilityState.checked).toBe(false);
    fireEvent.press(critical);
    expect(onCritical).toHaveBeenCalledWith(true);
  });
});

describe('StockSection ve ExpirySection', () => {
  it('stok birimi çipleri radio; -10 ve +10 düğmeleri etiketli', () => {
    const onUnit = jest.fn();
    const onCount = jest.fn();
    const { getByLabelText } = render(
      <StockSection
        enabled
        count={20}
        threshold={5}
        unit="kapsul"
        onEnabledChange={jest.fn()}
        onCountChange={onCount}
        onThresholdChange={jest.fn()}
        onUnitChange={onUnit}
        label="Stok takibi"
        colors={colors}
        language="tr"
      />
    );

    expect(getByLabelText('Kapsül').props.accessibilityState.checked).toBe(true);
    fireEvent.press(getByLabelText('Damla'));
    expect(onUnit).toHaveBeenCalledWith('damla');

    fireEvent.press(getByLabelText('Stok adedini 10 azalt'));
    expect(onCount).toHaveBeenCalledWith(10);
    fireEvent.press(getByLabelText('Stok adedini 10 artır'));
    expect(onCount).toHaveBeenCalledWith(30);
  });

  it('SKT hatırlatma süresi çipleri radio', () => {
    const onDays = jest.fn();
    const { getByLabelText } = render(
      <ExpirySection
        expiryDate="2027-06-01"
        expiryReminderDays={30}
        onExpiryDateChange={jest.fn()}
        onReminderDaysChange={onDays}
        label="Son kullanma tarihi"
        colors={colors}
        language="tr"
      />
    );

    expect(getByLabelText('1 ay').props.accessibilityState.checked).toBe(true);
    expect(getByLabelText('1 hafta').props.accessibilityState.checked).toBe(false);
    fireEvent.press(getByLabelText('3 ay'));
    expect(onDays).toHaveBeenCalledWith(90);
  });
});
