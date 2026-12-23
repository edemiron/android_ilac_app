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

    expect(getByText('Her Gün')).toBeTruthy();
    expect(getByText('Belirli Günler')).toBeTruthy();
    expect(getByText('Aralıklı')).toBeTruthy();
    expect(getByText('Döngü (Kür)')).toBeTruthy();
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

    fireEvent.press(getByText('Belirli Günler'));
    expect(onScheduleTypeChange).toHaveBeenCalledWith('specific_days');
  });

  it('shows days of week selector when specific_days is selected', () => {
    const onSpecificDaysChange = jest.fn();

    const { getByText } = render(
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
      ['5 Gün', '2026-01-14'],
      ['7 Gün (Antibiyotik)', '2026-01-16'],
      ['14 Gün', '2026-01-23'],
      ['1 Ay', '2026-02-08'],
    ])(
      '"%s" -> bugün dahil tam süre kadar doz günü: endDate %s (yerel gün anahtarı)',
      (label, key) => {
        const onEndDateChange = jest.fn();
        const { getByText } = renderWith(onEndDateChange);
        fireEvent.press(getByText(label));
        expect(onEndDateChange).toHaveBeenCalledWith(key);
      }
    );

    it("seçili süre chip'i yalnızca tam eşleşen bitiş gününde vurgulanır", () => {
      const { getByText } = renderWith(jest.fn(), '2026-01-16');
      const style = (label: string) => JSON.stringify(getByText(label).parent?.props.style);
      expect(style('7 Gün (Antibiyotik)')).toContain(mockColors.primary);
      expect(style('5 Gün')).not.toContain('"backgroundColor":"#4ecdc4"');
    });

    it('eski ISO kaydı (yerel 01:30) yine doğru çipi vurgular ve alt yazı göstermez', () => {
      const legacyIso = new Date(2026, 0, 16, 1, 30).toISOString();
      const { getByText, queryByText } = renderWith(jest.fn(), legacyIso);
      const style = (label: string) => JSON.stringify(getByText(label).parent?.props.style);
      expect(style('7 Gün (Antibiyotik)')).toContain(mockColors.primary);
      expect(queryByText(/Bitiş:/)).toBeNull();
    });

    it('hiçbir çip eşleşmiyorsa mevcut bitiş tarihi alt yazıyla gösterilir', () => {
      const { getByText } = renderWith(jest.fn(), '2026-02-19');
      expect(getByText('Bitiş: 19.02.2026')).toBeTruthy();
      const style = (label: string) => JSON.stringify(getByText(label).parent?.props.style);
      for (const label of ['Süresiz', '5 Gün', '7 Gün (Antibiyotik)', '14 Gün', '1 Ay']) {
        expect(style(label)).not.toContain('"backgroundColor":"#4ecdc4"');
      }
    });

    it("endDate null: 'Süresiz' seçili, alt yazı yok", () => {
      const { getByText, queryByText } = renderWith(jest.fn(), null);
      expect(JSON.stringify(getByText('Süresiz').parent?.props.style)).toContain(
        mockColors.primary
      );
      expect(queryByText(/Bitiş:/)).toBeNull();
    });

    it('ayrıştırılamayan endDate alt yazı üretmez', () => {
      const { queryByText } = renderWith(jest.fn(), 'abc');
      expect(queryByText(/Bitiş:/)).toBeNull();
    });
  });
});
