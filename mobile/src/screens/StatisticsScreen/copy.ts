/** Takvim ekranının bütün metinleri: Türkçe ve İngilizce tek yerde. */
import { format, isSameMonth, isSameYear } from 'date-fns';
import { enUS, tr as trLocale } from 'date-fns/locale';
import { describeSkipReason } from '../../domain/skipReason';
import type { Medicine } from '../../types';
import { getHomeCopy } from '../HomeScreen/copy';
import type { DayDose } from '../HomeScreen/dayBox';
import type { TimeSlotKey } from '../HomeScreen/types';
import { decodeDosage } from '../MedicinesScreen/helpers';
import type { AdherenceReport, ReportDays, Share } from './report';
import type { CalendarDay, CalendarView } from './types';

export function getCalendarCopy(language: string) {
  const isTr = language === 'tr';
  const locale = isTr ? trLocale : enUS;
  const home = getHomeCopy(language);
  const pick = (tr: string, en: string) => (isTr ? tr : en);
  const lower = (text: string) => text.toLocaleLowerCase(isTr ? 'tr' : 'en');
  const percent = (rate: number) => pick(`%${rate}`, `${rate}%`);
  const shortDate = (date: Date) => format(date, pick('d MMMM', 'MMM d'), { locale });
  const medicineName = ({ name, dosage }: Medicine) =>
    [name, decodeDosage(dosage)].filter(Boolean).join(' ');

  const weekRange = (start: Date, end: Date, now: Date): string => {
    const range = !isSameMonth(start, end)
      ? `${shortDate(start)} – ${shortDate(end)}`
      : pick(`${format(start, 'd')}–${shortDate(end)}`, `${shortDate(start)}–${format(end, 'd')}`);
    return isSameYear(end, now) ? range : `${range} ${format(end, 'yyyy')}`;
  };

  const daySummary = ({ summary, isToday, isFuture }: CalendarDay): string => {
    const { total, taken, skipped, missed, unmarked } = summary;
    if (total === 0) {
      return isToday || isFuture
        ? pick('planlı doz yok', 'no doses planned')
        : pick('doz kaydı yok', 'no dose records');
    }
    if (isFuture) return pick(`${total} doz planlı`, `${total} doses planned`);
    const waiting = total - taken - skipped - missed - unmarked;
    return [
      pick(`${total} dozdan ${taken} tanesi alındı`, `${taken} of ${total} doses taken`),
      skipped > 0 && pick(`${skipped} doz atlandı`, `${skipped} skipped`),
      missed > 0 && pick(`${missed} doz kaçtı`, `${missed} missed`),
      unmarked > 0 && pick(`${unmarked} doz işaretlenmedi`, `${unmarked} not marked`),
      waiting > 0 && pick(`${waiting} doz bekliyor`, `${waiting} waiting`),
    ]
      .filter(Boolean)
      .join(', ');
  };

  return {
    title: pick('Takvim', 'Calendar'),
    doctorReport: pick('Doktor raporu', 'Doctor report'),
    view: (view: CalendarView) =>
      ({
        week: pick('Hafta', 'Week'),
        month: pick('Ay', 'Month'),
        report: pick('Rapor', 'Report'),
      })[view],

    previous: (view: CalendarView) =>
      view === 'month'
        ? pick('Önceki ay', 'Previous month')
        : pick('Önceki hafta', 'Previous week'),
    next: (view: CalendarView) =>
      view === 'month' ? pick('Sonraki ay', 'Next month') : pick('Sonraki hafta', 'Next week'),
    /** "Bu hafta", "15–21 Aralık", "29 Aralık – 4 Ocak"; ayda "Aralık 2026". */
    rangeName: (view: CalendarView, start: Date, end: Date, now: Date): string =>
      view === 'month'
        ? format(start, 'LLLL yyyy', { locale })
        : now >= start && now <= end
          ? pick('Bu hafta', 'This week')
          : weekRange(start, end, now),
    backToToday: home.backToToday,

    weekday: (date: Date): string => {
      const name = format(date, 'EEE', { locale });
      return name.charAt(0).toLocaleUpperCase(isTr ? 'tr' : 'en') + name.slice(1, 3);
    },
    slotName: home.slotName,
    /** Ekran okuyucu günü tek cümleyle duyar. */
    dayLabel: (day: CalendarDay): string =>
      [home.date(day.date), day.isToday && pick('bugün', 'today'), daySummary(day)]
        .filter(Boolean)
        .join(', '),
    markName: home.stateName,
    partlyTaken: pick('Bir kısmı alındı', 'Partly taken'),
    monthHint: pick(
      'Her gün dört gözlü bir kutu: üstte sabah ve öğle, altta akşam ve gece.',
      'Each day is a box with four compartments: morning and noon on top, evening and night below.'
    ),
    /** Kaydı olmayan doz seriyi bozmaz; cümle bu yüzden yalnız kayıtlardan söz eder. */
    streak: (days: number) =>
      pick(
        `${days} gündür kaydı olan her doz alındı.`,
        `Every recorded dose has been taken for ${days} days.`
      ),

    dayTitle: ({ date, isToday }: CalendarDay) =>
      isToday ? `${home.date(date)}, ${pick('bugün', 'today')}` : home.date(date),
    dayCount: ({ doses, isFuture }: CalendarDay): string | undefined =>
      doses.length === 0
        ? undefined
        : isFuture
          ? pick(`${doses.length} doz planlı`, `${doses.length} planned`)
          : home.dayCount(doses),
    noDoses: ({ isToday, isFuture }: CalendarDay) =>
      isToday || isFuture
        ? pick('Bu gün için planlı doz yok.', 'No doses planned for this day.')
        : pick('Bu gün için doz kaydı yok.', 'No dose records for this day.'),
    medicineName,
    doseTime: (dose: DayDose) => home.doseTime(dose, dose.plannedAt),
    doseStatus: home.doseStatus,
    snoozed: (count: number) =>
      pick(`${count} kez ertelendi`, `Snoozed ${count === 1 ? 'once' : `${count} times`}`),
    skipReason: (dose: DayDose): string => {
      const reason = dose.reminder.log && describeSkipReason(dose.reminder.log, language);
      return reason ? `${pick('Atlama nedeni', 'Reason')}: ${reason}` : '';
    },

    period: pick('Dönem', 'Period'),
    days: (count: ReportDays) => pick(`${count} gün`, `${count} days`),
    lastDays: (count: ReportDays) => pick(`Son ${count} gün`, `Last ${count} days`),
    percent,
    takenOf: ({ taken, planned }: Share) =>
      pick(`${planned} dozdan ${taken} tanesi alındı`, `${taken} of ${planned} doses taken`),
    change: (points: number, days: ReportDays): string =>
      points === 0
        ? pick(`Önceki ${days} günle aynı`, `Same as the previous ${days} days`)
        : pick(
            `Önceki ${days} güne göre ${Math.abs(points)} puan ${points > 0 ? 'yüksek' : 'düşük'}`,
            `${Math.abs(points)} ${Math.abs(points) === 1 ? 'point' : 'points'} ${points > 0 ? 'higher' : 'lower'} than the previous ${days} days`
          ),
    /** Yargılamaz, sayının ne anlattığını söyler. */
    sentence: ({ taken, planned, missed, weakestSlot }: AdherenceReport): string => {
      if (taken === planned) {
        return pick(
          'Kayıtlarda kaçan ya da atlanan doz yok.',
          'No missed or skipped doses on record.'
        );
      }
      if (missed === 0) {
        return pick(
          'Kayıtlarda kaçan doz yok, yalnız atlanan dozlar var.',
          'No missed doses on record, only skipped ones.'
        );
      }
      if (weakestSlot) {
        const slot = lower(home.slotName(weakestSlot));
        return pick(`En çok ${slot} dozları kaçıyor.`, `Most missed doses are in the ${slot}.`);
      }
      return missed === 1
        ? pick('Bu dönemde 1 doz kaçtı.', '1 dose was missed in this period.')
        : pick(
            'Kaçan dozlar günün vakitlerine dağılmış.',
            'Missed doses are spread across the day.'
          );
    },
    unmarkedNote: (count: number): string =>
      count === 0
        ? ''
        : pick(
            `${count} dozun kaydı yok. Alınıp alınmadığı bilinmediği için orana katılmadı.`,
            `${count} ${count === 1 ? 'dose has' : 'doses have'} no record, so ${count === 1 ? 'it is' : 'they are'} not included in the rate.`
          ),
    bySlot: pick('Vakte göre', 'By time of day'),
    slotShare: ({ rate, planned, taken }: Share): string => {
      const left = planned - taken;
      const text = percent(rate ?? 0);
      return left === 0
        ? text
        : pick(`${text}, ${left} doz alınmadı`, `${text}, ${left} not taken`);
    },
    reviewAlarm: (slot: TimeSlotKey) =>
      pick(
        `${home.slotName(slot)} alarmını gözden geçirin`,
        `Review your ${lower(home.slotName(slot))} alarm`
      ),
    reviewAlarmDetail: pick(
      'Saati değiştirmek isterseniz önce doktorunuza ya da eczacınıza sorun.',
      'If you want to change the time, ask your doctor or pharmacist first.'
    ),
    /** Sütunların neyi gösterdiği: 30 ve 90 günün yalnız tam haftaları çizilir. */
    columnsDetail: (count: number, days: ReportDays) =>
      days === 7
        ? pick('yüzde', 'percent')
        : pick(`son ${count} hafta, yüzde`, `last ${count} weeks, percent`),
    byColumn: (days: ReportDays) =>
      days === 7 ? pick('Güne göre', 'By day') : pick('Haftaya göre', 'By week'),
    columnName: ({ start }: { start: Date }, days: ReportDays): string =>
      days === 7 ? format(start, 'EEE', { locale }) : format(start, 'd.MM'),
    /** Sütunların sözlü karşılığı; kaydı olmayan "kayıt yok" okunur. */
    columnsLabel: (columns: AdherenceReport['columns'], days: ReportDays): string =>
      columns
        .map(({ start, rate }) => {
          const name =
            days === 7
              ? format(start, 'EEEE', { locale })
              : pick(`${shortDate(start)} haftası`, `week of ${shortDate(start)}`);
          return `${name} ${rate === null ? pick('kayıt yok', 'no records') : percent(rate)}`;
        })
        .join(', '),
    byMedicine: pick('İlaca göre', 'By medicine'),
    medicineShare: ({ rate, taken, planned }: Share): string =>
      rate === null
        ? pick('Bu dönemde kayıt yok', 'No records in this period')
        : `${percent(rate)}, ${taken}/${planned}`,
    emptyTitle: pick('Rapor için kayıt gerekiyor', 'Your report needs some records'),
    emptyText: pick(
      'Birkaç gün dozlarınızı işaretleyin; hangi vaktin zorladığını burada görürsünüz.',
      'Mark your doses for a few days to see which time of day is hardest.'
    ),

    makeReport: (days: ReportDays) =>
      pick(`Son ${days} günün doktor raporu`, `Doctor report, last ${days} days`),
    reportSheetTitle: pick('Doktor raporu', 'Doctor report'),
    reportSheetText: pick(
      'Hangi dönem için PDF hazırlansın?',
      'Which period should the PDF cover?'
    ),
    share: pick('Özeti paylaş', 'Share summary'),
    shareTitle: pick('İlaç kullanım özeti', 'Medication summary'),
    /** Doktora da gidebilir: oranın dışında kalan dozlar ve kaydı olmayan ilaçlar da yazılır. */
    shareMessage: (report: AdherenceReport, days: ReportDays, unmarkedNote: string): string => {
      const title = pick(
        `İlaç kullanım özeti, son ${days} gün`,
        `Medication summary, last ${days} days`
      );
      const noRecords = pick('Bu dönemde kayıt yok', 'No records in this period');
      if (report.rate === null) return `${title}\n${noRecords}`;
      return [
        title,
        `${pick('Alınan doz', 'Doses taken')}: ${report.taken} / ${report.planned} (${percent(report.rate)})`,
        `${pick('Kaçan doz', 'Missed')}: ${report.missed}, ${pick('atlanan doz', 'skipped')}: ${report.skipped}`,
        ...(unmarkedNote ? [unmarkedNote] : []),
        '',
        pick('İlaca göre alınan / kayıtlı doz', 'Doses taken / recorded, by medicine'),
        ...report.medicines.map(
          ({ medicine, share }) =>
            `${medicineName(medicine)}: ${share.hasData ? `${share.taken}/${share.planned}` : noRecords}`
        ),
      ].join('\n');
    },

    measurements: pick('Ölçümler', 'Measurements'),
    averageBloodPressure: pick('Ortalama tansiyon', 'Average blood pressure'),
    averageGlucose: pick('Ortalama kan şekeri', 'Average blood sugar'),
    averagePulse: pick('Ortalama nabız', 'Average heart rate'),
    pulseUnit: pick('atım/dk', 'bpm'),
    addMeasurement: pick('Ölçüm ekle', 'Add measurement'),

    errorTitle: pick('Hata', 'Error'),
    reportFailed: pick('PDF oluşturulamadı.', 'Could not generate the PDF.'),
    shareFailed: pick('Özet paylaşılamadı.', 'Could not share the summary.'),
    close: pick('Kapat', 'Close'),
  };
}

export type CalendarCopy = ReturnType<typeof getCalendarCopy>;
