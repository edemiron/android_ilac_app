import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { MonthCalendarView } from '../../screens/StatisticsScreen/components/MonthCalendarView';
import { Medicine, ReminderTime, MedicineLog } from '../../types';

jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s, hairlineWidth: 1 },
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

// Ortak menü bileşenleri: tema bağlamı ve alttan açılan sayfa kabuğu taklit edilir.
jest.mock('../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      primary: '#0D9488',
      primaryLight: '#CCFBF1',
      text: '#0F172A',
      textOnPrimary: '#FFFFFF',
      textMuted: '#556579',
      textSecondary: '#475569',
    },
    isDark: false,
  }),
}));
jest.mock('../../components/common/ModalSheet', () => ({
  ModalSheet: (p: { visible: boolean; title?: string; children?: React.ReactNode }) =>
    p.visible ? require('react').createElement('ModalSheet', { title: p.title }, p.children) : null,
}));

import { ThemeColors } from '../../contexts/ThemeContext';

jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'tr',
    t: (key: string) => key,
  }),
}));

describe('MonthCalendarView', () => {
  const mockColors = {
    card: '#ffffff',
    border: '#e2e8f0',
    text: '#0f172a',
    textSecondary: '#64748b',
    textMuted: '#94a3b8',
    primary: '#4ecdc4',
    inputBackground: '#f8fafc',
  } as unknown as ThemeColors;

  const mockMedicines: Medicine[] = [
    {
      id: 'med-1',
      name: 'Parol 500mg',
      dosage: '1 tablet',
      frequency: 1,
      color: '#4ecdc4',
      startDate: '2026-08-01T00:00:00.000Z',
      isActive: true,
      createdAt: '2026-08-01T00:00:00.000Z',
      updatedAt: '2026-08-01T00:00:00.000Z',
    },
  ];

  const mockReminderTimes: ReminderTime[] = [
    {
      id: 'rt-1',
      medicineId: 'med-1',
      time: '09:00',
      isEnabled: true,
    },
  ];

  const mockMedicineLogs: MedicineLog[] = [
    {
      id: 'log-1',
      medicineId: 'med-1',
      reminderTimeId: 'rt-1',
      scheduledTime: '2026-08-15T09:00:00',
      status: 'taken',
      takenAt: '2026-08-15T09:02:00',
    },
  ];

  it('renders calendar weekdays and month navigation', () => {
    const { getByText } = render(
      <MonthCalendarView
        medicines={mockMedicines}
        reminderTimes={mockReminderTimes}
        medicineLogs={mockMedicineLogs}
        colors={mockColors}
        isDark={false}
      />
    );

    expect(getByText('Pzt')).toBeTruthy();
    expect(getByText('Sal')).toBeTruthy();
    expect(getByText('Çar')).toBeTruthy();
  });

  it('renders dose information when selecting a day with logs', () => {
    const { getByText } = render(
      <MonthCalendarView
        medicines={mockMedicines}
        reminderTimes={mockReminderTimes}
        medicineLogs={mockMedicineLogs}
        colors={mockColors}
        isDark={false}
      />
    );

    // Initial render displays today's schedule
    expect(getByText('Parol 500mg')).toBeTruthy();
  });

  const renderCalendar = () =>
    render(
      <MonthCalendarView
        medicines={mockMedicines}
        reminderTimes={mockReminderTimes}
        medicineLogs={mockMedicineLogs}
        colors={mockColors}
        isDark={false}
      />
    );

  it('ay okları ortak başlık düğmesidir: rol ve etiket taşır', () => {
    const { getByLabelText } = renderCalendar();
    expect(getByLabelText('Önceki ay').props.accessibilityRole).toBe('button');
    expect(getByLabelText('Sonraki ay').props.accessibilityRole).toBe('button');
  });

  it('seçili gün dolu göz: gün düğmesi seçili durumu söyler, gün seçilince seçim taşınır', () => {
    const { UNSAFE_getAllByProps } = renderCalendar();
    const days = () =>
      UNSAFE_getAllByProps({ accessibilityRole: 'button' }).filter(
        n => typeof n.type === 'string' && n.props.accessibilityState?.selected !== undefined
      );
    expect(days().filter(d => d.props.accessibilityState.selected)).toHaveLength(1);
    const target = days().find(d => !d.props.accessibilityState.selected)!;
    fireEvent.press(target);
    const selected = days().filter(d => d.props.accessibilityState.selected);
    expect(selected).toHaveLength(1);
    expect(selected[0].props.accessibilityLabel).toBe(target.props.accessibilityLabel);
  });

  it('"Dozları gör" doz listesini ortak alt sayfada açar', () => {
    const { getByText, queryByText, UNSAFE_queryByType } = renderCalendar();
    expect(UNSAFE_queryByType('ModalSheet' as never)).toBeNull();
    expect(queryByText('1 ilaç dozu')).toBeNull();
    fireEvent.press(getByText('Dozları gör'));
    expect(UNSAFE_queryByType('ModalSheet' as never)).not.toBeNull();
    expect(getByText('1 ilaç dozu')).toBeTruthy();
  });
});
