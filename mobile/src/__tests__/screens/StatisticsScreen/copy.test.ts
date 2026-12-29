/** Takvim metinleri: sayıya, güne ve döneme göre doğru cümle; suçlamaz, tedavi önermez. */
import { getCalendarCopy } from '../../../screens/StatisticsScreen/copy';
import { buildReport } from '../../../screens/StatisticsScreen/report';
import type { MedicineLog } from '../../../types';
import { createMedicine, createMedicineLog } from '../../helpers/factories';

const tr = getCalendarCopy('tr');
const en = getCalendarCopy('en');
const NOW = new Date(2026, 11, 29, 14, 10);

const day = (date: Date, patch: object = {}) => ({
  key: '',
  date,
  isToday: false,
  isFuture: false,
  doses: [],
  slots: [],
  summary: { total: 0, taken: 0, skipped: 0, missed: 0, unmarked: 0, state: null },
  ...patch,
});

const reportOf = (...entries: [string, MedicineLog['status']][]) =>
  buildReport(
    [createMedicine({ id: 'm1', name: 'Beloc', dosage: '50 mg' })],
    entries.map(([scheduledTime, status]) =>
      createMedicineLog({
        id: scheduledTime,
        medicineId: 'm1',
        reminderTimeId: `r-${scheduledTime}`,
        scheduledTime,
        status,
      })
    ),
    7,
    NOW
  );

describe('dönem adı', () => {
  it.each([
    ['bu hafta', new Date(2026, 11, 28), new Date(2027, 0, 3, 23, 59), 'Bu hafta', 'This week'],
    ['aynı ay', new Date(2026, 11, 14), new Date(2026, 11, 20), '14–20 Aralık', 'Dec 14–20'],
    [
      'iki ay arası',
      new Date(2026, 10, 30),
      new Date(2026, 11, 6),
      '30 Kasım – 6 Aralık',
      'Nov 30 – Dec 6',
    ],
    ['başka yıl', new Date(2027, 0, 4), new Date(2027, 0, 10), '4–10 Ocak 2027', 'Jan 4–10 2027'],
  ])('hafta: %s', (_name, start, end, turkish, english) => {
    expect(tr.rangeName('week', start, end, NOW)).toBe(turkish);
    expect(en.rangeName('week', start, end, NOW)).toBe(english);
  });

  it('ay adı ve yılıyla yazılır', () => {
    const [start, end] = [new Date(2026, 11, 1), new Date(2026, 11, 31)];
    expect(tr.rangeName('month', start, end, NOW)).toBe('Aralık 2026');
    expect(en.rangeName('month', start, end, NOW)).toBe('December 2026');
  });
});

describe('günün okunan özeti', () => {
  it('geçen gün: alınan, atlanan, kaçan ve işaretlenmeyen ayrı söylenir', () => {
    const past = day(new Date(2026, 11, 21), {
      summary: { total: 7, taken: 3, skipped: 1, missed: 1, unmarked: 2, state: 'missed' },
    });
    expect(tr.dayLabel(past)).toBe(
      '21 Aralık Pazartesi, 7 dozdan 3 tanesi alındı, 1 doz atlandı, 1 doz kaçtı, 2 doz işaretlenmedi'
    );
    // Geçmiş kayıttan okunur: kayıt yoksa o gün doz planlı değildi denemez.
    expect(tr.dayLabel(day(new Date(2026, 11, 21)))).toBe('21 Aralık Pazartesi, doz kaydı yok');
  });

  it('gelecek günde "alındı" denmez, dozsuz gün boş bırakılmaz', () => {
    const planned = { ...day(NOW).summary, total: 2, state: 'upcoming' };
    expect(tr.dayLabel(day(new Date(2026, 11, 30), { isFuture: true, summary: planned }))).toBe(
      '30 Aralık Çarşamba, 2 doz planlı'
    );
    expect(tr.dayLabel(day(NOW, { isToday: true }))).toBe('29 Aralık Salı, bugün, planlı doz yok');
    expect(tr.dayLabel(day(NOW, { isToday: true, summary: { ...planned, taken: 1 } }))).toBe(
      '29 Aralık Salı, bugün, 2 dozdan 1 tanesi alındı, 1 doz bekliyor'
    );
  });

  it('kısa gün adları Türkçe büyük harfle başlar', () => {
    const week = [28, 29, 30, 31].map(date => tr.weekday(new Date(2026, 11, date)));
    expect(week).toEqual(['Pzt', 'Sal', 'Çar', 'Per']);
  });
});

describe('raporun cümlesi', () => {
  it.each<[string, [string, MedicineLog['status']][]]>([
    ['Kayıtlarda kaçan ya da atlanan doz yok.', [['2026-12-28T08:00:00', 'taken']]],
    [
      'Kayıtlarda kaçan doz yok, yalnız atlanan dozlar var.',
      [
        ['2026-12-28T08:00:00', 'taken'],
        ['2026-12-28T20:00:00', 'skipped'],
      ],
    ],
    ['Bu dönemde 1 doz kaçtı.', [['2026-12-28T08:00:00', 'missed']]],
    [
      'En çok akşam dozları kaçıyor.',
      [
        ['2026-12-27T19:00:00', 'missed'],
        ['2026-12-28T19:00:00', 'missed'],
      ],
    ],
    [
      'Kaçan dozlar günün vakitlerine dağılmış.',
      [
        ['2026-12-28T08:00:00', 'missed'],
        ['2026-12-28T19:00:00', 'missed'],
      ],
    ],
  ])('%s', (sentence, entries) => {
    expect(tr.sentence(reportOf(...entries))).toBe(sentence);
  });

  it('fark yön ve puanla, eşitlik kendi cümlesiyle yazılır', () => {
    expect(tr.change(5, 30)).toBe('Önceki 30 güne göre 5 puan yüksek');
    expect(tr.change(-5, 7)).toBe('Önceki 7 güne göre 5 puan düşük');
    expect(tr.change(0, 7)).toBe('Önceki 7 günle aynı');
    expect(en.change(-1, 7)).toBe('1 point lower than the previous 7 days');
    expect(en.change(5, 7)).toBe('5 points higher than the previous 7 days');
  });

  it('alarm saati önerisi önce doktora ya da eczacıya yönlendirir', () => {
    expect(tr.reviewAlarm('evening')).toBe('Akşam alarmını gözden geçirin');
    expect(tr.reviewAlarmDetail).toMatch(/önce doktorunuza ya da eczacınıza sorun/);
    expect(en.reviewAlarmDetail).toMatch(/ask your doctor or pharmacist first/);
  });

  it('sütunların sözlü karşılığı kaydı olmayan günü de söyler', () => {
    const { columns } = reportOf(
      ['2026-12-28T08:00:00', 'taken'],
      ['2026-12-29T08:00:00', 'missed']
    );
    expect(tr.columnsLabel(columns.slice(-3), 7)).toBe('Pazar kayıt yok, Pazartesi %100, Salı %0');
  });
});

describe('paylaşılan özet', () => {
  it('dönemi, sayıları, orana girmeyen dozları ve ilaçları yazar', () => {
    const report = reportOf(['2026-12-28T08:00:00', 'taken'], ['2026-12-28T20:00:00', 'missed']);
    const [recorded] = report.medicines;
    const unrecorded = {
      medicine: createMedicine({ id: 'm2', name: 'Ator', dosage: '20 mg' }),
      share: { ...recorded.share, taken: 0, planned: 0, rate: null, hasData: false },
    };
    expect(
      tr.shareMessage({ ...report, medicines: [recorded, unrecorded] }, 7, tr.unmarkedNote(4))
    ).toBe(
      [
        'İlaç kullanım özeti, son 7 gün',
        'Alınan doz: 1 / 2 (%50)',
        'Kaçan doz: 1, atlanan doz: 0',
        '4 dozun kaydı yok. Alınıp alınmadığı bilinmediği için orana katılmadı.',
        '',
        'İlaca göre alınan / kayıtlı doz',
        'Beloc 50 mg: 1/2',
        'Ator 20 mg: Bu dönemde kayıt yok',
      ].join('\n')
    );
  });

  it('kayıt yokken "kaçan doz: 0" yazmaz', () => {
    expect(tr.shareMessage(reportOf(), 7, tr.unmarkedNote(0))).toBe(
      'İlaç kullanım özeti, son 7 gün\nBu dönemde kayıt yok'
    );
  });
});
