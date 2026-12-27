import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { ScheduleSelector } from '../../../components/addMedicine/ScheduleSelector';

jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  TextInput: 'TextInput',
  ScrollView: 'ScrollView',
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s, hairlineWidth: 1 },
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

// Seçim çipleri (common/Chip) tema bağlamını okur ve MotiPressable ile dokunulur.
jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: new Proxy({}, { get: () => '#000000' }),
    isDark: false,
  }),
}));
jest.mock('../../../components/common/MotiPressable', () => {
  const ReactLocal = require('react');
  return {
    MotiPressable: (props: { children?: React.ReactNode; [k: string]: unknown }) =>
      ReactLocal.createElement('MotiPressable', props, props.children),
  };
});

jest.mock('../../../contexts/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'tr',
    t: (key: string) => key,
  }),
}));

import { ThemeColors } from '../../../contexts/ThemeContext';

describe('ScheduleSelector', () => {
  const mockColors = {
    card: '#ffffff',
    border: '#e2e8f0',
    text: '#0f172a',
    textSecondary: '#64748b',
    primary: '#4ecdc4',
    inputBackground: '#f8fafc',
  } as unknown as ThemeColors;

  it('renders all schedule types', () => {
    const onScheduleTypeChange = jest.fn();

    const { getByText } = render(
      <ScheduleSelector
        scheduleType="daily"
        specificDays={[1, 3, 5]}
        intervalDays={2}
        cycleDaysOn={21}
        cycleDaysOff={7}
        endDate={null}
        onScheduleTypeChange={onScheduleTypeChange}
        onSpecificDaysChange={jest.fn()}
        onIntervalDaysChange={jest.fn()}
        onCycleChange={jest.fn()}
        onEndDateChange={jest.fn()}
        colors={mockColors}
      />
    );

    expect(getByText('Her gün')).toBeTruthy();
    expect(getByText('Belirli günler')).toBeTruthy();
    expect(getByText('Aralıklı')).toBeTruthy();
    expect(getByText('Döngü (kür)')).toBeTruthy();
  });

  it('triggers onScheduleTypeChange when tab is clicked', () => {
    const onScheduleTypeChange = jest.fn();

    const { getByText } = render(
      <ScheduleSelector
        scheduleType="daily"
        specificDays={[1, 3, 5]}
        intervalDays={2}
        cycleDaysOn={21}
        cycleDaysOff={7}
        endDate={null}
        onScheduleTypeChange={onScheduleTypeChange}
        onSpecificDaysChange={jest.fn()}
        onIntervalDaysChange={jest.fn()}
        onCycleChange={jest.fn()}
        onEndDateChange={jest.fn()}
        colors={mockColors}
      />
    );

    fireEvent.press(getByText('Belirli günler'));
    expect(onScheduleTypeChange).toHaveBeenCalledWith('specific_days');
  });

  it('takvim türü tek seçimdir: seçili olan radio + checked, diğerleri checked değil', () => {
    const { getByLabelText } = render(
      <ScheduleSelector
        scheduleType="cycle"
        specificDays={[1]}
        intervalDays={2}
        cycleDaysOn={21}
        cycleDaysOff={7}
        endDate={null}
        onScheduleTypeChange={jest.fn()}
        onSpecificDaysChange={jest.fn()}
        onIntervalDaysChange={jest.fn()}
        onCycleChange={jest.fn()}
        onEndDateChange={jest.fn()}
        colors={mockColors}
      />
    );

    const cycle = getByLabelText('Döngü (kür)');
    expect(cycle.props.accessibilityRole).toBe('radio');
    expect(cycle.props.accessibilityState.checked).toBe(true);
    expect(getByLabelText('Her gün').props.accessibilityState.checked).toBe(false);
    // Döngü hazır seçimlerinden eşleşen seçili
    expect(getByLabelText('21 gün al + 7 gün ara').props.accessibilityState.checked).toBe(true);
    expect(getByLabelText('28 gün kesintisiz').props.accessibilityState.checked).toBe(false);
  });

  it('shows days of week selector when specific_days is selected', () => {
    const onSpecificDaysChange = jest.fn();

    const { getByText, getByLabelText } = render(
      <ScheduleSelector
        scheduleType="specific_days"
        specificDays={[1, 3, 5]}
        intervalDays={2}
        cycleDaysOn={21}
        cycleDaysOff={7}
        endDate={null}
        onScheduleTypeChange={jest.fn()}
        onSpecificDaysChange={onSpecificDaysChange}
        onIntervalDaysChange={jest.fn()}
        onCycleChange={jest.fn()}
        onEndDateChange={jest.fn()}
        colors={mockColors}
      />
    );

    expect(getByText('Pzt')).toBeTruthy();
    expect(getByText('Sal')).toBeTruthy();
    // Çoklu seçim: günler checkbox olarak bildirilir
    expect(getByLabelText('Pzt').props.accessibilityRole).toBe('checkbox');
    expect(getByLabelText('Pzt').props.accessibilityState.checked).toBe(true);
    expect(getByLabelText('Sal').props.accessibilityState.checked).toBe(false);

    fireEvent.press(getByText('Sal'));
    expect(onSpecificDaysChange).toHaveBeenCalledWith([1, 3, 5, 2]);
  });
  describe('tedavi bitiş tarihi hazır süreleri (bitiş günü kapsayıcı)', () => {
    const renderWith = (onEndDateChange: jest.Mock, endDate: string | null = null) =>
      render(
        <ScheduleSelector
          scheduleType="daily"
          specificDays={[1, 3, 5]}
          intervalDays={2}
          cycleDaysOn={21}
          cycleDaysOff={7}
          endDate={endDate}
          onScheduleTypeChange={jest.fn()}
          onSpecificDaysChange={jest.fn()}
          onIntervalDaysChange={jest.fn()}
          onCycleChange={jest.fn()}
          onEndDateChange={onEndDateChange}
          colors={mockColors}
        />
      );

    beforeEach(() => {
      jest.useFakeTimers().setSystemTime(new Date(2026, 0, 10, 23, 30, 0));
    });
    afterEach(() => {
      jest.useRealTimers();
    });

    it.each([
      ['5 gün', '2026-01-14'],
      ['7 gün (antibiyotik)', '2026-01-16'],
      ['14 gün', '2026-01-23'],
      ['1 ay', '2026-02-08'],
    ])(
      '"%s" -> bugün dahil tam süre kadar doz günü: endDate %s (yerel gün anahtarı)',
      (label, key) => {
        const onEndDateChange = jest.fn();
        const { getByText } = renderWith(onEndDateChange);
        fireEvent.press(getByText(label));
        expect(onEndDateChange).toHaveBeenCalledWith(key);
      }
    );

    // Seçili durum ekran okuyucuya `checked` olarak bildirilir (stil yapısına bağlı değil).
    const isChecked = (utils: ReturnType<typeof renderWith>, label: string) =>
      utils.getByLabelText(label).props.accessibilityState.checked;

    it("seçili süre chip'i yalnızca tam eşleşen bitiş gününde seçilidir", () => {
      const utils = renderWith(jest.fn(), '2026-01-16');
      expect(isChecked(utils, '7 gün (antibiyotik)')).toBe(true);
      expect(isChecked(utils, '5 gün')).toBe(false);
      expect(isChecked(utils, 'Süresiz')).toBe(false);
    });

    it('eski ISO kaydı (yerel 01:30) yine doğru çipi seçer ve alt yazı göstermez', () => {
      const legacyIso = new Date(2026, 0, 16, 1, 30).toISOString();
      const utils = renderWith(jest.fn(), legacyIso);
      expect(isChecked(utils, '7 gün (antibiyotik)')).toBe(true);
      expect(utils.queryByText(/Bitiş:/)).toBeNull();
    });

    it('hiçbir çip eşleşmiyorsa mevcut bitiş tarihi alt yazıyla gösterilir', () => {
      const utils = renderWith(jest.fn(), '2026-02-19');
      expect(utils.getByText('Bitiş: 19.02.2026')).toBeTruthy();
      for (const label of ['Süresiz', '5 gün', '7 gün (antibiyotik)', '14 gün', '1 ay']) {
        expect(isChecked(utils, label)).toBe(false);
      }
    });

    it("endDate null: 'Süresiz' seçili, alt yazı yok", () => {
      const utils = renderWith(jest.fn(), null);
      expect(isChecked(utils, 'Süresiz')).toBe(true);
      expect(utils.queryByText(/Bitiş:/)).toBeNull();
    });

    it('ayrıştırılamayan endDate alt yazı üretmez', () => {
      const { queryByText } = renderWith(jest.fn(), 'abc');
      expect(queryByText(/Bitiş:/)).toBeNull();
    });
  });
});
