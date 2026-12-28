import {
  getAlarmKey,
  getNotificationIdForAlarmData,
  hasRingingDoseBeenLogged,
  handleIncomingAlarmNavigation,
  canLinkOpenAlarm,
  AlarmNavigationData,
  AlarmNavigationDependencies,
  AlarmNavigationStore,
} from '../../utils/alarmNavigation';
import type { Medicine, ReminderTime, Snooze, MedicineLog } from '../../types';

describe('alarmNavigation utils', () => {
  describe('getAlarmKey', () => {
    it('builds minute-level unique key', () => {
      const data: AlarmNavigationData = {
        medicineId: 'med-1',
        reminderTimeId: 'rt-1',
        scheduledTime: '2024-06-25T08:00:00Z',
      };
      const now = new Date('2024-06-25T08:00:30Z');
      const key = getAlarmKey(data, now);
      expect(key).toContain('med-1');
      expect(key).toContain('rt-1');
      // Dakika seviyesinde — ayni dakika icinde ayni key
    });

    /**
     * ⚠️ v1.7.4 — BU TEST ESKIDEN HATAYI SABITLIYORDU.
     * Adi "produces different keys for different minutes" idi ve
     * `expect(key1).not.toBe(key2)` diyordu. Yani anahtarin duvar saati
     * dakikasina baglı olmasi BILEREK dogrulaniyordu. Oysa ayni calmanin
     * girisleri saniyeler arayla gelir; calma dakika sinirina denk gelince
     * iki yol iki FARKLI anahtar uretiyor, tekillestirme tutmuyor ve alarm
     * ekrani ust uste iki kez aciliyordu (bkz. utils/notifications/alarmDedup.ts).
     * Dogru iddia bunun TERSI: anahtar YALNIZCA dozun kimligine baglidir.
     */
    it('ayni doz icin anahtar duvar saatinden BAGIMSIZDIR (dakika siniri regresyonu)', () => {
      const data: AlarmNavigationData = {
        medicineId: 'med-1',
        reminderTimeId: 'rt-1',
        scheduledTime: '2024-06-25T08:00:00Z',
      };
      const key1 = getAlarmKey(data, new Date('2024-06-25T08:00:59.800Z'));
      const key2 = getAlarmKey(data, new Date('2024-06-25T08:01:00.300Z'));
      expect(key1).toBe(key2);
      expect(key1).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    });

    it('erteleme calmasi ana alarmdan ayri anahtar alir', () => {
      const base: AlarmNavigationData = {
        medicineId: 'med-1',
        reminderTimeId: 'rt-1',
        scheduledTime: '2024-06-25T08:00:00Z',
      };
      const now = new Date('2024-06-25T08:00:30Z');
      expect(getAlarmKey({ ...base, isSnooze: 'true', snoozeId: 'sn-1' }, now)).not.toBe(
        getAlarmKey(base, now)
      );
    });
  });

  describe('getNotificationIdForAlarmData', () => {
    /**
     * v1.7.1: eskiden 2 parametreli `snooze-<med>-<rt>` uretiliyordu ve bu test
     * o degeri PINLIYORDU. Ama `scheduleSnoozeNotification` (ve boot geri
     * yuklemesi) bildirimi 3 parametreli `snooze-<med>-<rt>-<snoozeId>`
     * kimligiyle olusturuyor — yani `dismissCurrentNotification` var olmayan
     * bir kimligi iptal ediyor, erteleme bildirimi ekranda kaliyordu.
     */
    it('returns the 3-part snooze ID (matches the notification actually created)', () => {
      const data: AlarmNavigationData = {
        medicineId: 'med-1',
        reminderTimeId: 'rt-1',
        scheduledTime: '2024-06-25T08:00:00Z',
        isSnooze: 'true',
        snoozeId: 'snooze-1',
      };
      expect(getNotificationIdForAlarmData(data)).toBe('snooze-med-1-rt-1-snooze-1');
    });

    it('returns alarm ID when isSnooze is false or missing', () => {
      const data: AlarmNavigationData = {
        medicineId: 'med-1',
        reminderTimeId: 'rt-1',
        scheduledTime: '2024-06-25T08:00:00Z',
      };
      expect(getNotificationIdForAlarmData(data)).toBe('alarm-med-1-rt-1');
    });
  });

  describe('hasRingingDoseBeenLogged', () => {
    const isLogged = (
      medicineLogs: AlarmNavigationStore['medicineLogs'],
      data: AlarmNavigationData,
      now: Date
    ) =>
      hasRingingDoseBeenLogged({ medicineLogs, getReminderTimesForMedicine: () => [] }, data, now);

    it('returns true when log exists for today with taken status', () => {
      const logs: AlarmNavigationStore['medicineLogs'] = [
        {
          medicineId: 'med-1',
          reminderTimeId: 'rt-1',
          scheduledTime: '2024-06-25T08:00:00Z',
          status: 'taken',
        },
      ];
      const data: AlarmNavigationData = {
        medicineId: 'med-1',
        reminderTimeId: 'rt-1',
        scheduledTime: '2024-06-25T08:00:00Z',
      };
      expect(isLogged(logs, data, new Date('2024-06-25T10:00:00Z'))).toBe(true);
    });

    it('returns false when no log exists', () => {
      const data: AlarmNavigationData = {
        medicineId: 'med-1',
        reminderTimeId: 'rt-1',
        scheduledTime: '2024-06-25T08:00:00Z',
      };
      expect(isLogged([], data, new Date('2024-06-25T10:00:00Z'))).toBe(false);
    });

    // ⚠️ v1.7.4 REGRESYON — bu test eskiden YANLIS POZITIF geciyordu.
    // Fixture'da `medicineId` YOKTU (tip de zorunlu tutmuyordu), kod ise
    // `(log as any).medicineId === data.medicineId` OR dalina bakiyordu.
    // Gercek hayatta `medicineId` her logda dolu oldugu icin bu senaryo
    // (ayni ilacin SABAH dozu alinmis, AKSAM dozu bekliyor) uretimde `true`
    // donuyor ve aksam alarmi hic calmiyordu. Fixture artik gercekci.
    it('returns false when log exists but for different reminderTimeId (ayni ilacin baska dozu)', () => {
      const logs: AlarmNavigationStore['medicineLogs'] = [
        {
          medicineId: 'med-1',
          reminderTimeId: 'rt-OTHER',
          scheduledTime: '2024-06-25T08:00:00Z',
          status: 'taken',
        },
      ];
      const data: AlarmNavigationData = {
        medicineId: 'med-1',
        reminderTimeId: 'rt-1',
        scheduledTime: '2024-06-25T20:00:00Z',
      };
      expect(isLogged(logs, data, new Date('2024-06-25T20:00:00Z'))).toBe(false);
    });

    it('atlanan doz da cozumlenmis sayilir (ayni reminderTimeId)', () => {
      const logs: AlarmNavigationStore['medicineLogs'] = [
        {
          medicineId: 'med-1',
          reminderTimeId: 'rt-1',
          scheduledTime: '2024-06-25T08:00:00Z',
          status: 'skipped',
        },
      ];
      const data: AlarmNavigationData = {
        medicineId: 'med-1',
        reminderTimeId: 'rt-1',
        scheduledTime: '2024-06-25T08:00:00Z',
      };
      expect(isLogged(logs, data, new Date('2024-06-25T10:00:00Z'))).toBe(true);
    });

    it('bekleyen (pending) log alarmi susturmaz', () => {
      const logs: AlarmNavigationStore['medicineLogs'] = [
        {
          medicineId: 'med-1',
          reminderTimeId: 'rt-1',
          scheduledTime: '2024-06-25T08:00:00Z',
          status: 'pending',
        },
      ];
      const data: AlarmNavigationData = {
        medicineId: 'med-1',
        reminderTimeId: 'rt-1',
        scheduledTime: '2024-06-25T08:00:00Z',
      };
      expect(isLogged(logs, data, new Date('2024-06-25T10:00:00Z'))).toBe(false);
    });
  });

  describe('handleIncomingAlarmNavigation (Sprint 6)', () => {
    const mockMedicine: Medicine = {
      id: 'med-1',
      name: 'Test Med',
      dosage: '500mg',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
      isActive: true,
      color: '#FF6B6B',
      frequency: { type: 'daily' } as unknown as Medicine['frequency'],
    } as unknown as Medicine;

    const mockReminderTime: ReminderTime = {
      id: 'rt-1',
      medicineId: 'med-1',
      time: '08:00',
      isEnabled: true,
    };

    function makeDeps(
      overrides?: Partial<AlarmNavigationDependencies>
    ): AlarmNavigationDependencies {
      const activeKeys = new Set<string>();
      const store: AlarmNavigationStore = {
        getMedicineById: jest.fn().mockReturnValue(mockMedicine),
        getReminderTimesForMedicine: jest.fn().mockReturnValue([mockReminderTime]),
        medicineLogs: [],
        snoozes: [] as Snooze[],
        setAlarmActive: jest.fn(),
        deactivateSnooze: jest.fn(),
      };

      return {
        now: () => new Date('2024-06-25T08:00:30Z'),
        isAlarmHandled: jest.fn().mockResolvedValue(false),
        navigationReady: true,
        setPendingAlarm: jest.fn(),
        activeAlarmKeys: activeKeys,
        scheduleAlarmKeyCleanup: jest.fn(),
        navigateToAlarmScreen: jest.fn(),
        cancelMedicineNotifications: jest.fn().mockResolvedValue(undefined),
        endRejectedAlarm: jest.fn().mockResolvedValue(undefined),
        storeState: store,
        logger: { debug: jest.fn(), warn: jest.fn() },
        ...overrides,
      };
    }

    const baseData: AlarmNavigationData = {
      medicineId: 'med-1',
      reminderTimeId: 'rt-1',
      scheduledTime: '2024-06-25T08:00:00Z',
    };

    it('returns "handled" when isAlarmHandled is true', async () => {
      const deps = makeDeps({
        isAlarmHandled: jest
          .fn()
          .mockResolvedValue(true) as AlarmNavigationDependencies['isAlarmHandled'],
      });

      const result = await handleIncomingAlarmNavigation(baseData, deps);

      expect(result).toBe('handled');
      expect(deps.navigateToAlarmScreen).not.toHaveBeenCalled();
    });

    it('returns "queued" and calls setPendingAlarm when navigation not ready', async () => {
      const deps = makeDeps({ navigationReady: false });

      const result = await handleIncomingAlarmNavigation(baseData, deps);

      expect(result).toBe('queued');
      expect(deps.setPendingAlarm).toHaveBeenCalledWith(baseData);
      expect(deps.navigateToAlarmScreen).not.toHaveBeenCalled();
    });

    it('returns "duplicate" when alarm key already in active set', async () => {
      const deps = makeDeps();
      // Pre-populate active keys with the alarm key. Pure function uses
      // date-fns format(now, 'yyyy-MM-dd-HH-mm') which respects local timezone.
      // With now = 2024-06-25T08:00:30Z, the format yields local time.
      // We compute it via the same format for consistency.
      const alarmKey = getAlarmKey(baseData, new Date('2024-06-25T08:00:30Z'));
      deps.activeAlarmKeys.add(alarmKey);

      const result = await handleIncomingAlarmNavigation(baseData, deps);

      expect(result).toBe('duplicate');
      expect(deps.navigateToAlarmScreen).not.toHaveBeenCalled();
    });

    it('returns "dismissed" and cancels notifications when medicine is missing', async () => {
      const deps = makeDeps();
      (deps.storeState.getMedicineById as jest.Mock).mockReturnValue(undefined);

      const result = await handleIncomingAlarmNavigation(baseData, deps);

      expect(result).toBe('dismissed');
      expect(deps.cancelMedicineNotifications).toHaveBeenCalledWith('med-1');
      expect(deps.navigateToAlarmScreen).not.toHaveBeenCalled();
    });

    it('returns "dismissed" and deactivates snooze when alarm already logged today', async () => {
      const snooze: Snooze = {
        id: 'sn-1',
        medicineId: 'med-1',
        reminderTimeId: 'rt-1',
        originalScheduledTime: '2024-06-25T08:00:00Z',
        triggerTime: '2024-06-25T08:05:00Z',
        isActive: true,
        createdAt: '2024-06-25T08:00:00Z',
        notificationId: 'notif-1',
        snoozeCount: 1,
      };
      const loggedToday: MedicineLog = {
        id: 'log-1',
        medicineId: 'med-1',
        reminderTimeId: 'rt-1',
        scheduledTime: '2024-06-25T08:00:00Z',
        status: 'taken',
        takenAt: '2024-06-25T08:01:00Z',
      };
      const deps = makeDeps({
        storeState: {
          ...makeDeps().storeState,
          medicineLogs: [loggedToday],
          snoozes: [snooze],
        },
      });
      const dataWithSnooze: AlarmNavigationData = {
        ...baseData,
        isSnooze: 'true',
        snoozeId: 'sn-1',
      };

      const result = await handleIncomingAlarmNavigation(dataWithSnooze, deps);

      expect(result).toBe('dismissed');
      expect(deps.storeState.deactivateSnooze).toHaveBeenCalledWith('sn-1');
      expect(deps.navigateToAlarmScreen).not.toHaveBeenCalled();
    });

    it('returns "dismissed" when snooze is inactive', async () => {
      const inactiveSnooze: Snooze = {
        id: 'sn-1',
        medicineId: 'med-1',
        reminderTimeId: 'rt-1',
        originalScheduledTime: '2024-06-25T08:00:00Z',
        triggerTime: '2024-06-25T08:05:00Z',
        isActive: false,
        createdAt: '2024-06-25T08:00:00Z',
        notificationId: 'notif-1',
        snoozeCount: 1,
      };
      const deps = makeDeps({
        storeState: {
          ...makeDeps().storeState,
          snoozes: [inactiveSnooze],
        },
      });
      const dataWithSnooze: AlarmNavigationData = {
        ...baseData,
        isSnooze: 'true',
        snoozeId: 'sn-1',
      };

      const result = await handleIncomingAlarmNavigation(dataWithSnooze, deps);

      expect(result).toBe('dismissed');
      expect(deps.navigateToAlarmScreen).not.toHaveBeenCalled();
    });

    it('returns "navigated" with all side effects when valid', async () => {
      const deps = makeDeps();

      const result = await handleIncomingAlarmNavigation(baseData, deps);

      expect(result).toBe('navigated');
      expect(deps.navigateToAlarmScreen).toHaveBeenCalledWith({
        medicineId: 'med-1',
        reminderTimeId: 'rt-1',
        scheduledTime: '2024-06-25T08:00:00Z',
        snoozeCount: undefined,
        originalScheduledTime: undefined,
        isSnooze: undefined,
        snoozeId: undefined,
      });
      expect(deps.scheduleAlarmKeyCleanup).toHaveBeenCalledTimes(1);
      expect(deps.storeState.setAlarmActive).toHaveBeenCalledWith(
        mockMedicine,
        mockReminderTime,
        '2024-06-25T08:00:00Z'
      );
      // Active keys should include the alarm key
      const expectedKey = getAlarmKey(baseData, new Date('2024-06-25T08:00:30Z'));
      expect(deps.activeAlarmKeys.has(expectedKey)).toBe(true);
    });

    it('parses snoozeCount as integer when present', async () => {
      const deps = makeDeps();
      const dataWithCount: AlarmNavigationData = {
        ...baseData,
        snoozeCount: '3',
      };

      const result = await handleIncomingAlarmNavigation(dataWithCount, deps);

      expect(result).toBe('navigated');
      expect(deps.navigateToAlarmScreen).toHaveBeenCalledWith(
        expect.objectContaining({ snoozeCount: 3 })
      );
    });

    it('rejects premature alarms scheduled > 15 minutes in the future', async () => {
      // Alarm 12:00'de ama su an 08:00 (4 saat once sahte tetikleme geldi)
      const mockReminder12: ReminderTime = {
        ...mockReminderTime,
        id: 'rt-12',
        time: '12:00',
      };
      const deps = makeDeps({
        now: () => new Date('2024-06-25T08:00:00Z'),
        storeState: {
          ...makeDeps().storeState,
          getReminderTimesForMedicine: jest.fn().mockReturnValue([mockReminder12]),
        },
      });
      const prematureData: AlarmNavigationData = {
        medicineId: 'med-1',
        reminderTimeId: 'rt-12',
        scheduledTime: '2024-06-25T12:00:00Z',
      };

      const result = await handleIncomingAlarmNavigation(prematureData, deps);

      expect(result).toBe('dismissed');
      expect(deps.navigateToAlarmScreen).not.toHaveBeenCalled();
    });

    describe('gece yarısını geçen 23:59 dozu', () => {
      const ringAt = new Date(2024, 5, 25, 23, 59);
      const data: AlarmNavigationData = {
        medicineId: 'med-1',
        reminderTimeId: 'rt-1',
        scheduledTime: String(ringAt.getTime()),
      };
      const takenOn = (scheduledTime: string) =>
        ({
          id: 'log-1',
          medicineId: 'med-1',
          reminderTimeId: 'rt-1',
          scheduledTime,
          status: 'taken',
        }) as unknown as MedicineLog;
      const depsAt = (now: Date, medicineLogs: MedicineLog[] = []) => {
        const deps = makeDeps({ now: () => now });
        deps.storeState.medicineLogs = medicineLogs;
        (deps.storeState.getReminderTimesForMedicine as jest.Mock).mockReturnValue([
          { ...mockReminderTime, time: '23:59' },
        ]);
        return deps;
      };

      it('alarm ekranını açar, pencereye ve sese dokunmaz', async () => {
        // 01:40: Gece Modu yinelemesine dozdan 60 dakikadan uzun süre sonra dokunuş.
        for (const now of [
          new Date(2024, 5, 26, 0, 0, 5),
          new Date(2024, 5, 26, 0, 40),
          new Date(2024, 5, 26, 1, 40),
        ]) {
          const deps = depsAt(now);
          expect(await handleIncomingAlarmNavigation(data, deps)).toBe('navigated');
          expect(deps.navigateToAlarmScreen).toHaveBeenCalledWith(
            expect.objectContaining({ scheduledTime: data.scheduledTime })
          );
          expect(deps.endRejectedAlarm).not.toHaveBeenCalled();
        }
      });

      it('dün erken alınmışsa ekran açılmaz; bağlantı da açamaz', async () => {
        const now = new Date(2024, 5, 26, 0, 0, 5);
        const deps = depsAt(now, [takenOn('2024-06-25T23:59:00')]);
        expect(await handleIncomingAlarmNavigation(data, deps)).toBe('dismissed');
        expect(deps.endRejectedAlarm).toHaveBeenCalledWith(data, { stopRinging: true });
        const url = `ilachatirlatici://alarm?medicineId=med-1&reminderTimeId=rt-1&scheduledTime=${data.scheduledTime}&isSnooze=false`;
        expect(canLinkOpenAlarm(url, deps.storeState, true, now)).toBe(false);
        expect(canLinkOpenAlarm(url, depsAt(now).storeState, true, now)).toBe(true);
      });

      it('gece yarısından sonra çalan ertelemesi de açılır; doz dün alındıysa açılmaz', async () => {
        const now = new Date(2024, 5, 26, 0, 7, 2);
        const snooze = {
          ...data,
          scheduledTime: String(new Date(2024, 5, 26, 0, 7).getTime()),
          isSnooze: 'true',
        };
        expect(await handleIncomingAlarmNavigation(snooze, depsAt(now))).toBe('navigated');
        const logged = depsAt(now, [takenOn('2024-06-25T23:59:00')]);
        expect(await handleIncomingAlarmNavigation(snooze, logged)).toBe('dismissed');
      });

      it('ertesi sabah yeniden teslim edilen eski alarm yine reddedilir', async () => {
        const deps = depsAt(new Date(2024, 5, 26, 8, 0));
        expect(await handleIncomingAlarmNavigation(data, deps)).toBe('dismissed');
        expect(deps.navigateToAlarmScreen).not.toHaveBeenCalled();
      });

      it('ertesi akşamın alarmı dünkü kayıt yüzünden susmaz', async () => {
        const next = new Date(2024, 5, 26, 23, 59);
        const deps = depsAt(new Date(next.getTime() + 2000), [takenOn('2024-06-25T23:59:00')]);
        const nextData = { ...data, scheduledTime: String(next.getTime()) };
        expect(await handleIncomingAlarmNavigation(nextData, deps)).toBe('navigated');
      });
    });

    describe('canLinkOpenAlarm', () => {
      const url =
        'ilachatirlatici://alarm?medicineId=med-1&reminderTimeId=rt-1&scheduledTime=2024-06-25T08:00:00&isSnooze=false';
      const now = new Date('2024-06-25T08:00:30Z');
      const log = {
        id: 'log-1',
        medicineId: 'med-1',
        reminderTimeId: 'rt-1',
        scheduledTime: '2024-06-25T08:00:00Z',
        status: 'taken',
      } as unknown as MedicineLog;
      const store = (medicine: Medicine | undefined, medicineLogs: MedicineLog[] = []) => ({
        getMedicineById: () => medicine,
        getReminderTimesForMedicine: () => [mockReminderTime],
        medicineLogs,
      });

      it('geçerli dozun ekranını açar', () => {
        expect(canLinkOpenAlarm(url, store(mockMedicine), true, now)).toBe(true);
        const other = { ...log, reminderTimeId: 'rt-2' } as MedicineLog;
        expect(canLinkOpenAlarm(url, store(mockMedicine, [other]), true, now)).toBe(true);
      });

      it('silinmiş ilaç ya da kayıtlı doz için ekran açmaz', () => {
        expect(canLinkOpenAlarm(url, store(undefined), true, now)).toBe(false);
        expect(canLinkOpenAlarm(url, store(mockMedicine, [log]), true, now)).toBe(false);
      });

      it('kayıtlar henüz yüklenmediyse ya da kimlik yoksa karar vermez, açar', () => {
        expect(canLinkOpenAlarm(url, store(undefined), false, now)).toBe(true);
        expect(canLinkOpenAlarm('ilachatirlatici://alarm', store(undefined), true, now)).toBe(true);
      });
    });

    describe('geri çevrilen alarmın native pencere ve sesi', () => {
      const loggedDose = {
        id: 'log-1',
        medicineId: 'med-1',
        reminderTimeId: 'rt-1',
        scheduledTime: '2024-06-25T08:00:00Z',
        status: 'taken',
      } as unknown as MedicineLog;
      const handled = { isAlarmHandled: jest.fn().mockResolvedValue(true) };
      const now = new Date('2024-06-25T08:00:30Z');

      it('ilaç silinmişse ikisi de kapatılır', async () => {
        const deps = makeDeps();
        (deps.storeState.getMedicineById as jest.Mock).mockReturnValue(undefined);
        await handleIncomingAlarmNavigation(baseData, deps);
        expect(deps.endRejectedAlarm).toHaveBeenCalledWith(baseData, { stopRinging: true });
      });

      it('doz kayıtlıysa ikisi de kapatılır', async () => {
        const deps = makeDeps({ now: () => now });
        deps.storeState.medicineLogs = [loggedDose];
        expect(await handleIncomingAlarmNavigation(baseData, deps)).toBe('dismissed');
        expect(deps.endRejectedAlarm).toHaveBeenCalledWith(baseData, { stopRinging: true });
      });

      it('iptal edilmiş ertelemede ikisi de kapatılır', async () => {
        const deps = makeDeps();
        deps.storeState.snoozes = [{ id: 'sn-1', isActive: false } as unknown as Snooze];
        const data = { ...baseData, isSnooze: 'true', snoozeId: 'sn-1' };
        await handleIncomingAlarmNavigation(data, deps);
        expect(deps.endRejectedAlarm).toHaveBeenCalledWith(data, { stopRinging: true });
      });

      it('"işlendi" + kayıtlı dozda ikisi de kapatılır', async () => {
        const deps = makeDeps(handled);
        deps.storeState.medicineLogs = [loggedDose];
        expect(await handleIncomingAlarmNavigation(baseData, deps)).toBe('handled');
        expect(deps.endRejectedAlarm).toHaveBeenCalledWith(baseData, { stopRinging: true });
      });

      it('yalnız "işlendi" işareti varsa pencere bırakılır, ses susturulmaz', async () => {
        const deps = makeDeps(handled);
        await handleIncomingAlarmNavigation(baseData, deps);
        expect(deps.endRejectedAlarm).toHaveBeenCalledWith(baseData, { stopRinging: false });
      });

      it('saati uymayan "erken" alarmda pencere bırakılır, ses susturulmaz', async () => {
        const deps = makeDeps({ now: () => new Date(2024, 5, 26, 0, 0, 5) });
        (deps.storeState.getReminderTimesForMedicine as jest.Mock).mockReturnValue([
          { ...mockReminderTime, time: '23:59' },
        ]);
        const data = { ...baseData, scheduledTime: '' };
        expect(await handleIncomingAlarmNavigation(data, deps)).toBe('dismissed');
        expect(deps.endRejectedAlarm).toHaveBeenCalledWith(data, { stopRinging: false });
      });

      it('alarm ekranı bu doz için açıksa ya da alarm geçerliyse dokunulmaz', async () => {
        const open = makeDeps({ ...handled, isAlarmScreenOpenFor: () => true });
        expect(await handleIncomingAlarmNavigation(baseData, open)).toBe('handled');
        expect(open.endRejectedAlarm).not.toHaveBeenCalled();

        const valid = makeDeps();
        expect(await handleIncomingAlarmNavigation(baseData, valid)).toBe('navigated');
        expect(valid.endRejectedAlarm).not.toHaveBeenCalled();
      });
    });

    it('returns "navigated" in test mode without store checks', async () => {
      const deps = makeDeps();
      const testModeData: AlarmNavigationData = {
        ...baseData,
        medicineId: 'test-medicine',
      };

      const result = await handleIncomingAlarmNavigation(testModeData, deps);

      expect(result).toBe('navigated');
      expect(deps.storeState.getMedicineById).not.toHaveBeenCalled();
      expect(deps.navigateToAlarmScreen).toHaveBeenCalled();
    });
  });
});
