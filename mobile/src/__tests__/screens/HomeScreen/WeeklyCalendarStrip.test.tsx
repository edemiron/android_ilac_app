import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s },
}));

const mockColors = {
  primary: '#0D9488',
  primaryText: '#0F766E',
  textOnPrimary: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#64748B',
  success: '#059669',
  warning: '#D97706',
  error: '#B91C1C',
};

jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({ colors: mockColors, isDark: false }),
}));

jest.mock('../../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr' }),
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

const mockTrigger = jest.fn();
jest.mock('../../../hooks/useHaptics', () => ({
  useHaptics: () => ({ trigger: mockTrigger }),
}));

import { WeeklyCalendarStrip } from '../../../screens/HomeScreen/components/WeeklyCalendarStrip';

const flat = (style: unknown): Record<string, any> =>
  Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

describe('WeeklyCalendarStrip', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    // 9 Eylül 2026 Çarşamba; hafta 7–13 Eylül.
    jest.setSystemTime(new Date(2026, 8, 9, 12, 0, 0));
    mockTrigger.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('yedi gün radyo düğmesidir; yalnız seçili gün checked ve dolu gözdür', () => {
    const { UNSAFE_getAllByProps, getByText } = render(
      <WeeklyCalendarStrip selectedDate={new Date(2026, 8, 11)} onSelectDate={jest.fn()} />
    );

    // RN mock'unda kap 'accessible' sayılmadığı için rol prop'u doğrudan okunur.
    const days = UNSAFE_getAllByProps({ accessibilityRole: 'radio' });
    expect(days).toHaveLength(7);
    expect(days.filter(d => d.props.accessibilityState.checked)).toHaveLength(1);
    expect(days[4].props.accessibilityState.checked).toBe(true);

    // Seçili gün: dolu göz. Bugün (seçili değil): yalnız halka. Diğerleri: boş.
    const circle = (dayNumber: string) => flat(getByText(dayNumber).parent?.props.style);
    expect(circle('11').backgroundColor).toBe(mockColors.primary);
    expect(circle('11').minWidth).toBe(36);
    expect(circle('9').backgroundColor).toBeUndefined();
    expect(circle('9').borderColor).toBe(mockColors.primary);
    expect(circle('8').backgroundColor).toBeUndefined();
    expect(circle('8').borderColor).toBe('transparent');
  });

  it('etiket tarihi, bugünü ve doz özetini söyler', () => {
    const { getByLabelText } = render(
      <WeeklyCalendarStrip
        selectedDate={new Date(2026, 8, 9)}
        onSelectDate={jest.fn()}
        summaries={{
          '2026-09-09': {
            total: 3,
            taken: 2,
            skipped: 0,
            missed: 0,
            unmarked: 0,
            state: 'upcoming',
          },
        }}
      />
    );
    expect(getByLabelText('9 Eylül Çarşamba, bugün, 2/3 doz alındı')).toBeTruthy();
    expect(getByLabelText('10 Eylül Perşembe')).toBeTruthy();
  });

  it('günün işareti biçimiyle ayrılır ve kaçan doz sayısı okunur', () => {
    const { getByLabelText, UNSAFE_getAllByType } = render(
      <WeeklyCalendarStrip
        selectedDate={new Date(2026, 8, 9)}
        onSelectDate={jest.fn()}
        summaries={{
          '2026-09-07': { total: 6, taken: 4, skipped: 0, missed: 2, unmarked: 0, state: 'missed' },
          '2026-09-08': { total: 3, taken: 3, skipped: 0, missed: 0, unmarked: 0, state: 'taken' },
          '2026-09-09': {
            total: 3,
            taken: 1,
            skipped: 0,
            missed: 0,
            unmarked: 2,
            state: 'unmarked',
          },
          '2026-09-10': {
            total: 3,
            taken: 0,
            skipped: 0,
            missed: 0,
            unmarked: 0,
            state: 'upcoming',
          },
        }}
      />
    );
    expect(getByLabelText('7 Eylül Pazartesi, 4/6 doz alındı, 2 doz kaçtı')).toBeTruthy();
    expect(getByLabelText('8 Eylül Salı, 3/3 doz alındı')).toBeTruthy();
    expect(
      getByLabelText('9 Eylül Çarşamba, bugün, 1/3 doz alındı, 2 doz işaretlenmedi')
    ).toBeTruthy();
    // Bekleyen günde ikon yok, boş halka var.
    const icons = UNSAFE_getAllByType('Ionicons' as never).map(icon => icon.props.name);
    expect(icons).toEqual(['close', 'checkmark', 'help']);
  });

  it('güne dokununca dokunsal geri bildirim verir ve o günü bildirir', () => {
    const onSelectDate = jest.fn();
    const { getByLabelText } = render(
      <WeeklyCalendarStrip selectedDate={new Date(2026, 8, 9)} onSelectDate={onSelectDate} />
    );
    fireEvent.press(getByLabelText('10 Eylül Perşembe'));
    expect(mockTrigger).toHaveBeenCalledWith('selection');
    expect(onSelectDate).toHaveBeenCalledTimes(1);
    expect(onSelectDate.mock.calls[0][0].getDate()).toBe(10);
  });
});
