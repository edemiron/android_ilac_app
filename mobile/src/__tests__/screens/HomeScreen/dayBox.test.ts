/**
 * "Kutu" ekranının kararları: bir günün dozu hangi gözde, hangi durumda ve sırada ne var.
 * Eşikler uygulamanın var olan kurallarıdır: ±2 dk "şimdi", 45 dk erken alım onayı, 60 dk "kaçtı".
 */
import {
  buildDayDoses,
  buildDaySlots,
  canSnoozeDose,
  getTimeSlotKey,
  isActionableDose,
  isEarlyTake,
  isOpenDose,
  resolveHero,
  summarizeDay,
  type DayDose,
  type DoseState,
} from '../../../screens/HomeScreen/dayBox';
import type { TimeSlotKey, TodayReminder } from '../../../screens/HomeScreen/types';
import type { Medicine, MedicineLog, Snooze } from '../../../types';

const DAY = new Date(2026, 8, 9);
const at = (hours: number, minutes = 0, day = 9) => new Date(2026, 8, day, hours, minutes);

const medicine = (id: string): Medicine => ({
  id,
  name: `İlaç ${id}`,
  dosage: '1 tablet',
  frequency: 1,
  color: '#14B8A6',
  startDate: '2026-01-01',
  isActive: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const reminder = (
  time: string,
  status?: MedicineLog['status'],
  medicineId = 'm1'
): TodayReminder => ({
  medicine: medicine(medicineId),
  reminderTime: { id: `r-${medicineId}-${time}`, medicineId, time, isEnabled: true },
  log: status
    ? {
        id: `log-${medicineId}-${time}`,
        medicineId,
        reminderTimeId: `r-${medicineId}-${time}`,
        scheduledTime: `2026-09-09T${time}:00`,
        status,
      }
    : undefined,
});

const snooze = (patch: Partial<Snooze> = {}): Snooze => ({
  id: 's1',
  medicineId: 'm1',
  reminderTimeId: 'r-m1-08:00',
  originalScheduledTime: '2026-09-09T08:00:00',
  triggerTime: at(8, 15).toISOString(),
  notificationId: 'n1',
  snoozeCount: 1,
  isActive: true,
  createdAt: at(8, 0).toISOString(),
  ...patch,
});

/** Tek dozun bir andaki durumu. */
const stateAt = (
  now: Date,
  status?: MedicineLog['status'],
  snoozes: Snooze[] = [],
  time = '08:00'
): DoseState => buildDayDoses([reminder(time, status)], snoozes, DAY, now)[0].state;

/** Göz ve hero testleri için doğrudan durumu verilen doz. */
const doseWith = (state: DoseState, time: string, medicineId = 'm1'): DayDose => {
  const [dose] = buildDayDoses([reminder(time, undefined, medicineId)], [], DAY, at(0, 0));
  return { ...dose, state };
};

describe('getTimeSlotKey', () => {
  it.each<[number, TimeSlotKey]>([
    // Gece yarısından sonraki doz yeni günün ilk gözündedir.
    [0, 'morning'],
    [4, 'morning'],
    [5, 'morning'],
    [11, 'morning'],
    [12, 'noon'],
    [16, 'noon'],
    [17, 'evening'],
    [20, 'evening'],
    [21, 'night'],
    [23, 'night'],
  ])('saat %i %s gözüne düşer', (hour, slot) => {
    expect(getTimeSlotKey(hour)).toBe(slot);
  });
});

describe('buildDayDoses: doz durumu', () => {
  it('planlanan saatin ±2 dakikası "şimdi", öncesi bekliyor', () => {
    expect(stateAt(at(7, 57))).toBe('upcoming');
    expect(stateAt(at(7, 58))).toBe('now');
    expect(stateAt(at(8, 0))).toBe('now');
    expect(stateAt(at(8, 2))).toBe('now');
  });

  it('2 dakikadan sonra gecikti, 60. dakikada kaçtı sayılır', () => {
    expect(stateAt(at(8, 3))).toBe('late');
    expect(stateAt(at(8, 59))).toBe('late');
    expect(stateAt(at(9, 0))).toBe('missed');
  });

  it('alındı ve atlandı kaydı saatten bağımsız olarak kazanır', () => {
    expect(stateAt(at(7, 0), 'taken')).toBe('taken');
    expect(stateAt(at(12, 0), 'taken')).toBe('taken');
    expect(stateAt(at(8, 0), 'skipped')).toBe('skipped');
  });

  it('kaçtı kaydı olan doz, 60 dakika dolmadan da kaçtı görünür', () => {
    expect(stateAt(at(8, 10), 'missed')).toBe('missed');
  });

  it('önceki günün kaydı olmayan dozu "kaçtı" değil "işaretlenmedi" olur', () => {
    const nextDay = at(10, 0, 10);
    expect(stateAt(nextDay)).toBe('unmarked');
    expect(stateAt(nextDay, 'missed')).toBe('missed');
    expect(stateAt(nextDay, 'taken')).toBe('taken');
    // Gece yarısını geçen doz 60 dakika dolana kadar hâlâ beklenir.
    expect(stateAt(at(0, 20, 10), undefined, [], '23:30')).toBe('late');
  });

  it('kaçan dozun saati planlanan saat olarak kalır', () => {
    const [dose] = buildDayDoses([reminder('08:00')], [], DAY, at(11, 0));
    expect(dose.state).toBe('missed');
    expect(dose.dueAt).toEqual(at(8, 0));
  });

  it('ertelenmiş dozun beklenen anı yeni çalma zamanıdır', () => {
    const [dose] = buildDayDoses([reminder('08:00')], [snooze()], DAY, at(8, 5));
    expect(dose.state).toBe('snoozed');
    expect(dose.dueAt).toEqual(at(8, 15));
    expect(dose.plannedAt).toEqual(at(8, 0));
  });

  it('erteleme zamanı geçince gecikme planlanan saatten değil erteleme zamanından sayılır', () => {
    const snoozes = [snooze()];
    expect(stateAt(at(8, 16), undefined, snoozes)).toBe('now');
    // Planlanandan 70 dk, ertelemeden 55 dk sonra: hâlâ gecikti, kaçtı değil.
    expect(stateAt(at(9, 10), undefined, snoozes)).toBe('late');
    expect(stateAt(at(9, 15), undefined, snoozes)).toBe('missed');
  });

  it('kaçtı kaydı olan doz ertelenirse kayıt değil erteleme zamanı geçerlidir', () => {
    const snoozes = [snooze({ triggerTime: at(9, 45).toISOString() })];
    const [dose] = buildDayDoses([reminder('08:00', 'missed')], snoozes, DAY, at(9, 30));
    expect(dose.state).toBe('snoozed');
    expect(dose.dueAt).toEqual(at(9, 45));
    // Erteleme çalarken ekran "Kaçtı" demez; onun da üstünden 60 dakika geçince der.
    expect(stateAt(at(9, 45), 'missed', snoozes)).toBe('now');
    expect(stateAt(at(9, 50), 'missed', snoozes)).toBe('late');
    expect(stateAt(at(10, 45), 'missed', snoozes)).toBe('missed');
  });

  it('aynı doz iki kez ertelenmişse en geç çalacak olan geçerlidir', () => {
    const first = snooze({ id: 's1', triggerTime: at(8, 5).toISOString() });
    const second = snooze({ id: 's2', triggerTime: at(8, 25).toISOString() });
    for (const snoozes of [
      [first, second],
      [second, first],
    ]) {
      const [dose] = buildDayDoses([reminder('08:00')], snoozes, DAY, at(8, 10));
      expect(dose.state).toBe('snoozed');
      expect(dose.dueAt).toEqual(at(8, 25));
    }
  });

  it('alınmış doz ertelemesi olsa da alındı kalır', () => {
    expect(stateAt(at(8, 5), 'taken', [snooze()])).toBe('taken');
  });

  it('UTC (Z) yazılmış erteleme kaydı da yerel günün dozuna uygulanır', () => {
    const utc = snooze({ originalScheduledTime: at(8, 0).toISOString() });
    expect(stateAt(at(8, 5), undefined, [utc])).toBe('snoozed');
  });

  it.each<[string, Partial<Snooze>]>([
    ['pasif', { isActive: false }],
    ['başka güne ait', { originalScheduledTime: '2026-09-08T08:00:00' }],
    ['başka hatırlatmaya ait', { reminderTimeId: 'r-baska' }],
    ['bozuk çalma zamanlı', { triggerTime: 'bozuk-tarih' }],
    ['bozuk planlanan zamanlı', { originalScheduledTime: 'bozuk-tarih' }],
    ['planlanandan önceki çalma zamanlı', { triggerTime: at(7, 30).toISOString() }],
  ])('%s erteleme yok sayılır', (_name, patch) => {
    const [dose] = buildDayDoses([reminder('08:00')], [snooze(patch)], DAY, at(8, 5));
    expect(dose.state).toBe('late');
    expect(dose.dueAt).toEqual(at(8, 0));
  });

  it('dozun kimliği hatırlatmayı ve günü taşır; dünden kalan doz bugünküyle karışmaz', () => {
    const today = buildDayDoses([reminder('23:30')], [], DAY, at(8, 0))[0];
    const yesterday = buildDayDoses([reminder('23:30')], [], new Date(2026, 8, 8), at(8, 0))[0];
    expect(today.id).toBe('r-m1-23:30__2026-09-09T23:30:00');
    expect(today.scheduledTime).toBe('2026-09-09T23:30:00');
    expect(yesterday.id).not.toBe(today.id);
  });
});

describe('buildDaySlots', () => {
  it('boş gözler de listededir ve durumu null olur', () => {
    const slots = buildDaySlots([doseWith('upcoming', '13:00')]);
    expect(slots.map(slot => slot.key)).toEqual(['morning', 'noon', 'evening', 'night']);
    expect(slots.map(slot => slot.state)).toEqual([null, 'upcoming', null, null]);
  });

  it('gözün durumunda en çok dikkat isteyen doz önce yazılır', () => {
    const order: DoseState[] = ['missed', 'late', 'now', 'snoozed', 'unmarked', 'upcoming'];
    order.forEach((state, index) => {
      const rest = order.slice(index + 1).map(other => doseWith(other, '13:00', other));
      const [noon] = buildDaySlots([
        ...rest,
        doseWith('taken', '13:30', 'a'),
        doseWith(state, '14:00', 'b'),
      ]).filter(slot => slot.key === 'noon');
      expect(noon.state).toBe(state);
    });
  });

  it('bekleyen doz yoksa göz alındı, ya da biri atlandıysa atlandı olur', () => {
    const allTaken = buildDaySlots([
      doseWith('taken', '08:00', 'a'),
      doseWith('taken', '08:00', 'b'),
    ]);
    const oneSkipped = buildDaySlots([
      doseWith('taken', '08:00', 'a'),
      doseWith('skipped', '08:00', 'b'),
    ]);
    expect(allTaken[0].state).toBe('taken');
    expect(oneSkipped[0].state).toBe('skipped');
    expect(oneSkipped[0].takenCount).toBe(1);
    expect(oneSkipped[0].doses).toHaveLength(2);
  });
});

describe('summarizeDay', () => {
  it('kaçan doz varken gün tamam görünmez, kaçan sayısı ayrıca verilir', () => {
    const taken = ['a', 'b', 'c', 'd'].map(id => doseWith('taken', '08:00', id));
    const missed = ['e', 'f'].map(id => doseWith('missed', '20:00', id));
    expect(summarizeDay([...taken, ...missed])).toEqual({
      total: 6,
      taken: 4,
      skipped: 0,
      missed: 2,
      unmarked: 0,
      state: 'missed',
    });
    expect(summarizeDay(taken).state).toBe('taken');
  });

  it('kaydı olmayan doz kaçan sayılmaz, ayrıca verilir', () => {
    const doses = [doseWith('taken', '08:00', 'a'), doseWith('unmarked', '20:00', 'b')];
    expect(summarizeDay(doses)).toEqual({
      total: 2,
      taken: 1,
      skipped: 0,
      missed: 0,
      unmarked: 1,
      state: 'unmarked',
    });
  });

  it('dozsuz günün durumu yoktur', () => {
    expect(summarizeDay([])).toEqual({
      total: 0,
      taken: 0,
      skipped: 0,
      missed: 0,
      unmarked: 0,
      state: null,
    });
  });
});

describe('canSnoozeDose', () => {
  it('yalnız alarmı çalmış doz ertelenir; bekleyen, ertelenmiş ve kaçan doz ertelenmez', () => {
    const canSnooze = (now: Date, snoozes: Snooze[] = []) =>
      canSnoozeDose(buildDayDoses([reminder('08:00')], snoozes, DAY, now)[0], now);
    expect(canSnooze(at(7, 30))).toBe(false);
    // "Şimdi" sayılır ama ana alarm daha çalmadı: ertelense iki kez çalardı.
    expect(canSnooze(at(7, 59))).toBe(false);
    expect(canSnooze(at(8, 0))).toBe(true);
    expect(canSnooze(at(8, 30))).toBe(true);
    expect(canSnooze(at(8, 5), [snooze()])).toBe(false);
    expect(canSnooze(at(8, 16), [snooze()])).toBe(true);
    expect(canSnooze(at(9, 30))).toBe(false);
  });
});

describe('isEarlyTake / doz sınıflandırması', () => {
  const upcoming = (minutesAhead: number) => {
    const [dose] = buildDayDoses([reminder('08:00')], [], DAY, at(8, 0));
    return { ...dose, state: 'upcoming' as const, dueAt: at(8, minutesAhead) };
  };

  it('vakti 45 dakikadan uzak bekleyen doz onay ister, 45 dakika ve yakını istemez', () => {
    expect(isEarlyTake(upcoming(46), at(8, 0))).toBe(true);
    expect(isEarlyTake(upcoming(45), at(8, 0))).toBe(false);
    expect(isEarlyTake(upcoming(10), at(8, 0))).toBe(false);
  });

  it('bekleyen olmayan doz için erken alım sorulmaz', () => {
    expect(isEarlyTake({ ...upcoming(120), state: 'late' }, at(8, 0))).toBe(false);
    expect(isEarlyTake({ ...upcoming(120), state: 'taken' }, at(8, 0))).toBe(false);
  });

  it('Aldım ve Atla yalnız yanıt bekleyen ve kaçan dozda gösterilir; sırada kaçan sayılmaz', () => {
    const states: DoseState[] = [
      'taken',
      'skipped',
      'missed',
      'unmarked',
      'late',
      'now',
      'snoozed',
      'upcoming',
    ];
    const actionable = states.filter(state => isActionableDose(doseWith(state, '08:00')));
    const open = states.filter(state => isOpenDose(doseWith(state, '08:00')));
    expect(actionable).toEqual(['missed', 'unmarked', 'late', 'now', 'snoozed', 'upcoming']);
    expect(open).toEqual(['late', 'now', 'snoozed', 'upcoming']);
  });
});

describe('resolveHero', () => {
  const doses = (items: DayDose[]) => items.map(dose => dose.reminder.reminderTime.id);

  it('sıradaki dozda yalnız AYNI dakikadakiler birlikte gelir, farklı saatler birleşmez', () => {
    const first = doseWith('upcoming', '08:00', 'a');
    const sameMinute = doseWith('upcoming', '08:00', 'b');
    const later = doseWith('upcoming', '08:30', 'c');

    const hero = resolveHero({
      upNext: [later, first, sameMinute],
      openSlot: undefined,
      readOnly: false,
    });

    expect(hero.kind).toBe('doses');
    if (hero.kind !== 'doses') return;
    expect(doses(hero.doses)).toEqual(['r-a-08:00', 'r-b-08:00']);
    expect(hero.detour).toBe(false);
  });

  it('sırada yalnız kaçan ya da kapanmış doz varsa özet gösterilir', () => {
    const upNext = [doseWith('missed', '08:00', 'a'), doseWith('taken', '09:00', 'b')];
    expect(resolveHero({ upNext, openSlot: undefined, readOnly: false })).toEqual({
      kind: 'summary',
    });
    expect(resolveHero({ upNext: [], openSlot: undefined, readOnly: false })).toEqual({
      kind: 'summary',
    });
  });

  it('dokunulan göz sıradaki dozun önüne geçer', () => {
    const upNext = [doseWith('upcoming', '08:00', 'a')];
    const [, noon] = buildDaySlots([
      ...upNext,
      doseWith('late', '13:00', 'b'),
      doseWith('upcoming', '13:30', 'c'),
    ]);

    const hero = resolveHero({ upNext, openSlot: noon, readOnly: false });

    expect(hero.kind).toBe('doses');
    if (hero.kind !== 'doses') return;
    expect(doses(hero.doses)).toEqual(['r-b-13:00']);
    expect(hero.detour).toBe(true);
  });

  it('dokunulan göz zaten sıradaki dozunsa geri dönülecek bir yer yoktur', () => {
    const upNext = [doseWith('upcoming', '08:00', 'a')];
    const hero = resolveHero({ upNext, openSlot: buildDaySlots(upNext)[0], readOnly: false });
    expect(hero).toEqual({ kind: 'doses', doses: upNext, detour: false });
  });

  it('dokunulan gözde kaçan doz da işaretlenebilir', () => {
    const [morning] = buildDaySlots([doseWith('missed', '08:00', 'a')]);
    const hero = resolveHero({ upNext: [], openSlot: morning, readOnly: false });
    expect(hero.kind).toBe('doses');
  });

  it('dokunulan gözde işaretlenecek doz yoksa o gözün kendisi gösterilir', () => {
    const [morning] = buildDaySlots([
      doseWith('taken', '08:00', 'a'),
      doseWith('skipped', '09:00', 'b'),
    ]);
    expect(resolveHero({ upNext: [], openSlot: morning, readOnly: false })).toEqual({
      kind: 'slot',
      slot: morning,
    });
  });

  it('gelecek gün yalnız okunur: bekleyen doz olsa da işaretlenemez', () => {
    const [morning] = buildDaySlots([
      doseWith('upcoming', '08:00', 'a'),
      doseWith('late', '09:00', 'b'),
    ]);
    expect(resolveHero({ upNext: [], openSlot: morning, readOnly: true })).toEqual({
      kind: 'slot',
      slot: morning,
    });
  });
});
