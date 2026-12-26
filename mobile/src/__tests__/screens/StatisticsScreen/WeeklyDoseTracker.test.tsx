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
// Chip ve DayEye ortak bileşenlerdir: tema bağlamı ve dokunma kabuğu taklit edilir.
jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      primary: '#0D9488',
      primaryLight: '#CCFBF1',
      text: '#0F172A',
      textOnPrimary: '#FFFFFF',
      textMuted: '#556579',
    },
    isDark: false,
  }),
}));
jest.mock('../../../components/common/MotiPressable', () => ({
  MotiPressable: (props: { children?: React.ReactNode }) =>
    require('react').createElement('MotiPressable', props, props.children),
}));

import { WeeklyDoseTracker } from '../../../screens/StatisticsScreen/components/WeeklyDoseTracker';
import { PeriodSelector } from '../../../screens/StatisticsScreen/components/PeriodSelector';
import type { DailyStatItem } from '../../../screens/StatisticsScreen/hooks/useStatisticsController';
import type { ThemeColors } from '../../../contexts/ThemeContext';

const colors = {
  primary: '#0D9488',
  primaryLight: '#CCFBF1',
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
      pending: 0,
    } as DailyStatItem;
  });
}

// Aylik donem: 2026-11-21 .. 2026-12-20 (30 gun); controller dailyStats'i 30 eleman verir
function makeMonthlyStats(): DailyStatItem[] {
  return Array.from({ length: 30 }, (_, i) => {
    const date = new Date(2026, 10, 21 + i, 12, 0, 0);
    return {
      date,
      taken: 2,
      skipped: 0,
      missed: 0,
      total: 2,
      hasData: true,
      adherenceRate: 100,
      pending: 0,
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

  it('30 elemanli (aylik) dailyStats ile yalniz son 7 gunu sutun yapar, son gun secili kalir', () => {
    const r = render(
      <WeeklyDoseTracker
        dailyStats={makeMonthlyStats()}
        colors={colors}
        isDark={false}
        language="tr"
      />
    );
    const days = dayButtons(r);
    expect(days).toHaveLength(7);
    expect(days[6].props.accessibilityState).toMatchObject({ selected: true });
    expect(days.filter(d => d.props.accessibilityState.selected)).toHaveLength(1);
    // Son gun 20 Aralik; ilk gorunen sutun 14 Aralik (30 gunun ilk 23 gunu gizli)
    expect(days[6].props.accessibilityLabel).toContain('20');
    expect(days[0].props.accessibilityLabel).toContain('14');
  });

  it('donem 7 -> 30 gune degisince secim bozulmaz: secilen gun korunur, yoksa son gun', () => {
    const r = renderTracker();
    fireEvent.press(dayButtons(r)[2]);
    expect(dayButtons(r)[2].props.accessibilityState).toMatchObject({ selected: true });
    r.rerender(
      <WeeklyDoseTracker
        dailyStats={makeMonthlyStats()}
        colors={colors}
        isDark={false}
        language="tr"
      />
    );
    const days = dayButtons(r);
    expect(days).toHaveLength(7);
    expect(days.filter(d => d.props.accessibilityState.selected)).toHaveLength(1);
    // 16 Aralik hala son 7 gunde: ayni tarih secili kalir
    expect(days[2].props.accessibilityState).toMatchObject({ selected: true });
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

  describe('bugun planli ama henuz alinmamis dozlar (log yok)', () => {
    // 20 Aralik: hic log yok, ama 3 doz planli -> Ana ekran "0/3"; takvim "ilac yoktu" DEMEMELI
    const pendingToday = (): DailyStatItem[] => {
      const stats = makeStats();
      stats[6] = { ...stats[6], taken: 0, missed: 0, total: 0, hasData: false, pending: 3 };
      return stats;
    };
    const renderPending = (language = 'tr') =>
      render(
        <WeeklyDoseTracker
          dailyStats={pendingToday()}
          colors={colors}
          isDark={false}
          language={language}
        />
      );

    it('detay metni "planlanmis ilac yoktu" yerine bekleyen dozu soyler', () => {
      const r = renderPending();
      expect(r.getByText('Bugün için 3 doz planlı, henüz alınan yok.')).toBeTruthy();
      expect(r.queryByText('Bu gün için planlanmış ilaç yoktu.')).toBeNull();
    });

    it('gun sutunu etiketi ve hap metni bekleyen dozu yansitir', () => {
      const r = renderPending();
      const today = dayButtons(r)[6];
      expect(today.props.accessibilityLabel).toContain('3 doz planlı, henüz alınan yok');
      expect(today.props.accessibilityLabel).not.toContain('planlanmış doz yok');
      expect(r.getByText('0/3')).toBeTruthy();
    });

    it('EN metni esdegerdir', () => {
      const r = renderPending('en');
      expect(r.getByText('3 doses scheduled for today, none taken yet.')).toBeTruthy();
    });

    it('gercekten dozu olmayan gun eski metni korur', () => {
      const r = renderTracker();
      fireEvent.press(dayButtons(r)[3]);
      expect(r.getByText('Bu gün için planlanmış ilaç yoktu.')).toBeTruthy();
    });

    it('kismen islenmis gunde bekleyen sayisi detaya eklenir', () => {
      const stats = makeStats();
      stats[6] = { ...stats[6], taken: 1, missed: 0, total: 1, adherenceRate: 100, pending: 2 };
      const r = render(
        <WeeklyDoseTracker dailyStats={stats} colors={colors} isDark={false} language="tr" />
      );
      expect(r.getByText('1 dozdan 1 tanesi alındı (%100 başarı), 2 doz bekliyor')).toBeTruthy();
    });

    it('bekleyen doz varken gun hapi "tamam" (1/1) gostermez; Ana ekranla ayni 1/3 der', () => {
      const stats = makeStats();
      stats[6] = { ...stats[6], taken: 1, missed: 0, total: 1, adherenceRate: 100, pending: 2 };
      const r = render(
        <WeeklyDoseTracker dailyStats={stats} colors={colors} isDark={false} language="tr" />
      );
      expect(r.getByText('1/3')).toBeTruthy();
      expect(r.queryByText('1/1')).toBeNull();
      expect(dayButtons(r)[6].props.accessibilityLabel).toContain(
        '1 dozdan 1 alındı, 2 doz bekliyor'
      );
      expect(r.UNSAFE_queryAllByProps({ name: 'checkmark-circle' })).toHaveLength(5);
    });
  });

  it('secili gun dolu goz: gun sayisi gozun icinde, secili degilse halkasiz yalin sayi', () => {
    const r = renderTracker();
    const selected = dayButtons(r)[6];
    const unselected = dayButtons(r)[0];
    const eye = (button: { findAllByType: (t: never) => { props: { style: unknown } }[] }) =>
      flat(button.findAllByType('View' as never)[1].props.style);
    expect(eye(selected).backgroundColor).toBe('#0D9488');
    expect(eye(selected).width).toBe(36);
    expect(eye(unselected).backgroundColor).toBeUndefined();
    // Gun sayisi gozun icinde metin olarak durur
    expect(r.getByText('20')).toBeTruthy();
    // Secili sutun primaryLight zemin alir; kenarlik kalinlasmaz
    expect(flat(selected.props.style).backgroundColor).toBe('#CCFBF1');
    expect(flat(selected.props.style).borderWidth).toBeUndefined();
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
    render(<PeriodSelector selectedPeriod="weekly" onSelectPeriod={onSelect} t={t} />);
  // Donem secici Chip'tir (segment degil): kabuk MotiPressable, rol radio.
  const radiosOf = (r: RenderResult) => r.UNSAFE_queryAllByType('MotiPressable' as never);

  it('radiogroup icinde iki radio; secili olan checked=true', () => {
    const r = renderSelector();
    expect(byRole(r, 'radiogroup')).toHaveLength(1);
    const radios = radiosOf(r);
    expect(radios).toHaveLength(2);
    expect(radios[0].props.accessibilityRole).toBe('radio');
    expect(radios[0].props.accessibilityState).toMatchObject({ checked: true });
    expect(radios[1].props.accessibilityState).toMatchObject({ checked: false });
  });

  it('dokununca onSelectPeriod cagrilir ve hedef en az 48dp yuksekliktedir', () => {
    const onSelect = jest.fn();
    const r = renderSelector(onSelect);
    const monthly = radiosOf(r)[1];
    fireEvent.press(monthly);
    expect(onSelect).toHaveBeenCalledWith('monthly');
    expect(flat(monthly.props.style).minHeight).toBeGreaterThanOrEqual(48);
  });
});
