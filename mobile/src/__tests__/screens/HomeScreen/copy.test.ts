/**
 * Bugün ekranının metinleri (Türkçe ve İngilizce): sayıya, güne ve eksik bilgiye göre doğru cümle.
 */
import { getHomeCopy } from '../../../screens/HomeScreen/copy';
import { buildDayDoses, type DayDose, type DaySlot } from '../../../screens/HomeScreen/dayBox';
import type { Medicine, MedicineLog, Snooze } from '../../../types';

const DAY = new Date(2026, 8, 9);
const NOW = new Date(2026, 8, 9, 8, 0);
const at = (hours: number, minutes = 0, day = 9) => new Date(2026, 8, day, hours, minutes);

const tr = getHomeCopy('tr');
const en = getHomeCopy('en');

interface DoseOptions {
  id?: string;
  name?: string;
  dosage?: string;
  instructions?: Medicine['instructions'];
  status?: MedicineLog['status'];
  now?: Date;
  day?: number;
  /** Ertelendiyse yeni çalma anı. */
  snoozedTo?: Date;
}

/** `time` saatinde, verilen gün ve andaki tek doz. */
function dose(time: string, options: DoseOptions = {}): DayDose {
  const { name = 'Parol', dosage = '500 mg', instructions, status, now = NOW, day = 9 } = options;
  const medicine: Medicine = {
    id: options.id ?? name,
    name,
    dosage,
    instructions,
    frequency: 1,
    color: '#14B8A6',
    startDate: '2026-01-01',
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
  const reminderTime = { id: `r-${name}-${time}`, medicineId: name, time, isEnabled: true };
  const log = status
    ? ({
        id: `log-${name}-${time}`,
        medicineId: name,
        reminderTimeId: reminderTime.id,
        scheduledTime: `2026-09-${String(day).padStart(2, '0')}T${time}:00`,
        status,
      } as MedicineLog)
    : undefined;
  const snoozes: Snooze[] = options.snoozedTo
    ? [
        {
          id: 's1',
          medicineId: medicine.id,
          reminderTimeId: reminderTime.id,
          originalScheduledTime: `2026-09-${String(day).padStart(2, '0')}T${time}:00`,
          triggerTime: options.snoozedTo.toISOString(),
          notificationId: 'n1',
          snoozeCount: 1,
          isActive: true,
          createdAt: now.toISOString(),
        },
      ]
    : [];
  const date = new Date(2026, 8, day);
  return buildDayDoses([{ medicine, reminderTime, log }], snoozes, date, now)[0];
}

describe('boş ve özet durumları', () => {
  it('Türkçe başlıklar ve sayımlar', () => {
    expect(tr.noMedicinesTitle).toBe('Kutunuz boş');
    expect(tr.noDosesTitle).toBe('Bugün planlı doz yok');
    expect(tr.allTakenTitle).toBe('Bugünün kutusu tamam');
    expect(tr.finishedTitle).toBe('Bekleyen doz kalmadı');
  });

  it('İngilizce başlıklar', () => {
    expect(en.noMedicinesTitle).toBe('Your pillbox is empty');
    expect(en.noDosesTitle).toBe('No doses scheduled today');
    expect(en.allTakenTitle).toBe('Today’s box is complete');
    expect(en.finishedTitle).toBe('No pending doses left');
  });

  it('özet sayımı yalnız sıfırdan büyük durumları yazar', () => {
    const doses = [
      ...['07:00', '08:00', '09:00', '10:00'].map(time => dose(time, { status: 'taken' })),
      dose('12:00', { status: 'skipped' }),
    ];
    expect(tr.counts(doses)).toBe('4 doz alındı, 1 doz atlandı.');
    expect(en.counts(doses)).toBe('4 taken, 1 skipped.');
    expect(tr.counts([dose('07:00', { status: 'missed' })])).toBe('1 doz kaçtı.');
    expect(tr.counts([])).toBe('');
  });

  it('yarının sıradaki dozu adlarla yazılır, yoksa planlı doz olmadığı söylenir', () => {
    const doses = [
      dose('08:00', { name: 'Parol', day: 10 }),
      dose('08:00', { name: 'Aspirin', day: 10 }),
      dose('08:00', { name: 'Vitamin', day: 10 }),
    ];
    expect(tr.tomorrow(doses)).toBe('Sıradaki doz yarın 08:00, Parol, Aspirin ve Vitamin.');
    expect(en.tomorrow(doses)).toBe('Next dose tomorrow at 08:00: Parol, Aspirin and Vitamin.');
    expect(tr.tomorrow([])).toBe('Yarın için planlı doz yok.');
    expect(en.tomorrow([])).toBe('No doses planned for tomorrow.');
  });

  it('başka günün başlığı alınan sayıya göre değişir', () => {
    const doses = [dose('08:00', { status: 'taken' }), dose('20:00')];
    expect(tr.otherDayTitle(doses)).toBe('2 dozdan 1 tanesi alındı');
    expect(en.otherDayTitle(doses)).toBe('1 of 2 doses taken');
    expect(tr.otherDayTitle([])).toBe('Planlı doz yok');
  });
});

describe('Aldım düğmesinin etiketi', () => {
  const many = (count: number) =>
    Array.from({ length: count }, (_, index) => dose('08:00', { name: `İlaç${index}` }));

  it('doz sayısına göre değişir', () => {
    expect([1, 2, 3, 4].map(count => tr.take(many(count), NOW))).toEqual([
      'Aldım',
      'İkisini de aldım',
      'Üçünü de aldım',
      '4 ilacı da aldım',
    ]);
    expect([1, 2, 3, 4].map(count => en.take(many(count), NOW))).toEqual([
      'I took it',
      'I took both',
      'I took all 3',
      'I took all 4',
    ]);
  });

  it('vakti 45 dakikadan uzak dozda "erken aldım" yazar', () => {
    const early = [dose('09:00')];
    expect(tr.take(early, NOW)).toBe('Erken aldım');
    expect(en.take(early, NOW)).toBe('I took it early');
  });

  it('kaçan dozda aynı gün "geç de olsa", geçmiş günde "alındı olarak işaretle" yazar', () => {
    const sameDay = [dose('08:00', { now: at(11, 0) })];
    const pastDay = [dose('08:00', { now: at(11, 0, 10), day: 9 })];
    expect(tr.take(sameDay, at(11, 0))).toBe('Geç de olsa aldım');
    expect(en.take(sameDay, at(11, 0))).toBe('I took it late');
    expect(tr.take(pastDay, at(11, 0, 10))).toBe('Alındı olarak işaretle');
  });
});

describe('doz ayrıntısı', () => {
  it('doz ve talimat küçük harfle birleşir', () => {
    const item = dose('08:00', { dosage: '100 mg', instructions: 'after_meal' });
    expect(tr.doseDetail(item)).toBe('100 mg, yemekten sonra');
    expect(en.doseDetail(item)).toBe('100 mg, after meal');
  });

  it('talimat girilmemişse uydurulmaz, hiç yazılmaz', () => {
    expect(tr.doseDetail(dose('08:00', { dosage: '100 mg' }))).toBe('100 mg');
    expect(tr.doseDetail(dose('08:00', { dosage: '' }))).toBe('');
  });

  it('saati belli dozda "herhangi bir zaman" yazılmaz', () => {
    const item = dose('08:00', { dosage: '100 mg', instructions: 'any_time' });
    expect(tr.doseDetail(item)).toBe('100 mg');
    expect(en.doseDetail(item)).toBe('100 mg');
    expect(tr.doseDetail(dose('08:00', { dosage: '', instructions: 'any_time' }))).toBe('');
  });

  it('doz yoksa yalnız talimat yazılır', () => {
    expect(tr.doseDetail(dose('08:00', { dosage: '', instructions: 'empty_stomach' }))).toBe(
      'aç karnına'
    );
  });
});

describe('göreli zaman', () => {
  it('yaklaşan doz "sonra", geciken doz "geçti" der; "şimdi" kendi adını yazar', () => {
    expect(tr.relative(dose('08:05'), NOW)).toBe('5 dakika sonra');
    expect(en.relative(dose('08:05'), NOW)).toBe('in 5 min');
    expect(tr.relative(dose('08:00'), NOW)).toBe('Şimdi');
    expect(tr.relative(dose('08:00', { now: at(8, 10) }), at(8, 10))).toBe('10 dakika geçti');
    expect(en.relative(dose('08:00', { now: at(8, 10) }), at(8, 10))).toBe('10 min late');
  });

  it('süre her zaman tam yazılır; gecikme aşağı yuvarlanıp küçük gösterilmez', () => {
    expect(tr.relative(dose('10:30'), NOW)).toBe('2 saat 30 dakika sonra');
    expect(tr.relative(dose('12:00'), NOW)).toBe('4 saat sonra');
    expect(en.relative(dose('12:20'), NOW)).toBe('in 4 h 20 min');
    expect(tr.relative(dose('08:00', { now: at(11, 59) }), at(11, 59))).toBe(
      '3 saat 59 dakika geçti'
    );
  });

  it('geçmiş günün dozu "26 saat geçti" yerine Kaçtı, kaydı yoksa İşaretlenmedi yazar', () => {
    const tomorrow = at(10, 0, 10);
    const missed = dose('08:00', { now: tomorrow, status: 'missed' });
    expect(tr.relative(missed, tomorrow)).toBe('Kaçtı');
    expect(en.relative(missed, tomorrow)).toBe('Missed');
    const unmarked = dose('08:00', { now: tomorrow });
    expect(tr.relative(unmarked, tomorrow)).toBe('İşaretlenmedi');
    expect(en.relative(unmarked, tomorrow)).toBe('Not marked');
    // Aynı gün kaçan doz geçen süreyi yazar.
    const sameDay = dose('08:00', { now: at(11, 0) });
    expect(tr.relative(sameDay, at(11, 0))).toBe('3 saat geçti');
  });
});

describe('dünden kalan doz', () => {
  const yesterdayDose = dose('23:30', { day: 8, now: at(8, 0) });

  it('listede "Dün" ile, aynı günün dozu saat ve göz adıyla anılır', () => {
    expect(tr.doseTime(yesterdayDose, at(0, 0))).toBe('Dün 23:30');
    expect(en.doseTime(yesterdayDose, at(0, 0))).toBe('Yesterday 23:30');
    expect(tr.doseTime(dose('14:00'), at(0, 0))).toBe('14:00, öğle');
    expect(en.doseTime(dose('14:00'), at(0, 0))).toBe('14:00, noon');
  });

  it('kartta "Dünün 23:30 dozu" yazar', () => {
    expect(tr.doseOrigin(yesterdayDose, at(0, 0))).toBe('Dünün 23:30 dozu');
    expect(en.doseOrigin(yesterdayDose, at(0, 0))).toBe('Yesterday’s 23:30 dose');
  });
});

describe('ertelenmiş doz', () => {
  it('büyük saat yeni saatken planlanan saat ayrıca yazılır; normal dozda yazılmaz', () => {
    const snoozed = dose('08:00', { snoozedTo: at(8, 30), now: at(8, 10) });
    expect(tr.doseOrigin(snoozed, at(0, 0))).toBe('08:00 dozu, ertelendi');
    expect(en.doseOrigin(snoozed, at(0, 0))).toBe('08:00 dose, snoozed');
    expect(tr.doseOrigin(dose('08:00'), at(0, 0))).toBe('');
  });
});

describe('aynı adlı iki ilaç', () => {
  const twins = [
    dose('08:00', { id: 'a', name: 'Coumadin', dosage: '3 mg' }),
    dose('08:00', { id: 'b', name: 'Coumadin', dosage: '5 mg' }),
  ];

  it('toplu cümlelerde kayıtlı dozuyla ayrılır', () => {
    expect(tr.names(twins)).toBe('Coumadin 3 mg ve Coumadin 5 mg');
    expect(tr.announceTaken(twins)).toBe(
      'Coumadin 3 mg ve Coumadin 5 mg alındı olarak işaretlendi'
    );
  });

  it('ad tekrar etmiyorsa doz yazılmaz', () => {
    expect(tr.names([twins[0], dose('08:00')])).toBe('Coumadin ve Parol');
  });

  it('atlama penceresi ilacı ve dozun saatini söyler', () => {
    expect(tr.skipSubject(twins, at(0, 0))).toBe('Coumadin 3 mg ve Coumadin 5 mg\n08:00, sabah');
    const yesterday = dose('23:30', { day: 8, now: at(0, 10) });
    expect(tr.skipSubject([yesterday], at(0, 0))).toBe('Parol\nDün 23:30');
  });
});

describe('erken alım uyarısı', () => {
  const names = (...list: string[]) => list.map(name => dose('09:00', { name }));

  it('tek ilaçta tekil, çok ilaçta çoğul cümle kurar', () => {
    const one = tr.earlyMessage(names('Parol'), NOW);
    expect(one).toContain('Parol ilacınızın planlanan saati 09:00 (1 saat sonra).');
    expect(one).toContain('İlacı gerçekten şimdi mi aldınız?');

    const three = tr.earlyMessage(names('Parol', 'Aspirin', 'Vitamin'), NOW);
    expect(three).toContain('Parol, Aspirin ve Vitamin ilaçlarınızın planlanan saati 09:00');
    expect(three).toContain('İlaçları gerçekten şimdi mi aldınız?');
  });

  it('İngilizce metin de ad listesini ve çoğulu doğru kurar', () => {
    const two = en.earlyMessage(names('Parol', 'Aspirin'), NOW);
    expect(two).toContain('The scheduled time for Parol and Aspirin is 09:00 (in 1 h).');
    expect(two).toContain('Did you really take them now?');
    expect(en.earlyMessage(names('Parol'), NOW)).toContain('Did you really take it now?');
  });
});

describe('sesli okuma', () => {
  it('saat, ilaç adı, doz ve talimatı sırayla okur', () => {
    const item = dose('08:00', { name: 'Parol', dosage: '500 mg', instructions: 'after_meal' });
    expect(tr.spoken([item], DAY, NOW)).toBe('Saat 08:00, şimdi. Parol, 500 mg, yemekten sonra.');
    expect(en.spoken([item], DAY, NOW)).toBe('At 08:00, now. Parol, 500 mg, after meal.');
  });

  it('birden çok ilacı ayrı cümlelerde okur, ayrıntısı olmayanı yalın bırakır', () => {
    const doses = [
      dose('08:00', { name: 'Parol', dosage: '500 mg' }),
      dose('08:00', { name: 'Aspirin', dosage: '' }),
    ];
    expect(tr.spoken(doses, DAY, NOW)).toBe('Saat 08:00, şimdi. Parol, 500 mg. Aspirin.');
  });

  it('dünden kalan dozun dünkü doz olduğunu ve ne kadar geciktiğini söyler', () => {
    const now = at(0, 10);
    expect(tr.spoken([dose('23:30', { day: 8, now })], DAY, now)).toBe(
      'Saat 23:30, 40 dakika geçti. Parol, 500 mg, Dünün 23:30 dozu.'
    );
  });

  it('ertelenmiş dozda ekrandaki yeni saati ve planlanan saati söyler', () => {
    const now = at(8, 10);
    expect(tr.spoken([dose('08:00', { snoozedTo: at(8, 30), now })], DAY, now)).toBe(
      'Saat 08:30, 20 dakika sonra. Parol, 500 mg, 08:00 dozu, ertelendi.'
    );
  });
});

describe('göz etiketleri', () => {
  it('boş göz "planlı doz yok", dolu göz alınan sayıyı söyler', () => {
    const empty: DaySlot = { key: 'night', doses: [], takenCount: 0, state: null };
    expect(tr.slotLabel(empty)).toBe('Gece, planlı doz yok');
    expect(en.slotLabel(empty)).toBe('Night, no doses planned');

    const doses = [
      dose('08:00', { status: 'taken' }),
      dose('08:00', { name: 'B', status: 'skipped' }),
    ];
    const slot = { key: 'morning', doses, takenCount: 1, state: 'skipped' } as const;
    expect(tr.slotLabel(slot)).toBe('Sabah, Atlandı, 2 dozdan 1 tanesi alındı');
    expect(en.slotLabel(slot)).toBe('Morning, Skipped, 1 of 2 doses taken');
  });

  it('günün sayacı alınan dozları sayar', () => {
    const doses = [dose('08:00', { status: 'taken' }), dose('20:00')];
    expect(tr.dayCount(doses)).toBe('1 / 2 alındı');
    expect(en.dayCount(doses)).toBe('1 / 2 taken');
  });
});
