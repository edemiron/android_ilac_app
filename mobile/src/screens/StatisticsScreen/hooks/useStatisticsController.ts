/**
 * Takvim ekranının verisi ve eylemleri. Günler Bugün'le aynı yoldan okunur
 * (`createDayReminderReader` + `buildDayDoses`), rapor hesabı `../report` içindedir.
 */
import { useCallback, useMemo, useState } from 'react';
import { AccessibilityInfo, Share } from 'react-native';
import {
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { useAlert } from '../../../contexts/AlertContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useHaptics } from '../../../hooks/useHaptics';
import { useNow } from '../../../hooks/useNow';
import {
  generatePDFReport,
  prepareReportData,
  sharePDFReport,
} from '../../../services/pdfReportService';
import { createDayReminderReader } from '../../../stores/helpers/dayReminders';
import { getDoseSnoozeCount } from '../../../stores/helpers/snoozes';
import { useMedicineStore } from '../../../stores/medicineStore';
import { useSymptomStore } from '../../../stores/symptomStore';
import { createScopedLogger } from '../../../utils/logger';
import { buildDayDoses, buildDaySlots, summarizeDay, type DayDose } from '../../HomeScreen/dayBox';
import { getCalendarCopy } from '../copy';
import { buildReport, reportRange, type ReportDays } from '../report';
import type { CalendarDay, CalendarView } from '../types';

const log = createScopedLogger('StatisticsController');
const DAY_KEY = 'yyyy-MM-dd';
const MONDAY_FIRST = { weekStartsOn: 1 } as const;
/** PDF'e giren son ölçüm sayısı. */
const REPORT_SYMPTOM_LIMIT = 30;

const periodOf = (view: CalendarView, date: Date) =>
  view === 'month'
    ? { start: startOfMonth(date), end: endOfMonth(date) }
    : { start: startOfWeek(date, MONDAY_FIRST), end: endOfWeek(date, MONDAY_FIRST) };

export function useStatisticsController() {
  const { language } = useLanguage();
  const { showError } = useAlert();
  const haptics = useHaptics();
  const now = useNow();
  const copy = useMemo(() => getCalendarCopy(language), [language]);

  const medicines = useMedicineStore(state => state.medicines);
  const reminderTimes = useMedicineStore(state => state.reminderTimes);
  const medicineLogs = useMedicineStore(state => state.medicineLogs);
  const snoozes = useMedicineStore(state => state.snoozes);
  const doseSnoozeCounts = useMedicineStore(state => state.doseSnoozeCounts);
  const settings = useMedicineStore(state => state.settings);
  const getCurrentStreak = useMedicineStore(state => state.getCurrentStreak);

  const [view, setView] = useState<CalendarView>('week');
  /** `null` = bugün; gece yarısından sonra seçim yeni güne geçer. */
  const [pickedKey, setPickedKey] = useState<string | null>(null);
  const [reportDays, setReportDays] = useState<ReportDays>(30);
  const [isMakingReport, setIsMakingReport] = useState(false);

  const todayKey = format(now, DAY_KEY);
  const selectedKey = pickedKey ?? todayKey;

  const readDay = useMemo(
    () => createDayReminderReader(medicines, reminderTimes, medicineLogs),
    [medicines, reminderTimes, medicineLogs]
  );

  const days: CalendarDay[] = useMemo(
    () =>
      eachDayOfInterval(periodOf(view, parseISO(selectedKey))).map(date => {
        const key = format(date, DAY_KEY);
        const doses = buildDayDoses(readDay(date, now), snoozes, date, now);
        return {
          key,
          date,
          isToday: key === todayKey,
          isFuture: key > todayKey,
          doses,
          slots: buildDaySlots(doses),
          summary: summarizeDay(doses),
        };
      }),
    [view, selectedKey, readDay, snoozes, now, todayKey]
  );
  const selectedDay = days.find(({ key }) => key === selectedKey) ?? days[0];
  const shown = periodOf(view, parseISO(selectedKey));

  // Rapor yalnız güne bağlıdır, dakika ilerledikçe yeniden hesaplanmaz.
  const report = useMemo(
    () => buildReport(medicines, medicineLogs, reportDays, parseISO(todayKey)),
    [medicines, medicineLogs, reportDays, todayKey]
  );
  /** Orana giremeyen dozlar; kutuda "İşaretlenmedi" görünenlerin aynısı. */
  const unmarkedNoteOf = useCallback(
    (period: ReportDays): string => {
      const unmarked = eachDayOfInterval(reportRange(period, now))
        .flatMap(date => buildDayDoses(readDay(date, now), snoozes, date, now))
        .filter(({ state }) => state === 'unmarked');
      return copy.unmarkedNote(unmarked.length);
    },
    [readDay, snoozes, now, copy]
  );
  const unmarkedNote = useMemo(
    () => (view === 'report' ? unmarkedNoteOf(reportDays) : ''),
    [view, unmarkedNoteOf, reportDays]
  );
  // Bağımlılıklar seriyi değiştiren kayıtlardır; depo işlevinin kimliği sabittir.
  const streak = useMemo(
    () => getCurrentStreak(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [getCurrentStreak, medicines, reminderTimes, medicineLogs, todayKey]
  );

  const pickDate = (date: Date) => {
    const key = format(date, DAY_KEY);
    setPickedKey(key === todayKey ? null : key);
  };

  /** Tarihin haftasına ya da ayına geçer; bugün oradaysa bugün, değilse ilk günü seçilir. */
  const showPeriodOf = (date: Date) => {
    const { start, end } = periodOf(view, date);
    pickDate(now >= start && now <= end ? now : start);
    AccessibilityInfo.announceForAccessibility(copy.rangeName(view, start, end, now));
  };
  const move = (direction: 1 | -1) => {
    haptics.trigger('selection');
    showPeriodOf((view === 'month' ? addMonths : addWeeks)(parseISO(selectedKey), direction));
  };

  const makeReport = useCallback(
    async (period: ReportDays) => {
      setIsMakingReport(true);
      try {
        const data = prepareReportData(
          medicines,
          medicineLogs,
          settings,
          // Ekrandaki oranla aynı sayı; dönemde kayıt yoksa oran da yoktur.
          buildReport(medicines, medicineLogs, period, new Date()).rate,
          getCurrentStreak(),
          period
        );
        data.coverageNote = unmarkedNoteOf(period);
        data.symptomLogs = useSymptomStore.getState().getRecentLogs(REPORT_SYMPTOM_LIMIT);
        const filePath = await generatePDFReport(data, {
          days: period,
          includeDetails: true,
          language: language === 'tr' ? 'tr' : 'en',
        });
        if (!filePath) throw new Error('PDF yolu boş');
        await sharePDFReport(filePath);
      } catch (error) {
        log.error('Doktor raporu oluşturulamadı', error);
        showError(copy.errorTitle, copy.reportFailed);
      } finally {
        setIsMakingReport(false);
      }
    },
    [medicines, medicineLogs, settings, unmarkedNoteOf, getCurrentStreak, language, showError, copy]
  );

  const shareSummary = async () => {
    try {
      await Share.share({
        title: copy.shareTitle,
        message: copy.shareMessage(report, reportDays, unmarkedNote),
      });
    } catch (error) {
      log.error('Özet paylaşılamadı', error);
      showError(copy.errorTitle, copy.shareFailed);
    }
  };

  return {
    language,
    copy,
    now,
    senior: settings.seniorModeEnabled ?? false,

    view,
    setView,
    rangeName: copy.rangeName(view, shown.start, shown.end, now),
    days,
    selectedDay,
    includesToday: days.some(day => day.isToday),
    selectDay: (day: CalendarDay) => {
      haptics.trigger('selection');
      pickDate(day.date);
    },
    goToToday: () => showPeriodOf(now),
    move,
    streak,
    snoozeCountOf: (dose: DayDose) =>
      getDoseSnoozeCount(doseSnoozeCounts, dose.reminder.reminderTime.id, dose.scheduledTime),

    report,
    reportDays,
    setReportDays,
    unmarkedNote,
    isMakingReport,
    makeReport,
    shareSummary,
  };
}
