/**
 * Istatistik kartlari — buyuk yazi olcegi yerlesimi ve bekleyen doz metni
 * - MedicineBreakdownList basligi %200 olcekte kirpilmaz (sarilir/kuculur)
 * - VitalCorrelationCard 3 olcum kutusunu buyuk yazida alt alta yigar
 * - HeroAdherenceCard log yokken "0/0 doz alindi" yerine dogru durumu soyler
 */

import React from 'react';
import { render } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  StyleSheet: {
    create: <T,>(s: T): T => s,
    hairlineWidth: 1,
    flatten: (s: unknown) => s,
  },
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('expo-linear-gradient', () => ({ LinearGradient: 'LinearGradient' }));
jest.mock('../../../components/common/CircularProgress', () => ({
  CircularProgress: 'CircularProgress',
}));

const mockUseLargeFontScale = jest.fn(() => false);
jest.mock('../../../hooks/useLargeFontScale', () => ({
  useLargeFontScale: () => mockUseLargeFontScale(),
}));

import { MedicineBreakdownList } from '../../../screens/StatisticsScreen/components/MedicineBreakdownList';
import { VitalCorrelationCard } from '../../../screens/StatisticsScreen/components/VitalCorrelationCard';
import { HeroAdherenceCard } from '../../../screens/StatisticsScreen/components/HeroAdherenceCard';
import type {
  MedicineBreakdownItem,
  OverallStats,
} from '../../../screens/StatisticsScreen/hooks/useStatisticsController';
import type { ThemeColors } from '../../../contexts/ThemeContext';

const colors = {
  primary: '#0D9488',
  card: '#FFFFFF',
  text: '#0F172A',
  textMuted: '#64748B',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
} as unknown as ThemeColors;

const flat = (style: unknown): Record<string, unknown> =>
  Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

describe('MedicineBreakdownList basligi', () => {
  const medicines = [
    {
      medicineId: 'm1',
      name: 'Test',
      color: '#0D9488',
      dosage: '',
      taken: 0,
      skipped: 0,
      missed: 0,
      total: 0,
      hasData: false,
      adherenceRate: 0,
    },
  ] as unknown as MedicineBreakdownItem[];

  it('baslik satiri sarilir ve baslik grubu/metin kuculebilir (kirpilmaz)', () => {
    const r = render(
      <MedicineBreakdownList medicines={medicines} colors={colors} isDark={false} language="tr" />
    );
    const title = r.getByText('İLAÇ BAZLI DİSİPLİN ANALİZİ');
    expect(flat(title.props.style).flexShrink).toBe(1);
    const group = title.parent!;
    expect(flat(group.props.style).flexShrink).toBe(1);
    expect(flat(group.props.style).minWidth).toBe(0);
    expect(flat(group.parent!.props.style).flexWrap).toBe('wrap');
  });
});

describe('VitalCorrelationCard olcum izgarasi', () => {
  const renderCard = () =>
    render(
      <VitalCorrelationCard
        medicines={[]}
        overallAdherenceRate={0}
        onOpenRecordVital={jest.fn()}
        colors={colors}
        isDark={false}
        language="tr"
      />
    );
  const grid = (r: ReturnType<typeof render>) => r.getByText('Tansiyon (Ort.)').parent!.parent!;

  afterEach(() => mockUseLargeFontScale.mockReturnValue(false));

  it('normal yazida 3 kutu yan yana (satir) kalir', () => {
    const r = renderCard();
    expect(flat(grid(r).props.style).flexDirection).toBe('row');
    expect(flat(r.getByText('Tansiyon (Ort.)').parent!.props.style).flex).toBe(1);
  });

  it('buyuk yazida kutular alt alta yigilir ve tam genislik alir', () => {
    mockUseLargeFontScale.mockReturnValue(true);
    const r = renderCard();
    expect(flat(grid(r).props.style).flexDirection).toBe('column');
    const box = flat(r.getByText('Tansiyon (Ort.)').parent!.props.style);
    expect(box.flex).toBe(0);
    expect(box.alignSelf).toBe('stretch');
    // Etiket metni korunur
    expect(r.getAllByText('Ölçüm Yok').length).toBe(3);
  });
});

describe('HeroAdherenceCard bos/bekleyen durum', () => {
  const stats = (over: Partial<OverallStats>): OverallStats => ({
    taken: 0,
    skipped: 0,
    missed: 0,
    total: 0,
    hasData: false,
    adherenceRate: 0,
    currentStreak: 0,
    bestStreak: 0,
    pendingToday: 0,
    ...over,
  });
  const renderHero = (o: OverallStats, language = 'tr') =>
    render(
      <HeroAdherenceCard
        overallStats={o}
        selectedPeriod="weekly"
        colors={colors}
        isDark={false}
        language={language}
      />
    );

  it('log yok ama bugun planli doz var: "0/0" yerine bekleyen dozu soyler', () => {
    const r = renderHero(stats({ pendingToday: 3 }));
    expect(r.getByText('Bugün 3 doz planlı, henüz alınan yok')).toBeTruthy();
    expect(r.queryByText(/0\/0/)).toBeNull();
  });

  it('log da plan da yok: "0/0 doz alindi" gosterilmez', () => {
    const r = renderHero(stats({}));
    expect(r.getByText('Bu dönemde kayıtlı doz yok')).toBeTruthy();
    expect(r.queryByText(/0\/0/)).toBeNull();
  });

  it('veri yok: kirmizi "Gelistirilmesi Gereken Uyum" yerine notr "Henuz veri yok" ve bos halka', () => {
    const r = renderHero(stats({}));
    expect(r.getByText('Henüz veri yok')).toBeTruthy();
    expect(r.queryByText('Geliştirilmesi Gereken Uyum')).toBeNull();
    // Rozet rengi hata (kirmizi) degil notr (textMuted)
    const badgeText = flat(r.getByText('Henüz veri yok').props.style);
    expect(badgeText.color).toBe(colors.textMuted);
    expect(badgeText.color).not.toBe(colors.error);
    // Daire "bos" modda: %0 uydurulmaz
    const ring = r.UNSAFE_getByType('CircularProgress' as unknown as React.ComponentType);
    expect(ring.props.empty).toBe(true);
    expect(flat(ring.props).textColor).toBe(colors.textMuted);
  });

  it('veri yok + EN: "No data yet"', () => {
    const r = renderHero(stats({}), 'en');
    expect(r.getByText('No data yet')).toBeTruthy();
    expect(r.queryByText('Needs Attention')).toBeNull();
  });

  it('veri varken dusuk uyum hala "Gelistirilmesi Gereken Uyum" ve dolu halka', () => {
    const r = renderHero(
      stats({ taken: 1, missed: 3, total: 4, hasData: true, adherenceRate: 25 })
    );
    expect(r.getByText('Geliştirilmesi Gereken Uyum')).toBeTruthy();
    expect(r.queryByText('Henüz veri yok')).toBeNull();
    const ring = r.UNSAFE_getByType('CircularProgress' as unknown as React.ComponentType);
    expect(ring.props.empty).toBe(false);
    expect(ring.props.percentage).toBe(25);
  });

  it('veri varken "alinan/planlanan doz alindi" korunur', () => {
    const r = renderHero(stats({ taken: 3, total: 4, hasData: true, adherenceRate: 75 }));
    expect(r.getByText('3/4 doz alındı')).toBeTruthy();
  });

  it('EN esdegerdir', () => {
    const r = renderHero(stats({ pendingToday: 2 }), 'en');
    expect(r.getByText('2 doses scheduled today, none taken yet')).toBeTruthy();
  });
});
