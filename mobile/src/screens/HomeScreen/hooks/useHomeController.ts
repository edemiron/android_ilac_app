/**
 * Bugün ekranının verisi ve eylemleri. Kararlar `../dayBox` içindeki saf işlevlerdedir; burada
 * depo okunur, seçilen gün ve göz tutulur, doz kayıtları yazılır.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { addDays, format, parseISO, startOfWeek, subDays } from 'date-fns';
import { useAlert } from '../../../contexts/AlertContext';
import { useAuth } from '../../../contexts/AuthContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useHaptics } from '../../../hooks/useHaptics';
import { useNow } from '../../../hooks/useNow';
import { filterLowStockMedicines } from '../../../stores/helpers/dateTime';
import { createDayReminderReader } from '../../../stores/helpers/dayReminders';
import { getDoseSnoozeCount } from '../../../stores/helpers/snoozes';
import { useMedicineStore } from '../../../stores/medicineStore';
import { generateId } from '../../../utils/idGenerator';
import { createScopedLogger } from '../../../utils/logger';
import { cancelNotification, scheduleSnoozeNotification } from '../../../utils/notifications';
import { resolveSnoozeRights } from '../../AlarmScreen/helpers';
import { getHomeCopy } from '../copy';
import {
  buildDayDoses,
  buildDaySlots,
  isOpenDose,
  resolveHero,
  summarizeDay,
  type DayDose,
  type DaySummary,
} from '../dayBox';
import type { TimeSlotKey } from '../types';

const log = createScopedLogger('HomeController');
const DAY_KEY = 'yyyy-MM-dd';

export function useHomeController() {
  const { language } = useLanguage();
  const { user } = useAuth();
  const { showError } = useAlert();
  const haptics = useHaptics();
  const now = useNow();
  const copy = useMemo(() => getHomeCopy(language), [language]);

  const medicines = useMedicineStore(state => state.medicines);
  const reminderTimes = useMedicineStore(state => state.reminderTimes);
  const medicineLogs = useMedicineStore(state => state.medicineLogs);
  const snoozes = useMedicineStore(state => state.snoozes);
  const doseSnoozeCounts = useMedicineStore(state => state.doseSnoozeCounts);
  const settings = useMedicineStore(state => state.settings);
  const updateSettings = useMedicineStore(state => state.updateSettings);
  const logMedicineTaken = useMedicineStore(state => state.logMedicineTaken);
  const logMedicineSkipped = useMedicineStore(state => state.logMedicineSkipped);
  const settleUndoableDoses = useMedicineStore(state => state.settleUndoableDoses);
  const createSnooze = useMedicineStore(state => state.createSnooze);

  /** `null` = bugün; böylece gece yarısından sonra ekran yeni güne geçer. */
  const [pickedDateKey, setPickedDateKey] = useState<string | null>(null);
  const [openSlotKey, setOpenSlotKey] = useState<TimeSlotKey | null>(null);

  const todayKey = format(now, DAY_KEY);
  const dateKey = pickedDateKey ?? todayKey;
  const isToday = dateKey === todayKey;
  const isFuture = dateKey > todayKey;
  const date = useMemo(() => parseISO(dateKey), [dateKey]);

  // Gün değişince seçim düşer: dün açık bırakılan göz bugünün dozunu yanlış güne yazdırmasın.
  useEffect(() => {
    setPickedDateKey(null);
    setOpenSlotKey(null);
  }, [todayKey]);

  const readDay = useMemo(
    () => createDayReminderReader(medicines, reminderTimes, medicineLogs),
    [medicines, reminderTimes, medicineLogs]
  );

  const dosesOf = useCallback(
    (day: Date) => buildDayDoses(readDay(day), snoozes, day, now),
    [readDay, snoozes, now]
  );

  const view = useMemo(() => {
    const doses = dosesOf(date);
    // Gece 23.30 dozu 00.10'da hâlâ bekliyor olabilir: kaçmış sayılana kadar bugünde de görünür.
    const overnight = isToday ? dosesOf(subDays(date, 1)).filter(isOpenDose) : [];
    const upcoming = isToday ? dosesOf(addDays(date, 1)) : [];
    const slots = buildDaySlots(doses);
    const hero = resolveHero({
      upNext: isToday ? [...overnight, ...doses] : [],
      openSlot: slots.find(slot => slot.key === openSlotKey),
      readOnly: isFuture,
    });
    const next = hero.kind === 'doses' ? hero.doses[0] : undefined;
    return {
      doses,
      slots,
      hero,
      /** Listede dünden kalan doz en üstte durur. */
      listed: [...overnight, ...doses],
      missed: isToday ? doses.filter(dose => dose.state === 'missed') : [],
      tomorrow: upcoming.filter(
        dose => dose.plannedAt.getTime() === upcoming[0].plannedAt.getTime()
      ),
      focusedSlot: openSlotKey ?? (next && doses.includes(next) ? next.slot : null),
    };
  }, [dosesOf, date, isToday, isFuture, openSlotKey]);

  const weekSummary = useMemo(() => {
    const weekStart = startOfWeek(parseISO(todayKey), { weekStartsOn: 1 });
    const summary: Record<string, DaySummary> = {};
    for (let index = 0; index < 7; index++) {
      const day = addDays(weekStart, index);
      summary[format(day, DAY_KEY)] = summarizeDay(dosesOf(day));
    }
    return summary;
  }, [dosesOf, todayKey]);

  const lowStock = useMemo(() => filterLowStockMedicines(medicines), [medicines]);

  const selectDate = useCallback(
    (day: Date) => {
      const key = format(day, DAY_KEY);
      setPickedDateKey(key === todayKey ? null : key);
      setOpenSlotKey(null);
    },
    [todayKey]
  );

  const toggleSlot = (key: TimeSlotKey) => {
    haptics.trigger('selection');
    setOpenSlotKey(current => (current === key ? null : key));
  };

  // Üç eylem de boş liste alabilir: doz, pencere açıkken alarmdan işaretlenmiş olabilir.

  /** Birlikte ertelenecek dozlarda en az kalan hak geçerlidir. */
  const getSnoozesLeft = (doses: DayDose[]): number =>
    Math.min(
      ...doses.map(({ reminder, scheduledTime }) => {
        const used = getDoseSnoozeCount(doseSnoozeCounts, reminder.reminderTime.id, scheduledTime);
        return resolveSnoozeRights(used, settings.maxSnoozeCount).remainingSnoozes;
      })
    );

  const takeDoses = (doses: DayDose[]) => {
    if (doses.length === 0) return;
    // "Geri al" yalnız son işarete bakar: öncekinin süresi burada biter.
    settleUndoableDoses();
    doses.forEach(({ reminder, scheduledTime }) =>
      logMedicineTaken(reminder.reminderTime.id, scheduledTime, reminder.medicine.id, undefined, {
        undoable: true,
      })
    );
    haptics.trigger('success');
    AccessibilityInfo.announceForAccessibility(`${copy.announceTaken(doses)}. ${copy.undoHint}`);
    setOpenSlotKey(null);
  };

  const skipDoses = (doses: DayDose[], reason: string, note?: string) => {
    if (doses.length === 0) return;
    settleUndoableDoses();
    doses.forEach(({ reminder, scheduledTime }) =>
      logMedicineSkipped(
        reminder.reminderTime.id,
        scheduledTime,
        reminder.medicine.id,
        note,
        reason,
        note,
        { undoable: true }
      )
    );
    haptics.trigger('light');
    AccessibilityInfo.announceForAccessibility(`${copy.announceSkipped(doses)}. ${copy.undoHint}`);
    setOpenSlotKey(null);
  };

  /** Bütün dozların erteleme bildirimini kurar; biri kurulamazsa kurulanları geri alır. */
  const armSnoozes = async (doses: DayDose[], minutes: number) => {
    const armed: { dose: DayDose; snoozeId: string; notificationId: string; triggerTime: Date }[] =
      [];
    for (const dose of doses) {
      const { medicine, reminderTime } = dose.reminder;
      const snoozeId = generateId();
      const used = getDoseSnoozeCount(doseSnoozeCounts, reminderTime.id, dose.scheduledTime);
      const scheduled = await scheduleSnoozeNotification({
        medicine,
        reminderTime,
        snoozeDuration: minutes,
        snoozeId,
        originalScheduledTime: dose.scheduledTime,
        snoozeCount: used + 1,
        // Verilmezse ilaç adını gizleme, sessiz saat ve melodi ayarı yok sayılır.
        settings,
      });
      if (!scheduled) {
        await Promise.all(
          armed.map(({ notificationId, dose: { reminder } }) =>
            cancelNotification(notificationId, {
              medicineId: reminder.medicine.id,
              reminderTimeId: reminder.reminderTime.id,
            })
          )
        );
        throw new Error('Erteleme bildirimi kurulamadı');
      }
      armed.push({ dose, snoozeId, ...scheduled });
    }
    return armed;
  };

  /** Bildirim kurulurken gelen ikinci dokunuş ikinci bir alarm kurmasın. */
  const isSnoozing = useRef(false);

  const snoozeDoses = async (doses: DayDose[], minutes: number) => {
    if (doses.length === 0 || isSnoozing.current) return;
    if (getSnoozesLeft(doses) === 0) {
      showError(copy.snoozeFailed, copy.noSnoozeLeft);
      return;
    }
    isSnoozing.current = true;
    try {
      // Kayıt ve hak düşümü bildirimlerden sonra: kurulamayan erteleme hak harcamaz.
      const armed = await armSnoozes(doses, minutes);
      armed.forEach(({ dose, snoozeId, notificationId, triggerTime }) =>
        createSnooze(
          dose.reminder.medicine.id,
          dose.reminder.reminderTime.id,
          dose.scheduledTime,
          triggerTime,
          notificationId,
          snoozeId
        )
      );
      // Pencere açılmaz: kapatılmadan bırakılırsa çalan alarmın düğmelerini örter. Kart yazar.
      haptics.trigger('success');
      AccessibilityInfo.announceForAccessibility(copy.announceSnoozed(doses, minutes));
      setOpenSlotKey(null);
    } catch (error) {
      log.warn('Erteleme başarısız', error);
      showError(copy.errorTitle, copy.snoozeFailed);
    } finally {
      isSnoozing.current = false;
    }
  };

  return {
    language,
    copy,
    now,
    user,
    firstName: user?.displayName?.split(' ')[0] ?? '',
    senior: settings.seniorModeEnabled ?? false,
    leaveSeniorMode: () => updateSettings({ seniorModeEnabled: false }),

    date,
    isToday,
    isFuture,
    selectDate,
    toggleSlot,
    closeSlot: () => setOpenSlotKey(null),

    ...view,
    medicines,
    lowStock,
    weekSummary,

    getSnoozesLeft,
    takeDoses,
    skipDoses,
    snoozeDoses,
  };
}
