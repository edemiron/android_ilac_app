/** Bugün ekranının bütün metinleri: Türkçe ve İngilizce tek yerde. */
import { differenceInMinutes, format, isSameDay, startOfMinute } from 'date-fns';
import { enUS, tr as trLocale } from 'date-fns/locale';
import { formatStockCount } from '../../domain/doseStock';
import type { UndoableDose, UndoOutcome } from '../../stores/helpers/doseUndo';
import { getInstructionDisplay } from '../AlarmScreen/helpers';
import { decodeDosage } from '../MedicinesScreen/helpers';
import { isEarlyTake, isOverdue, type DayDose, type DaySlot, type DoseState } from './dayBox';
import type { TimeSlotKey } from './types';

const SLOT_NAMES: Record<TimeSlotKey, { tr: string; en: string }> = {
  morning: { tr: 'Sabah', en: 'Morning' },
  noon: { tr: 'Öğle', en: 'Noon' },
  evening: { tr: 'Akşam', en: 'Evening' },
  night: { tr: 'Gece', en: 'Night' },
};

const STATE_NAMES: Record<DoseState, { tr: string; en: string }> = {
  taken: { tr: 'Alındı', en: 'Taken' },
  skipped: { tr: 'Atlandı', en: 'Skipped' },
  missed: { tr: 'Kaçtı', en: 'Missed' },
  unmarked: { tr: 'İşaretlenmedi', en: 'Not marked' },
  late: { tr: 'Gecikti', en: 'Late' },
  now: { tr: 'Şimdi', en: 'Now' },
  snoozed: { tr: 'Ertelendi', en: 'Snoozed' },
  upcoming: { tr: 'Bekliyor', en: 'Waiting' },
};

const clock = (date: Date) => format(date, 'HH:mm');

export function getHomeCopy(language: string) {
  const isTr = language === 'tr';
  const key = isTr ? 'tr' : 'en';
  const locale = isTr ? trLocale : enUS;
  const pick = (tr: string, en: string) => (isTr ? tr : en);

  const duration = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return [
      hours > 0 && pick(`${hours} saat`, `${hours} h`),
      rest > 0 && pick(`${rest} dakika`, `${rest} min`),
    ]
      .filter(Boolean)
      .join(' ');
  };

  const list = (items: string[]): string =>
    items.length < 2
      ? (items[0] ?? '')
      : `${items.slice(0, -1).join(', ')} ${pick('ve', 'and')} ${items[items.length - 1]}`;

  /** Aynı adlı iki ilaç (ör. iki ayrı miligram) kayıtlı dozuyla ayrılır. */
  const names = (doses: DayDose[]): string => {
    const medicines = doses.map(dose => dose.reminder.medicine);
    return list(
      medicines.map(({ id, name, dosage }) =>
        medicines.some(other => other.id !== id && other.name === name)
          ? `${name} ${decodeDosage(dosage)}`.trim()
          : name
      )
    );
  };

  const stateName = (state: DoseState) => STATE_NAMES[state][key];

  return {
    slotName: (slot: TimeSlotKey) => SLOT_NAMES[slot][key],
    stateName,

    date: (date: Date) => format(date, pick('d MMMM EEEE', 'EEEE, MMMM d'), { locale }),
    greeting: (now: Date, firstName: string) => {
      const hour = now.getHours();
      const text =
        hour < 5
          ? pick('İyi geceler', 'Good night')
          : hour < 12
            ? pick('Günaydın', 'Good morning')
            : hour < 17
              ? pick('İyi günler', 'Good afternoon')
              : hour < 22
                ? pick('İyi akşamlar', 'Good evening')
                : pick('İyi geceler', 'Good night');
      return firstName ? `${text}, ${firstName}` : text;
    },
    notifications: pick('Bildirimler', 'Notifications'),
    sos: pick('Acil durum, SOS', 'Emergency, SOS'),
    sosHint: pick(
      '112, yakınlara bildirim ve siren seçeneklerini açar',
      'Opens 112, caregiver alert and siren options'
    ),

    /** Gözün altındaki ikinci satır. */
    slotNote: (slot: DaySlot): string => {
      if (!slot.state) return pick('Boş', 'Empty');
      if (slot.state !== 'upcoming' && slot.state !== 'now') return stateName(slot.state);
      const waiting = slot.doses.find(dose => dose.state === slot.state) ?? slot.doses[0];
      return clock(waiting.dueAt);
    },
    slotLabel(slot: DaySlot): string {
      const name = SLOT_NAMES[slot.key][key];
      if (!slot.state) return `${name}, ${pick('planlı doz yok', 'no doses planned')}`;
      const count = pick(
        `${slot.doses.length} dozdan ${slot.takenCount} tanesi alındı`,
        `${slot.takenCount} of ${slot.doses.length} doses taken`
      );
      return `${name}, ${this.slotNote(slot)}, ${count}`;
    },

    relative: (dose: DayDose, now: Date): string => {
      if (dose.state === 'now') return stateName('now');
      // Geçmiş günde "26 saat geçti" bir şey anlatmaz.
      if (isOverdue(dose) && !isSameDay(dose.plannedAt, now)) return stateName(dose.state);
      // Saniyeler atılır: telefonun saati 12:50 iken 13:00 dozu "10 dakika sonra"dır.
      const minutes = differenceInMinutes(dose.dueAt, startOfMinute(now));
      return minutes >= 0
        ? pick(`${duration(Math.max(1, minutes))} sonra`, `in ${duration(Math.max(1, minutes))}`)
        : pick(`${duration(-minutes)} geçti`, `${duration(-minutes)} late`);
    },
    clock,
    /** "100 mg, yemekten sonra". Talimat girilmemişse uydurulmaz, hiç yazılmaz. */
    doseDetail: (dose: DayDose): string => {
      const { dosage, instructions } = dose.reminder.medicine;
      // Saati belli bir dozda "herhangi bir zaman" çelişki olur.
      const instruction =
        instructions === 'any_time' ? null : getInstructionDisplay(instructions, key);
      return [decodeDosage(dosage), instruction?.toLocaleLowerCase(key)].filter(Boolean).join(', ');
    },
    doseStatus: (dose: DayDose): string => {
      const { log } = dose.reminder;
      if (dose.state === 'snoozed') {
        return pick(`Ertelendi, ${clock(dose.dueAt)}`, `Snoozed to ${clock(dose.dueAt)}`);
      }
      const takenAt = dose.state === 'taken' && log?.takenAt ? new Date(log.takenAt) : null;
      return takenAt && isSameDay(takenAt, dose.plannedAt)
        ? `${stateName('taken')} ${clock(takenAt)}`
        : stateName(dose.state);
    },
    /** Listede saat ve göz: "08:00, sabah"; dünden kalan doz "Dün 23:30". */
    doseTime: (dose: DayDose, shownDate: Date): string =>
      isSameDay(dose.plannedAt, shownDate)
        ? `${clock(dose.plannedAt)}, ${SLOT_NAMES[dose.slot][key].toLocaleLowerCase(key)}`
        : pick(`Dün ${clock(dose.plannedAt)}`, `Yesterday ${clock(dose.plannedAt)}`),
    /**
     * Büyük saat dozun planlanan saati değilse hangi doz olduğu: "Dünün 23:30 dozu",
     * "08:00 dozu, ertelendi". Aynı dakikada çalan dozların aslı farklı olabilir.
     */
    doseOrigin: (dose: DayDose, shownDate: Date): string => {
      const isYesterday = !isSameDay(dose.plannedAt, shownDate);
      const isSnoozed = dose.dueAt.getTime() !== dose.plannedAt.getTime();
      if (!isYesterday && !isSnoozed) return '';
      const time = clock(dose.plannedAt);
      const planned = isYesterday
        ? pick(`Dünün ${time} dozu`, `Yesterday’s ${time} dose`)
        : pick(`${time} dozu`, `${time} dose`);
      return isSnoozed ? `${planned}, ${stateName('snoozed').toLocaleLowerCase(key)}` : planned;
    },
    options: pick('Seçenekleri aç', 'Open options'),

    take: (doses: DayDose[], now: Date): string => {
      if (doses.some(dose => isEarlyTake(dose, now))) return pick('Erken aldım', 'I took it early');
      const overdue = doses.find(isOverdue);
      if (overdue) {
        return isSameDay(overdue.plannedAt, now)
          ? pick('Geç de olsa aldım', 'I took it late')
          : pick('Alındı olarak işaretle', 'Mark as taken');
      }
      const count = doses.length;
      if (count === 1) return pick('Aldım', 'I took it');
      if (count === 2) return pick('İkisini de aldım', 'I took both');
      if (count === 3) return pick('Üçünü de aldım', 'I took all 3');
      return pick(`${count} ilacı da aldım`, `I took all ${count}`);
    },
    snooze: pick('Ertele', 'Snooze'),
    snoozeMinutes: (minutes: number) =>
      pick(`${minutes} dakika ertele`, `Snooze ${minutes} minutes`),
    skip: pick('Dozu atla', 'Skip dose'),
    noSnoozeLeft: pick('Bu doz için erteleme hakkınız bitti.', 'No snoozes left for this dose.'),
    /** Açılan pencere karar vermez, eczacıya yönlendirir; düğme de cevap vaat etmez. */
    lateGuide: pick('Geciken doz hakkında', 'About a late dose'),
    listen: pick('Sesli dinle', 'Listen'),
    stopListening: pick('Dinlemeyi durdur', 'Stop listening'),
    /** Ekranda yazanın sesli hâli: "Saat 08:00, 10 dakika geçti. Parol, 500 mg, yemekten sonra." */
    spoken(doses: DayDose[], shownDate: Date, now: Date): string {
      const time = clock(doses[0].dueAt);
      const relative = this.relative(doses[0], now).toLocaleLowerCase(key);
      const medicines = doses.map(dose =>
        [dose.reminder.medicine.name, this.doseDetail(dose), this.doseOrigin(dose, shownDate)]
          .filter(Boolean)
          .join(', ')
      );
      return `${[`${pick('Saat', 'At')} ${time}, ${relative}`, ...medicines].join('. ')}.`;
    },

    earlyTitle: pick('Erken ilaç alım uyarısı', 'Early medication warning'),
    /** Klinik metin: eski doz kartından aynen alındı, yalnız birden çok ada uyarlandı. */
    earlyMessage(doses: DayDose[], now: Date): string {
      const time = clock(doses[0].dueAt);
      const relative = this.relative(doses[0], now);
      return pick(
        `${names(doses)} ${doses.length > 1 ? 'ilaçlarınızın' : 'ilacınızın'} planlanan saati ${time} (${relative}).\n\nİlaçları planlanan saatinden çok önce almak etken maddenin vücutta birikmesine (doz aşımı) ve yan etkilere yol açabilir.\n\n${doses.length > 1 ? 'İlaçları' : 'İlacı'} gerçekten şimdi mi aldınız?`,
        `The scheduled time for ${names(doses)} is ${time} (${relative}).\n\nTaking medication significantly earlier than scheduled may cause drug accumulation and adverse side effects.\n\nDid you really take ${doses.length > 1 ? 'them' : 'it'} now?`
      );
    },
    earlyConfirm: pick('Evet, erken aldım', 'Yes, I took it early'),
    cancel: pick('Vazgeç', 'Cancel'),
    close: pick('Kapat', 'Close'),

    slotSettled: (slot: DaySlot) => `${SLOT_NAMES[slot.key][key]} ${pick('gözü', 'compartment')}`,
    slotEmpty: pick('Bu vakitte planlı ilacınız yok.', 'No medicines planned for this time.'),
    slotFuture: pick(
      'Bu dozlar günü gelince işaretlenir.',
      'These doses can be marked when their day comes.'
    ),
    backToNext: pick('Sıradaki doza dön', 'Back to next dose'),
    backToDay: pick('Güne dön', 'Back to the day'),
    backToToday: pick('Bugüne dön', 'Back to today'),

    noMedicinesTitle: pick('Kutunuz boş', 'Your pillbox is empty'),
    noMedicinesText: pick(
      'İlk ilacınızı ekleyin. Saati gelince telefonunuz çalar, aldığınızda gözün kapağı kapanır.',
      'Add your first medicine. Your phone rings on time, and the lid closes once you take it.'
    ),
    addMedicine: pick('İlaç ekle', 'Add medicine'),
    noDosesTitle: pick('Bugün planlı doz yok', 'No doses scheduled today'),
    allTakenTitle: pick('Bugünün kutusu tamam', 'Today’s box is complete'),
    finishedTitle: pick('Bekleyen doz kalmadı', 'No pending doses left'),
    /** "4 doz alındı, 1 doz atlandı." Sıfır olan yazılmaz. */
    counts: (doses: DayDose[]): string => {
      const parts = (['taken', 'skipped', 'missed'] as const)
        .map(state => ({ state, count: doses.filter(dose => dose.state === state).length }))
        .filter(({ count }) => count > 0)
        .map(({ state, count }) =>
          pick(
            `${count} doz ${stateName(state).toLocaleLowerCase('tr')}`,
            `${count} ${stateName(state).toLowerCase()}`
          )
        );
      return parts.length > 0 ? `${parts.join(', ')}.` : '';
    },
    tomorrow: (doses: DayDose[]): string =>
      doses.length > 0
        ? pick(
            `Sıradaki doz yarın ${clock(doses[0].plannedAt)}, ${names(doses)}.`,
            `Next dose tomorrow at ${clock(doses[0].plannedAt)}: ${names(doses)}.`
          )
        : pick('Yarın için planlı doz yok.', 'No doses planned for tomorrow.'),
    otherDayTitle: (doses: DayDose[]): string =>
      doses.length === 0
        ? pick('Planlı doz yok', 'No doses planned')
        : pick(
            `${doses.length} dozdan ${doses.filter(d => d.state === 'taken').length} tanesi alındı`,
            `${doses.filter(d => d.state === 'taken').length} of ${doses.length} doses taken`
          ),
    pastDayText: pick(
      'Unuttuğunuz bir işaret varsa göze dokunup düzeltin.',
      'If you forgot to mark a dose, tap its compartment.'
    ),

    missedStrip: (doses: DayDose[]): string => {
      const times = [...new Set(doses.map(dose => clock(dose.plannedAt)))];
      return times.length === 1
        ? pick(
            `${times[0]} dozu kaçtı: ${names(doses)}`,
            `Missed the ${times[0]} dose: ${names(doses)}`
          )
        : pick(
            `Bugün ${doses.length} doz kaçtı: ${list(times)}`,
            `${doses.length} doses missed today: ${list(times)}`
          );
    },
    showMissed: pick('Kaçan dozu göster', 'Show missed dose'),

    dayList: pick('Günün listesi', 'Today’s list'),
    dayCount: (doses: DayDose[]) =>
      `${doses.filter(dose => dose.state === 'taken').length} / ${doses.length} ${pick('alındı', 'taken')}`,
    attention: pick('Dikkat gerekenler', 'Needs attention'),
    lowStock: (name: string) => pick(`${name} azalıyor`, `${name} is running low`),
    outOfStock: (name: string) => pick(`${name} bitti`, `${name} has run out`),
    stockLeft: (count: number, unit: string | undefined) => {
      const left = formatStockCount(count, key);
      return pick(
        `${left} ${unit || 'adet'} kaldı`,
        unit ? `${left} ${unit} left` : `${left} left`
      );
    },
    pharmacies: pick('Nöbetçi eczaneler', 'On-duty pharmacies'),

    leaflet: pick('Kullanma talimatı', 'Leaflet'),
    editMedicine: pick('İlacı düzenle', 'Edit medicine'),
    actuallyTook: pick('Aslında aldım', 'I actually took it'),
    snoozeTitle: pick('Ne kadar sonra çalsın?', 'Ring again in how long?'),
    snoozeRights: (count: number) =>
      count === 1
        ? pick('Son erteleme hakkınız.', 'This is your last snooze.')
        : pick(`${count} erteleme hakkınız var.`, `You have ${count} snoozes left.`),
    minutes: (count: number) => pick(`${count} dakika`, `${count} minutes`),

    announceSnoozed: (doses: DayDose[], minutes: number) =>
      pick(
        `${names(doses)} ${minutes} dakika sonra hatırlatılacak.`,
        `${names(doses)} will be reminded in ${minutes} minutes.`
      ),
    errorTitle: pick('Hata', 'Error'),
    snoozeFailed: pick('Erteleme başarısız oldu.', 'Failed to snooze.'),

    expiryTitle: pick('Son kullanma tarihi uyarısı', 'Expiry date warning'),
    expiryText: pick(
      'Aşağıdaki ilaçların son kullanma tarihi yaklaşıyor veya dolmuş:',
      'The following medicines are expiring soon or have expired:'
    ),
    expiryLine: (expiryDate: Date, daysLeft: number): string => {
      const date = format(expiryDate, 'd MMM yyyy', { locale });
      return daysLeft < 0
        ? pick(`Süresi doldu (${date})`, `Expired (${date})`)
        : pick(`${daysLeft} gün kaldı (${date})`, `${daysLeft} days left (${date})`);
    },
    ok: pick('Tamam', 'OK'),

    announceTaken: (doses: DayDose[]) =>
      pick(`${names(doses)} alındı olarak işaretlendi`, `${names(doses)} marked as taken`),
    announceSkipped: (doses: DayDose[]) =>
      pick(`${names(doses)} atlandı olarak işaretlendi`, `${names(doses)} marked as skipped`),
    undo: pick('Geri al', 'Undo'),
    undoHint: pick(
      'Geri almak için ekranın altındaki Geri al düğmesini kullanın.',
      'To undo, use the Undo button at the bottom of the screen.'
    ),
    undoStrip: (undoable: ReadonlyArray<UndoableDose>): string => {
      const [{ log, markedAt }] = undoable;
      const subject =
        undoable.length === 1
          ? log.medicineName || pick('İlaç', 'Medicine')
          : pick(`${undoable.length} ilaç`, `${undoable.length} medicines`);
      return log.status === 'taken'
        ? pick(
            `${subject} alındı, ${clock(new Date(markedAt))}`,
            `${subject} taken, ${clock(new Date(markedAt))}`
          )
        : pick(`${subject} atlandı`, `${subject} skipped`);
    },
    undone: {
      rings: pick('Geri alındı. Doz yeniden bekliyor.', 'Undone. The dose is waiting again.'),
      silent: pick(
        'Geri alındı. Doz bekliyor, alarmı bugün bir daha çalmaz.',
        'Undone. The dose is waiting, but its alarm will not ring again today.'
      ),
      restored: pick(
        'Geri alındı. Doz önceki durumuna döndü.',
        'Undone. The dose is back to its previous status.'
      ),
    } satisfies Record<UndoOutcome, string>,
    names,
    /** Atlama penceresi: hangi ilaç, hangi saatin dozu. */
    skipSubject(doses: DayDose[], shownDate: Date): string {
      const times = new Set(doses.map(dose => this.doseTime(dose, shownDate)));
      return [names(doses), ...times].join('\n');
    },
    standardMode: pick('Standart moda dön', 'Switch to standard mode'),
  };
}

export type HomeCopy = ReturnType<typeof getHomeCopy>;
