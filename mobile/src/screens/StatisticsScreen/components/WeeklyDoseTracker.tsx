/**
 * WeeklyDoseTracker — Günlük Doz Takip Çubukları & Haftalık Analiz
 *
 * 2026 Modern Visual Tracker:
 * - Kriptik borsa çizgisi yerine gün gün net ilaç uyum kapsülleri
 * - Planlanmamış günler ile tam/kısmi alınan günleri ayırt eden akıllı renk paleti
 * - Seçilen güne göre interaktif detay vurgusu
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { format } from 'date-fns';
import { tr, enUS } from 'date-fns/locale';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type { DailyStatItem } from '../hooks/useStatisticsController';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { compositeOver, ensureContrast } from '../../../theme/contrast';
import { inkOnComposite, primaryTintInk } from '../../../theme/primaryTint';

// 7 sutunlu satirda 320dp'de bile sigmasi icin gun metinlerinin yazi olcegi tavani
const DAY_TEXT_MAX_FONT_SCALE = 1.5;

// Doz kapsulu ton renkleri (RGB) ve opakliklari: yazi/ikon bu tonlu zeminin GORUNEN rengine gore AA'ya turetilir.
const PILL_TINT = {
  neutral: '#94A3B8',
  full: { dark: '#34D399', light: '#10B981' },
  partial: { dark: '#FBBF24', light: '#F59E0B' },
  zero: { dark: '#F87171', light: '#EF4444' },
};
const PILL_ALPHA_DARK = 0.25;
const PILL_ALPHA_LIGHT = 0.15;
const NEUTRAL_ALPHA_DARK = 0.15;
const NEUTRAL_ALPHA_LIGHT = 0.1;

// Seritte gosterilen gun sayisi (Haftalik/Aylik donemden bagimsiz)
const VISIBLE_DAY_COUNT = 7;

interface WeeklyDoseTrackerProps {
  dailyStats: DailyStatItem[];
  colors: ThemeColors;
  isDark: boolean;
  language: string;
}

export function WeeklyDoseTracker({
  dailyStats,
  colors,
  isDark,
  language,
}: WeeklyDoseTrackerProps) {
  const isTr = language === 'tr';
  const locale = isTr ? tr : enUS;

  // Bileşen her zaman son 7 günü gösterir: Aylık dönemde dailyStats 30 eleman gelir, 30 sütun
  // tek satıra sığmaz. Seçim tarih anahtarıyla tutulur; dönem değişse de doğru güne işaret eder
  // ve hiç seçim yoksa son gün (bugün) seçili sayılır.
  const visibleDays = dailyStats.slice(-VISIBLE_DAY_COUNT);
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

  // Secili gunun sutun zemini (isSelected) kapsulun altindaki yuzeyi acar/koyulastirir: yazilar
  // hem duz kart hem secili sutun zemininde okunur olmali (secili 'PAZ' 4,27 / '0/3' 4,08 idi).
  const selectedColumnBg = compositeOver(
    isDark ? '#FFFFFF' : '#000000',
    isDark ? 0.1 : 0.04,
    colors.card
  );
  const pillSurfaces = [colors.card, selectedColumnBg];
  const selectedNameInk = ensureContrast(colors.primaryText, selectedColumnBg);

  // Oran rozeti: durum rengi + '20' zemin, altinda secili gun detay seridi (kart ustune %4-5 ton).
  const detailBg = compositeOver(isDark ? '#FFFFFF' : '#0F172A', isDark ? 0.05 : 0.04, colors.card);
  const rateSurfaces = [colors.card, detailBg];
  const rateTone = (rate: number) =>
    rate === 100
      ? { tint: colors.success, ink: colors.successText }
      : rate >= 75
        ? { tint: colors.warning, ink: colors.warningText }
        : { tint: colors.error, ink: colors.error };

  const selectedDay =
    visibleDays.find(d => d.date.toISOString() === selectedDayKey) ??
    visibleDays[visibleDays.length - 1] ??
    null;

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
          },
        ]}
      >
        {/* Başlık Satırı */}
        <View style={styles.headerRow}>
          <View style={styles.titleGroup}>
            <View style={[styles.headerIconBg, { backgroundColor: `${colors.primary}20` }]}>
              <Ionicons name="calendar-outline" size={16} color={primaryTintInk(colors)} />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>
              {isTr ? 'GÜNLÜK DOZ PERFORMANSI' : 'DAILY DOSE PERFORMANCE'}
            </Text>
          </View>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {isTr ? 'Son 7 Gün' : 'Last 7 Days'}
          </Text>
        </View>

        {/* 7 Günlük Doz Kapsülleri */}
        {/* 7 esit sutun: yatay kaydirma yok, bugunun sutunu hicbir yazi olceginde kirpilmaz */}
        <View style={styles.daysRow}>
          {visibleDays.map(item => {
            const isSelected = selectedDay === item;
            const hasMeds = item.total > 0;
            // Bugunun bekleyen dozlari hapin paydasina girer (Ana ekran "1 / 3" ile ayni);
            // bekleyen doz varken gun "tamam" (yesil) sayilmaz. Uyum orani degismez.
            const dayPlanned = item.total + item.pending;
            const isFull = hasMeds && item.pending === 0 && item.taken === item.total;
            const isPartial = hasMeds && item.taken > 0 && item.taken < dayPlanned;
            const isZero = hasMeds && item.taken === 0;
            const hasPending = !hasMeds && item.pending > 0;

            // Kapsul: [ton rengi, opaklik, yazi/ikon baslangic rengi]; yazi gorunen zemine gore turetilir.
            let pillBg = isDark ? 'rgba(148, 163, 184, 0.15)' : 'rgba(148, 163, 184, 0.10)';
            let pillBorder = isDark ? 'rgba(148, 163, 184, 0.35)' : 'rgba(148, 163, 184, 0.20)';
            let iconName = 'ellipse-outline';
            let pillTint = PILL_TINT.neutral;
            let pillAlpha = isDark ? NEUTRAL_ALPHA_DARK : NEUTRAL_ALPHA_LIGHT;
            let pillInk = isDark ? '#CBD5E1' : colors.textMuted;
            let statusText = '-';

            if (isFull) {
              pillBg = isDark ? 'rgba(52, 211, 153, 0.25)' : 'rgba(16, 185, 129, 0.15)';
              pillBorder = isDark ? '#34D399' : colors.success || '#10B981';
              iconName = 'checkmark-circle';
              pillTint = isDark ? PILL_TINT.full.dark : PILL_TINT.full.light;
              pillAlpha = isDark ? PILL_ALPHA_DARK : PILL_ALPHA_LIGHT;
              pillInk = isDark ? '#34D399' : colors.successText;
              statusText = `${item.taken}/${item.total}`;
            } else if (isPartial) {
              pillBg = isDark ? 'rgba(251, 191, 36, 0.25)' : 'rgba(245, 158, 11, 0.15)';
              pillBorder = isDark ? '#FBBF24' : colors.warning || '#F59E0B';
              iconName = 'alert-circle';
              pillTint = isDark ? PILL_TINT.partial.dark : PILL_TINT.partial.light;
              pillAlpha = isDark ? PILL_ALPHA_DARK : PILL_ALPHA_LIGHT;
              pillInk = isDark ? '#FBBF24' : colors.warningText;
              statusText = `${item.taken}/${dayPlanned}`;
            } else if (isZero) {
              pillBg = isDark ? 'rgba(248, 113, 113, 0.25)' : 'rgba(239, 68, 68, 0.15)';
              pillBorder = isDark ? '#F87171' : colors.error || '#EF4444';
              iconName = 'close-circle';
              pillTint = isDark ? PILL_TINT.zero.dark : PILL_TINT.zero.light;
              pillAlpha = isDark ? PILL_ALPHA_DARK : PILL_ALPHA_LIGHT;
              pillInk = colors.error;
              statusText = `0/${dayPlanned}`;
            } else if (hasPending) {
              // Planli doz var ama henuz log'u yok (bugun): "Yok" demek yaniltici; notr "bekliyor".
              iconName = 'time-outline';
              statusText = `0/${item.pending}`;
            } else {
              statusText = isTr ? 'Yok' : 'None';
            }
            const iconColor = inkOnComposite(pillInk, pillTint, pillAlpha, ...pillSurfaces);

            const dayName = format(item.date, 'EEE', { locale });
            const dayNumber = format(item.date, 'd', { locale });
            const dayA11yLabel = `${format(item.date, 'd MMMM EEEE', { locale })}, ${
              hasMeds
                ? (isTr
                    ? `${item.total} dozdan ${item.taken} alındı`
                    : `${item.taken} of ${item.total} doses taken`) +
                  (item.pending > 0
                    ? isTr
                      ? `, ${item.pending} doz bekliyor`
                      : `, ${item.pending} pending`
                    : '')
                : hasPending
                  ? isTr
                    ? `${item.pending} doz planlı, henüz alınan yok`
                    : `${item.pending} doses scheduled, none taken yet`
                  : isTr
                    ? 'planlanmış doz yok'
                    : 'no doses scheduled'
            }`;

            return (
              <TouchableOpacity
                key={item.date.toISOString()}
                style={[
                  styles.dayColumn,
                  {
                    backgroundColor: isSelected
                      ? isDark
                        ? 'rgba(255, 255, 255, 0.10)'
                        : 'rgba(0, 0, 0, 0.04)'
                      : 'transparent',
                    borderColor: isSelected ? colors.primary : 'transparent',
                    borderWidth: isSelected ? 1.5 : 0,
                  },
                ]}
                onPress={() => setSelectedDayKey(item.date.toISOString())}
                activeOpacity={0.7}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={dayA11yLabel}
              >
                <Text
                  style={[
                    styles.dayNameText,
                    { color: isSelected ? selectedNameInk : colors.textMuted },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={DAY_TEXT_MAX_FONT_SCALE}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                >
                  {dayName}
                </Text>
                <Text
                  style={[styles.dayNumberText, { color: colors.text }]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={DAY_TEXT_MAX_FONT_SCALE}
                >
                  {dayNumber}
                </Text>

                {/* Doz Kapsülü */}
                <View
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: pillBg,
                      borderColor: pillBorder,
                    },
                  ]}
                >
                  <Ionicons
                    name={iconName}
                    size={15}
                    color={iconColor}
                    importantForAccessibility="no-hide-descendants"
                  />
                  <Text
                    style={[styles.statusPillText, { color: iconColor }]}
                    numberOfLines={1}
                    maxFontSizeMultiplier={DAY_TEXT_MAX_FONT_SCALE}
                    adjustsFontSizeToFit
                    minimumFontScale={0.7}
                  >
                    {statusText}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Seçilen Günün Detay Çubuğu */}
        {selectedDay && (
          <View
            style={[
              styles.selectedDayDetail,
              {
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(15, 23, 42, 0.04)',
                borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
              },
            ]}
          >
            <View style={styles.selectedDayInfo}>
              <Text style={[styles.selectedDayTitle, { color: colors.text }]}>
                {format(selectedDay.date, 'd MMMM EEEE', { locale })}
              </Text>
              <Text style={[styles.selectedDaySubtitle, { color: colors.textMuted }]}>
                {selectedDay.total === 0
                  ? selectedDay.pending > 0
                    ? isTr
                      ? `Bugün için ${selectedDay.pending} doz planlı, henüz alınan yok.`
                      : `${selectedDay.pending} doses scheduled for today, none taken yet.`
                    : isTr
                      ? 'Bu gün için planlanmış ilaç yoktu.'
                      : 'No medications were scheduled on this day.'
                  : isTr
                    ? `${selectedDay.total} dozdan ${selectedDay.taken} tanesi alındı (%${selectedDay.adherenceRate} başarı)${selectedDay.pending > 0 ? `, ${selectedDay.pending} doz bekliyor` : ''}`
                    : `${selectedDay.taken} of ${selectedDay.total} doses taken (${selectedDay.adherenceRate}% adherence)${selectedDay.pending > 0 ? `, ${selectedDay.pending} pending` : ''}`}
              </Text>
            </View>

            {selectedDay.total > 0 && (
              <View
                style={[
                  styles.rateBadge,
                  {
                    backgroundColor: `${rateTone(selectedDay.adherenceRate).tint}20`,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.rateBadgeText,
                    {
                      color: inkOnComposite(
                        rateTone(selectedDay.adherenceRate).ink,
                        rateTone(selectedDay.adherenceRate).tint,
                        0.125,
                        ...rateSurfaces
                      ),
                    },
                  ]}
                >
                  %{selectedDay.adherenceRate}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

/** Rozet/çip/overline metinleri için taban: 12sp (gövde metni MIN_FONT_SIZE = 14). */
const BADGE_FONT_SIZE = 12;

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  card: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    rowGap: 4,
    columnGap: 8,
    marginBottom: 14,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: 8,
  },
  headerIconBg: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
    letterSpacing: 0.3,
    flexShrink: 1,
  },
  subtitle: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 4,
    paddingBottom: 4,
  },
  dayColumn: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 2,
    borderRadius: 14,
  },
  dayNameText: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '700',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  dayNumberText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
    marginBottom: 8,
  },
  statusPill: {
    alignSelf: 'stretch',
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 2,
    borderRadius: 12,
    borderWidth: 1,
    gap: 3,
  },
  statusPillText: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '700',
  },
  selectedDayDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  selectedDayInfo: {
    flex: 1,
    marginRight: 10,
  },
  selectedDayTitle: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
    marginBottom: 2,
  },
  selectedDaySubtitle: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 19,
  },
  rateBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  rateBadgeText: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '700',
  },
});
