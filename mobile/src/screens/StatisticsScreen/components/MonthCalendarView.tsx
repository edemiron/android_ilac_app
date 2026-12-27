import React, { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  addMonths,
  subMonths,
  isSameDay,
  isToday,
  getDay,
} from 'date-fns';
import { tr, enUS } from 'date-fns/locale';
import { Medicine, MedicineLog, ReminderTime } from '../../../types';
import { ThemeColors } from '../../../contexts/ThemeContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { isMedicineScheduledForDate } from '../../../utils/timeCalculator';
import { isLogOnLocalDate } from '../../../domain/doseLog';
import { useResponsiveLayout } from '../../../hooks/useResponsiveLayout';
import { useLargeFontScale } from '../../../hooks/useLargeFontScale';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../../theme/a11y';
import { getMenuColors } from '../../../theme/menu';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { HeaderIconButton } from '../../../components/common/HeaderIconButton';
import { ModalSheet } from '../../../components/common/ModalSheet';
import { DayEye } from './DayEye';

interface MonthCalendarViewProps {
  medicines: Medicine[];
  reminderTimes: ReminderTime[];
  medicineLogs: MedicineLog[];
  /** `<reminderTimeId>|<yyyy-MM-dd>` → erteleme sayisi (bkz. stores/helpers/snoozes.ts). */
  doseSnoozeCounts?: Record<string, number>;
  colors: ThemeColors;
  isDark: boolean;
}

interface DayDoseItem {
  medicine: Medicine;
  time: string;
  status: 'taken' | 'skipped' | 'missed' | 'pending';
  takenAt?: string;
  skipReason?: string;
  skipReasonNote?: string;
  /** Bu doz cozumlenmeden once kac kez ertelendi (0 = hic). */
  snoozeCount: number;
}

export function MonthCalendarView({
  medicines,
  reminderTimes,
  medicineLogs,
  doseSnoozeCounts,
  colors,
  isDark,
}: MonthCalendarViewProps) {
  const { language } = useLanguage();
  const largeFont = useLargeFontScale();
  const dateLocale = language === 'tr' ? tr : enUS;
  const isTr = language === 'tr';
  const menu = getMenuColors(colors);

  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [doseModalVisible, setDoseModalVisible] = useState<boolean>(false);

  const daysInMonth = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  // First day offset (0=Pazar, 1=Pazartesi vb. Biz Pzt=0 baslatiyoruz)
  const firstDayOffset = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const day = getDay(start); // 0=Sun, 1=Mon...
    return day === 0 ? 6 : day - 1; // Mon=0, Sun=6
  }, [currentMonth]);

  // Günlük doz durumları haritası
  const dayAdherenceMap = useMemo(() => {
    const map = new Map<
      string,
      { total: number; taken: number; skipped: number; missed: number }
    >();

    daysInMonth.forEach(day => {
      const dayStr = format(day, 'yyyy-MM-dd');
      let totalScheduled = 0;

      // O gün hangi ilaçlar planlı?
      medicines
        .filter(m => isMedicineScheduledForDate(m, day))
        .forEach(m => {
          const times = reminderTimes.filter(rt => rt.medicineId === m.id && rt.isEnabled);
          totalScheduled += times.length;
        });

      const dayLogs = medicineLogs.filter(l => isLogOnLocalDate(l, dayStr));
      const taken = dayLogs.filter(l => l.status === 'taken').length;
      const skipped = dayLogs.filter(l => l.status === 'skipped').length;
      const missed = dayLogs.filter(l => l.status === 'missed').length;

      map.set(dayStr, {
        total: totalScheduled,
        taken,
        skipped,
        missed,
      });
    });

    return map;
  }, [daysInMonth, medicines, reminderTimes, medicineLogs]);

  // Seçili güne ait detaylı doz listesi
  const selectedDayDoses = useMemo((): DayDoseItem[] => {
    const dayStr = format(selectedDate, 'yyyy-MM-dd');
    const doses: DayDoseItem[] = [];

    const activeMedicinesForDay = medicines.filter(m =>
      isMedicineScheduledForDate(m, selectedDate)
    );

    activeMedicinesForDay.forEach(medicine => {
      const times = reminderTimes.filter(rt => rt.medicineId === medicine.id && rt.isEnabled);

      times.forEach(rt => {
        const log = medicineLogs.find(
          l =>
            l.medicineId === medicine.id &&
            l.reminderTimeId === rt.id &&
            isLogOnLocalDate(l, dayStr)
        );

        doses.push({
          medicine,
          time: rt.time,
          status: log?.status || 'pending',
          takenAt: log?.takenAt,
          skipReason: log?.skipReason,
          skipReasonNote: log?.skipReasonNote,
          // Yalnizca cozumlenmis dozda: bekleyen dozun ertelemesi henuz bitmedi.
          snoozeCount: log ? (doseSnoozeCounts?.[`${rt.id}|${dayStr}`] ?? 0) : 0,
        });
      });
    });

    return doses.sort((a, b) => a.time.localeCompare(b.time));
  }, [selectedDate, medicines, reminderTimes, medicineLogs, doseSnoozeCounts]);

  const handlePrevMonth = () => setCurrentMonth(prev => subMonths(prev, 1));
  const handleNextMonth = () => setCurrentMonth(prev => addMonths(prev, 1));

  const takenCount = selectedDayDoses.filter(d => d.status === 'taken').length;
  const skippedCount = selectedDayDoses.filter(d => d.status === 'skipped').length;
  const missedCount = selectedDayDoses.filter(d => d.status === 'missed').length;
  const pendingCount = selectedDayDoses.filter(d => d.status === 'pending').length;
  const responsive = useResponsiveLayout();
  const isTablet = responsive?.isTablet ?? false;

  const renderCalendarHeader = () => (
    <View style={styles.header}>
      <HeaderIconButton
        icon="chevron-back"
        onPress={handlePrevMonth}
        accessibilityLabel={isTr ? 'Önceki ay' : 'Previous month'}
      />

      <Text style={[styles.monthTitle, { color: colors.text }]}>
        {format(currentMonth, 'MMMM yyyy', { locale: dateLocale })}
      </Text>

      <HeaderIconButton
        icon="chevron-forward"
        onPress={handleNextMonth}
        accessibilityLabel={isTr ? 'Sonraki ay' : 'Next month'}
      />
    </View>
  );

  const renderWeekdays = () => (
    <View style={styles.weekdaysRow}>
      {['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cts', 'Paz'].map((dayName, idx) => (
        <Text key={idx} style={[styles.weekdayLabel, { color: colors.textSecondary }]}>
          {dayName}
        </Text>
      ))}
    </View>
  );

  const renderCalendarGrid = () => (
    <View style={styles.calendarGrid}>
      {Array.from({ length: firstDayOffset }).map((_, idx) => (
        <View key={`empty-${idx}`} style={styles.emptyDayCell} />
      ))}

      {daysInMonth.map(day => {
        const dayStr = format(day, 'yyyy-MM-dd');
        const isSelected = isSameDay(day, selectedDate);
        const isTodayDay = isToday(day);
        const stats = dayAdherenceMap.get(dayStr);

        const hasData = stats && (stats.taken > 0 || stats.skipped > 0 || stats.missed > 0);
        const isFullSuccess = stats && stats.total > 0 && stats.taken === stats.total;
        const hasMissed = stats && stats.missed > 0;

        // Durum noktası renkle birlikte etikette de söylenir (renk tek ipucu olmasın).
        const statusLabel = isFullSuccess
          ? isTr
            ? 'tüm dozlar alındı'
            : 'all doses taken'
          : hasMissed
            ? isTr
              ? 'kaçırılan doz var'
              : 'missed doses'
            : hasData
              ? isTr
                ? 'bazı dozlar alınmadı'
                : 'some doses not taken'
              : '';
        const dayLabel = [
          format(day, 'd MMMM EEEE', { locale: dateLocale }),
          isTodayDay ? (isTr ? 'bugün' : 'today') : '',
          statusLabel,
        ]
          .filter(Boolean)
          .join(', ');

        return (
          <TouchableOpacity
            key={dayStr}
            onPress={() => setSelectedDate(day)}
            style={styles.dayCell}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={dayLabel}
          >
            {/* Seçili gün dolu göz, bugün boş halka; sayı gözün içinde */}
            <DayEye label={format(day, 'd')} selected={isSelected} ring={isTodayDay} />

            <View
              style={[
                styles.dotIndicator,
                hasData
                  ? {
                      backgroundColor: isFullSuccess
                        ? colors.success
                        : hasMissed
                          ? colors.error
                          : colors.warning,
                    }
                  : { backgroundColor: 'transparent' },
              ]}
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );

  const renderDoseCards = () => {
    if (selectedDayDoses.length === 0) {
      return (
        <View style={styles.emptyDosesContainer}>
          <Ionicons name="calendar-outline" size={32} color={colors.textMuted} />
          <Text style={[styles.emptyDosesText, { color: colors.textMuted }]}>
            {isTr ? 'Bu gün için planlanmış doz yok' : 'No scheduled doses for this day'}
          </Text>
        </View>
      );
    }

    return selectedDayDoses.map((dose, index) => {
      const isTaken = dose.status === 'taken';
      const isSkipped = dose.status === 'skipped';
      const isMissed = dose.status === 'missed';

      return (
        <View
          key={`${dose.medicine.id}_${dose.time}_${index}`}
          style={[
            styles.doseCard,
            {
              backgroundColor: colors.surfaceContainerLow,
              borderColor: menu.hairline,
            },
          ]}
        >
          <View
            style={[
              styles.medicineColorIndicator,
              { backgroundColor: dose.medicine.color || colors.primary },
            ]}
          />

          <View style={styles.doseInfo}>
            <Text style={[styles.doseMedicineName, { color: colors.text }]} numberOfLines={1}>
              {dose.medicine.name}
            </Text>
            <Text style={[styles.doseDetailsText, { color: colors.textSecondary }]}>
              {dose.medicine.dosage || ''} · ⏰ {dose.time}
            </Text>
            {dose.snoozeCount > 0 && (
              <Text style={[styles.snoozeNoteText, { color: colors.textMuted }]}>
                {isTr
                  ? `${dose.snoozeCount} kez ertelendi`
                  : `Snoozed ${dose.snoozeCount} time${dose.snoozeCount > 1 ? 's' : ''}`}
              </Text>
            )}
            {dose.skipReason && (
              <Text style={[styles.skipReasonText, { color: colors.warningText }]}>
                ⚠️ {isTr ? 'Atlama nedeni: ' : 'Skip: '}
                {dose.skipReasonNote
                  ? `${dose.skipReason}: ${dose.skipReasonNote}`
                  : dose.skipReason}
              </Text>
            )}
          </View>

          <View
            style={[
              styles.statusBadge,
              {
                backgroundColor: isTaken
                  ? 'rgba(16, 185, 129, 0.18)'
                  : isSkipped
                    ? 'rgba(245, 158, 11, 0.18)'
                    : isMissed
                      ? 'rgba(239, 68, 68, 0.18)'
                      : isDark
                        ? 'rgba(56, 189, 248, 0.15)'
                        : '#EFF6FF',
                borderColor: isTaken
                  ? '#10B981'
                  : isSkipped
                    ? '#F59E0B'
                    : isMissed
                      ? '#EF4444'
                      : '#38BDF8',
                borderWidth: 1,
              },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                {
                  color: isTaken
                    ? colors.successText
                    : isSkipped
                      ? colors.warningText
                      : isMissed
                        ? colors.error
                        : isDark
                          ? '#38BDF8'
                          : '#0369A1',
                },
              ]}
            >
              <Ionicons
                name={
                  isTaken
                    ? 'checkmark'
                    : isSkipped
                      ? 'remove-circle-outline'
                      : isMissed
                        ? 'close'
                        : 'time-outline'
                }
                size={14}
              />{' '}
              {isTaken
                ? isTr
                  ? 'Alındı'
                  : 'Taken'
                : isSkipped
                  ? isTr
                    ? 'Atlandı'
                    : 'Skipped'
                  : isMissed
                    ? isTr
                      ? 'Kaçırıldı'
                      : 'Missed'
                    : isTr
                      ? 'Bekliyor'
                      : 'Pending'}
            </Text>
          </View>
        </View>
      );
    });
  };

  if (isTablet) {
    return (
      <View
        style={[
          styles.container,
          styles.tabletSplitContainer,
          {
            backgroundColor: menu.groupSurface,
            borderColor: menu.hairline,
          },
        ]}
      >
        <View style={styles.tabletCalendarColumn}>
          {renderCalendarHeader()}
          {renderWeekdays()}
          {renderCalendarGrid()}
        </View>

        <View
          style={[
            styles.tabletDetailColumn,
            {
              backgroundColor: colors.surfaceContainerLow,
              borderColor: menu.hairline,
            },
          ]}
        >
          <View style={styles.tabletDetailHeader}>
            <Text style={[styles.summaryDateText, { color: colors.text }]}>
              {format(selectedDate, 'd MMMM yyyy, EEEE', { locale: dateLocale })}
            </Text>
            <Text style={[styles.summarySubtitleText, { color: colors.textSecondary }]}>
              {selectedDayDoses.length > 0
                ? `${selectedDayDoses.length} ${isTr ? 'doz planlandı' : 'doses scheduled'}`
                : isTr
                  ? 'Planlanmış doz yok'
                  : 'No scheduled doses'}
            </Text>

            {selectedDayDoses.length > 0 && (
              <View style={[styles.pillsRow, { marginTop: 8 }]}>
                {takenCount > 0 && (
                  <View
                    style={[
                      styles.miniPill,
                      { backgroundColor: 'rgba(16, 185, 129, 0.15)', borderColor: '#10B981' },
                    ]}
                  >
                    <Text style={[styles.miniPillText, { color: colors.successText }]}>
                      <Ionicons name="checkmark" size={14} /> {takenCount}{' '}
                      {isTr ? 'Alındı' : 'Taken'}
                    </Text>
                  </View>
                )}
                {pendingCount > 0 && (
                  <View
                    style={[
                      styles.miniPill,
                      {
                        backgroundColor: isDark ? 'rgba(56, 189, 248, 0.15)' : '#EFF6FF',
                        borderColor: '#38BDF8',
                      },
                    ]}
                  >
                    <Text style={[styles.miniPillText, { color: isDark ? '#38BDF8' : '#0369A1' }]}>
                      <Ionicons name="time-outline" size={14} /> {pendingCount}{' '}
                      {isTr ? 'Bekliyor' : 'Pending'}
                    </Text>
                  </View>
                )}
                {skippedCount > 0 && (
                  <View
                    style={[
                      styles.miniPill,
                      { backgroundColor: 'rgba(245, 158, 11, 0.15)', borderColor: '#F59E0B' },
                    ]}
                  >
                    <Text style={[styles.miniPillText, { color: colors.warningText }]}>
                      <Ionicons name="remove-circle-outline" size={14} /> {skippedCount}{' '}
                      {isTr ? 'Atlandı' : 'Skipped'}
                    </Text>
                  </View>
                )}
                {missedCount > 0 && (
                  <View
                    style={[
                      styles.miniPill,
                      { backgroundColor: 'rgba(239, 68, 68, 0.15)', borderColor: '#EF4444' },
                    ]}
                  >
                    <Text style={[styles.miniPillText, { color: colors.error }]}>
                      <Ionicons name="close" size={14} /> {missedCount}{' '}
                      {isTr ? 'Kaçırıldı' : 'Missed'}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>

          <View style={{ flex: 1, marginTop: 10 }}>{renderDoseCards()}</View>
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: menu.groupSurface,
          borderColor: menu.hairline,
        },
      ]}
    >
      {renderCalendarHeader()}
      {renderWeekdays()}
      {renderCalendarGrid()}

      <View
        style={[
          styles.summaryCard,
          {
            backgroundColor: colors.surfaceContainerLow,
            borderColor: menu.hairline,
          },
        ]}
      >
        <View style={[styles.summaryTopRow, largeFont && styles.summaryTopRowStacked]}>
          <View style={largeFont ? undefined : { flex: 1 }}>
            <Text style={[styles.summaryDateText, { color: colors.text }]}>
              {format(selectedDate, 'd MMMM yyyy, EEEE', { locale: dateLocale })}
            </Text>
            <Text style={[styles.summarySubtitleText, { color: colors.textSecondary }]}>
              {selectedDayDoses.length > 0
                ? `${selectedDayDoses.length} ${isTr ? 'doz planlandı' : 'doses scheduled'}`
                : isTr
                  ? 'Planlanmış doz yok'
                  : 'No scheduled doses'}
            </Text>
          </View>

          {selectedDayDoses.length > 0 && (
            <ClinicalButton
              title={isTr ? 'Dozları gör' : 'View doses'}
              icon="chevron-forward"
              iconPosition="right"
              size="sm"
              onPress={() => setDoseModalVisible(true)}
              style={largeFont ? styles.inspectButtonStacked : undefined}
            />
          )}
        </View>

        {selectedDayDoses.length > 0 && (
          <View style={styles.pillsRow}>
            {selectedDayDoses.slice(0, 3).map((dose, idx) => (
              <View
                key={`${dose.medicine.id}_${idx}`}
                style={[
                  styles.miniPill,
                  {
                    backgroundColor: isDark ? 'rgba(56, 189, 248, 0.12)' : '#EFF6FF',
                    borderColor: isDark ? '#38BDF8' : '#93C5FD',
                  },
                ]}
              >
                <Text
                  style={[styles.miniPillText, { color: isDark ? '#38BDF8' : '#1D4ED8' }]}
                  numberOfLines={1}
                >
                  {dose.medicine.name}
                </Text>
              </View>
            ))}
            {selectedDayDoses.length > 3 && (
              <View
                style={[
                  styles.miniPill,
                  {
                    backgroundColor: isDark ? 'rgba(148, 163, 184, 0.12)' : '#F1F5F9',
                    borderColor: '#94A3B8',
                  },
                ]}
              >
                <Text style={[styles.miniPillText, { color: colors.textSecondary }]}>
                  +{selectedDayDoses.length - 3} {isTr ? 'daha' : 'more'}
                </Text>
              </View>
            )}
            {takenCount > 0 && (
              <View
                style={[
                  styles.miniPill,
                  { backgroundColor: 'rgba(16, 185, 129, 0.15)', borderColor: '#10B981' },
                ]}
              >
                <Text style={[styles.miniPillText, { color: colors.successText }]}>
                  <Ionicons name="checkmark" size={14} /> {takenCount} {isTr ? 'Alındı' : 'Taken'}
                </Text>
              </View>
            )}
            {pendingCount > 0 && (
              <View
                style={[
                  styles.miniPill,
                  {
                    backgroundColor: isDark ? 'rgba(56, 189, 248, 0.15)' : '#EFF6FF',
                    borderColor: '#38BDF8',
                  },
                ]}
              >
                <Text style={[styles.miniPillText, { color: isDark ? '#38BDF8' : '#0369A1' }]}>
                  <Ionicons name="time-outline" size={14} /> {pendingCount}{' '}
                  {isTr ? 'Bekliyor' : 'Pending'}
                </Text>
              </View>
            )}
            {skippedCount > 0 && (
              <View
                style={[
                  styles.miniPill,
                  { backgroundColor: 'rgba(245, 158, 11, 0.15)', borderColor: '#F59E0B' },
                ]}
              >
                <Text style={[styles.miniPillText, { color: colors.warningText }]}>
                  <Ionicons name="remove-circle-outline" size={14} /> {skippedCount}{' '}
                  {isTr ? 'Atlandı' : 'Skipped'}
                </Text>
              </View>
            )}
            {missedCount > 0 && (
              <View
                style={[
                  styles.miniPill,
                  { backgroundColor: 'rgba(239, 68, 68, 0.15)', borderColor: '#EF4444' },
                ]}
              >
                <Text style={[styles.miniPillText, { color: colors.error }]}>
                  <Ionicons name="close" size={14} /> {missedCount} {isTr ? 'Kaçırıldı' : 'Missed'}
                </Text>
              </View>
            )}
          </View>
        )}
      </View>

      {/* Doz listesi: ortak alt sayfa (geri tuşu ve odak yönetimi ModalSheet'te) */}
      <ModalSheet
        visible={doseModalVisible}
        title={format(selectedDate, 'd MMMM yyyy', { locale: dateLocale })}
        onClose={() => setDoseModalVisible(false)}
        closeLabel={isTr ? 'Kapat' : 'Close'}
        scrollable
      >
        <Text style={[styles.modalSubtitle, { color: menu.secondaryText }]}>
          {selectedDayDoses.length} {isTr ? 'ilaç dozu' : 'medication doses'}
        </Text>
        {renderDoseCards()}
      </ModalSheet>
    </View>
  );
}

/** Rozet/çip/overline metinleri için taban: 12sp (gövde metni MIN_FONT_SIZE = 14). */
const BADGE_FONT_SIZE = 12;

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  monthTitle: {
    fontSize: 16,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  weekdaysRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 8,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  emptyDayCell: {
    width: '14.28%',
    height: MIN_TOUCH_TARGET,
    marginVertical: 2,
  },
  // Dokunma hücresi 48dp; içindeki göz 36dp, altında durum noktası.
  dayCell: {
    width: '14.28%',
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  dotIndicator: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginTop: 2,
  },
  weekdayLabel: {
    minWidth: 36,
    textAlign: 'center',
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '600',
  },
  summaryCard: {
    marginTop: 14,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  // Buyuk yazida baslik ve dugme yan yana sigmaz: tarih 4 satira bolunuyordu.
  summaryTopRowStacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 8,
  },
  inspectButtonStacked: {
    alignSelf: 'stretch',
  },
  summaryDateText: {
    fontSize: 14,
    fontWeight: '700',
  },
  summarySubtitleText: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 2,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(150, 150, 150, 0.2)',
  },
  miniPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  miniPillText: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '700',
  },
  modalSubtitle: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 2,
  },
  doseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  medicineColorIndicator: {
    width: 6,
    alignSelf: 'stretch',
    minHeight: 34,
    borderRadius: 3,
    marginRight: 10,
  },
  doseInfo: {
    flex: 1,
  },
  doseMedicineName: {
    fontSize: 14,
    fontWeight: '600',
  },
  doseDetailsText: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 2,
  },
  snoozeNoteText: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 3,
    fontWeight: '500',
  },
  skipReasonText: {
    fontSize: MIN_FONT_SIZE,
    color: '#D97706',
    marginTop: 3,
    fontWeight: '500',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '700',
  },
  tabletSplitContainer: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'stretch',
  },
  tabletCalendarColumn: {
    flex: 1.15,
  },
  tabletDetailColumn: {
    flex: 0.95,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    minHeight: 340,
  },
  tabletDetailHeader: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(150, 150, 150, 0.2)',
    paddingBottom: 10,
  },
  emptyDosesContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
    gap: 8,
  },
  emptyDosesText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '500',
    textAlign: 'center',
  },
});
