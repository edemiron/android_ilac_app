/**
 * WeeklyDoseTracker + PeriodSelector — erisilebilirlik ve yerlesim sozlesmesi
 * - Haftalik serit yatay ScrollView degil 7 esit sutun (bugun hicbir olcekte kirpilmaz)
 * - Her gun sutunu secili durumu ve doz bilgisini TalkBack'e verir
 * - Donem secici radiogroup/radio olarak okunur
 */

import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

// Bu depoda testler gercek RN yerine string host bilesenleriyle calisir.
jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  ScrollView: 'ScrollView',
  TouchableOpacity: 'TouchableOpacity',
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: (s: unknown) => s,
  },
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

import { WeeklyDoseTracker } from '../../../screens/StatisticsScreen/components/WeeklyDoseTracker';
import { PeriodSelector } from '../../../screens/StatisticsScreen/components/PeriodSelector';
import type { DailyStatItem } from '../../../screens/StatisticsScreen/hooks/useStatisticsController';
import type { ThemeColors } from '../../../contexts/ThemeContext';

const colors = {
  primary: '#0D9488',
  card: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
} as unknown as ThemeColors;

// 2026-12-14 (Pazartesi) .. 2026-12-20 (Pazar)
function makeStats(): DailyStatItem[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(2026, 11, 14 + i, 12, 0, 0);
    const total = i === 3 ? 0 : 4;
    const taken = i === 6 ? 3 : i === 3 ? 0 : 4;
    return {
      date,
      taken,
      skipped: 0,
      missed: total - taken,
      total,
      hasData: total > 0,
      adherenceRate: total === 0 ? 0 : Math.round((taken / total) * 100),
    } as DailyStatItem;
  });
}

type RenderResult = ReturnType<typeof render>;
const byRole = (r: RenderResult, role: string) =>
  r.UNSAFE_queryAllByProps({ accessibilityRole: role });
const flat = (style: unknown): Record<string, unknown> =>
  Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

describe('WeeklyDoseTracker', () => {
  const renderTracker = (language = 'tr') =>
    render(
      <WeeklyDoseTracker
        dailyStats={makeStats()}
        colors={colors}
        isDark={false}
        language={language}
      />
    );
  const dayButtons = (r: RenderResult) => byRole(r, 'button');

  it('yatay ScrollView kullanmaz (7 sabit sutun)', () => {
    const r = renderTracker();
    expect(r.UNSAFE_queryByType('ScrollView' as never)).toBeNull();
  });

  it('son gun secili button olarak bulunur ve doz bilgisini etikette tasir', () => {
    const r = renderTracker();
    const days = dayButtons(r);
    expect(days).toHaveLength(7);
    expect(days[6].props.accessibilityLabel).toContain('dozdan');
    expect(days[6].props.accessibilityLabel).toContain('4 dozdan 3 alındı');
    expect(days[6].props.accessibilityState).toMatchObject({ selected: true });
    expect(days[0].props.accessibilityState).toMatchObject({ selected: false });
  });

  it('planlanmis dozu olmayan gun "planlanmış doz yok" etiketini tasir', () => {
    expect(dayButtons(renderTracker())[3].props.accessibilityLabel).toContain('planlanmış doz yok');
  });

  it('EN etiketleri esdegerdir', () => {
    const days = dayButtons(renderTracker('en'));
    expect(days[6].props.accessibilityLabel).toContain('3 of 4 doses taken');
    expect(days[3].props.accessibilityLabel).toContain('no doses scheduled');
  });

  it('bir gune dokununca detay basligi ve secili durum degisir', () => {
    const r = renderTracker();
    expect(r.getByText('20 Aralık Pazar')).toBeTruthy();
    fireEvent.press(dayButtons(r)[0]);
    expect(r.getByText('14 Aralık Pazartesi')).toBeTruthy();
    expect(r.queryByText('20 Aralık Pazar')).toBeNull();
    expect(dayButtons(r)[0].props.accessibilityState).toMatchObject({ selected: true });
    expect(dayButtons(r)[6].props.accessibilityState).toMatchObject({ selected: false });
  });

  it('gun sutunlari esit paylasir (flex:1), sabit minWidth tasimaz, hedef >=48dp', () => {
    const style = flat(dayButtons(renderTracker())[0].props.style);
    expect(style.flex).toBe(1);
    expect(style.minWidth).toBe(0);
    expect(style.minHeight).toBeGreaterThanOrEqual(48);
  });
});

describe('PeriodSelector', () => {
  const t = ((key: string) => key) as unknown as React.ComponentProps<typeof PeriodSelector>['t'];
  const renderSelector = (onSelect = jest.fn()) =>
    render(
      <PeriodSelector selectedPeriod="weekly" onSelectPeriod={onSelect} colors={colors} t={t} />
    );

  it('radiogroup icinde iki radio; secili olan checked=true', () => {
    const r = renderSelector();
    expect(byRole(r, 'radiogroup')).toHaveLength(1);
    const radios = byRole(r, 'radio');
    expect(radios).toHaveLength(2);
    expect(radios[0].props.accessibilityState).toMatchObject({ checked: true });
    expect(radios[1].props.accessibilityState).toMatchObject({ checked: false });
  });

  it('dokununca onSelectPeriod cagrilir ve hedef en az 48dp yuksekliktedir', () => {
    const onSelect = jest.fn();
    const r = renderSelector(onSelect);
    const monthly = byRole(r, 'radio')[1];
    fireEvent.press(monthly);
    expect(onSelect).toHaveBeenCalledWith('monthly');
    expect(flat(monthly.props.style).minHeight).toBeGreaterThanOrEqual(48);
  });
});
