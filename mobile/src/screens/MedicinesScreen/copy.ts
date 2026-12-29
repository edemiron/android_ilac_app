/** İlaçlarım ekranının bütün metinleri: Türkçe ve İngilizce tek yerde. */
import { enUS, tr as trLocale } from 'date-fns/locale';
import { format, type Day } from 'date-fns';
import { parseEndDateLocalDay } from '../../domain/doseLog';
import { formatStockCount } from '../../domain/doseStock';
import type { MedicineStock } from '../../domain/medicineStock';
import type { Medicine } from '../../types';
import { getInstructionText } from '../../utils/timeCalculator';
import type { FilterMode } from './types';

export function getMedicinesCopy(language: string) {
  const isTr = language === 'tr';
  const pick = (tr: string, en: string) => (isTr ? tr : en);

  const medicines = (count: number) =>
    pick(`${count} ilaç`, `${count} ${count === 1 ? 'medicine' : 'medicines'}`);

  const list = (items: string[]): string =>
    items.length < 2
      ? (items[0] ?? '')
      : `${items.slice(0, -1).join(', ')} ${pick('ve', 'and')} ${items[items.length - 1]}`;

  const weekday = (day: number): string => {
    const name = (isTr ? trLocale : enUS).localize.day(day as Day, { width: 'wide' });
    return isTr ? name.toLocaleLowerCase('tr') : name;
  };

  /** Her gün alınmayan ilacın günleri; yalnız saat yazarsa her gün alınıyor sanılır. */
  const schedule = (medicine: Medicine): string | null => {
    const { scheduleType, specificDays = [], intervalDays = 1 } = medicine;
    // Varsayılanlar `isMedicineScheduledForDate` ile aynıdır.
    const on = medicine.cycleDaysOn || 21;
    const off = medicine.cycleDaysOff ?? 7;
    if (scheduleType === 'specific_days') {
      // Hafta pazartesi başlar.
      const days = [1, 2, 3, 4, 5, 6, 0].filter(day => specificDays.includes(day));
      if (days.length === 0 || days.length === 7) return null;
      return pick(`Yalnız ${list(days.map(weekday))}`, `Only ${list(days.map(weekday))}`);
    }
    if (scheduleType === 'interval_days' && intervalDays > 1)
      return pick(`${intervalDays} günde bir`, `Every ${intervalDays} days`);
    if (scheduleType === 'cycle' && off > 0)
      return pick(`${on} gün kullanılır, ${off} gün ara verilir`, `${on} days on, ${off} days off`);
    return null;
  };

  return {
    title: pick('İlaçlarım', 'My medicines'),
    registered: (count: number) => pick(`${count} kayıtlı ilaç`, `${medicines(count)} saved`),
    search: pick('İlaç ara', 'Search medicines'),
    searchLabel: pick('İlaç adı ya da etken madde ara', 'Search by name or active ingredient'),
    clearSearch: pick('Aramayı temizle', 'Clear search'),

    filters: {
      active: pick('Devam eden', 'Ongoing'),
      inactive: pick('Duraklatılan', 'Paused'),
      lowStock: pick('Stoku azalan', 'Running low'),
    } satisfies Record<Exclude<FilterMode, 'all'>, string>,

    times: (times: string[]) =>
      times.length > 0 ? times.join(', ') : pick('Saat eklenmemiş', 'No time added'),
    /** Saat simgesi okunmaz; "1000 mg, 08:00" art arda gelmesin. */
    spokenTimes: (times: string[]) => pick(`Saat ${times.join(', ')}`, `At ${times.join(', ')}`),
    /** İlaç ekleme formundaki yazılışla aynı. */
    endDate: ({ endDate }: Medicine) => {
      const day = parseEndDateLocalDay(endDate);
      return (
        day && pick(`Bitiş: ${format(day, 'dd.MM.yyyy')}`, `Ends: ${format(day, 'yyyy-MM-dd')}`)
      );
    },
    schedule,
    /** Seçilmemiş talimat izin gibi okunmasın diye yazılmaz. */
    instruction: ({ instructions }: Medicine) =>
      instructions && instructions !== 'any_time'
        ? getInstructionText(instructions, language)
        : null,
    ingredient: (name: string) => pick(`Etken madde: ${name}`, `Active ingredient: ${name}`),
    paused: pick('Duraklatıldı', 'Paused'),
    ended: pick('Tedavi süresi bitti', 'Course ended'),
    endedGroup: pick('Tedavi süresi biten', 'Course ended'),
    critical: pick('Hayati ilaç', 'Critical medicine'),
    expired: pick('Son kullanma tarihi geçti', 'Expired'),
    expiring: pick('Son kullanma tarihi yaklaşıyor', 'Expiring soon'),
    lowStock: pick('Stok azalıyor', 'Running low'),
    outOfStock: pick('Stok bitti', 'Out of stock'),
    stockLeft: ({ count, unit }: MedicineStock) => {
      const left = formatStockCount(count, isTr ? 'tr' : 'en');
      return pick(
        `${left} ${unit || 'adet'} kaldı`,
        unit ? `${left} ${unit} left` : `${left} left`
      );
    },

    openHint: pick('İlacı düzenle', 'Edit medicine'),
    longPressHint: pick(
      'Birden çok ilaç seçmek için uzun bas',
      'Long press to select several medicines'
    ),
    options: (name: string) => pick(`${name} seçenekleri`, `${name} options`),

    emptyTitle: pick('İlk ilacınızı ekleyin', 'Add your first medicine'),
    emptyText: pick(
      'Adını ve saatini girin. Saati gelince telefonunuz çalar, aldığınızda işaretlersiniz.',
      'Enter its name and time. Your phone rings when it is due, and you mark it once taken.'
    ),
    add: pick('İlaç ekle', 'Add medicine'),
    noResults: (filter: FilterMode, query: string): { title: string; text: string } => {
      if (query)
        return {
          title: pick('İlaç bulunamadı', 'No medicines found'),
          text: pick(
            `"${query}" ile eşleşen ilaç yok. Adın bir kısmını ya da etken maddeyi deneyin.`,
            `Nothing matches "${query}". Try part of the name or the active ingredient.`
          ),
        };
      if (filter === 'inactive')
        return {
          title: pick('Duraklatılan ilaç yok', 'No paused medicines'),
          text: pick('Hiçbir ilacı duraklatmadınız.', 'You have not paused any medicines.'),
        };
      if (filter === 'lowStock')
        return {
          title: pick('Stoku azalan ilaç yok', 'No medicines running low'),
          text: pick(
            'Yalnız stok takibi açık ilaçlara bakılır.',
            'Only medicines with stock tracking are checked.'
          ),
        };
      return {
        title: pick('Devam eden ilaç yok', 'No ongoing medicines'),
        text: pick(
          'İlaçlarınız duraklatılmış ya da tedavi süresi bitmiş.',
          'Your medicines are paused or their course has ended.'
        ),
      };
    },
    showAll: pick('Tüm ilaçları göster', 'Show all medicines'),

    select: pick('Seç', 'Select'),
    selectLabel: pick('Birden çok ilaç seç', 'Select several medicines'),
    selected: (count: number) =>
      count > 0
        ? pick(`${count} seçildi`, `${count} selected`)
        : pick('İlaç seçin', 'Select medicines'),
    selectAll: pick('Tümünü seç', 'Select all'),
    clearSelection: pick('Seçimi kaldır', 'Clear selection'),
    cancel: pick('Vazgeç', 'Cancel'),
    deleteSelected: (count: number) =>
      count > 0
        ? pick(`${count} ilacı sil`, `Delete ${medicines(count)}`)
        : pick('İlaç seçin', 'Select medicines'),

    edit: pick('Düzenle', 'Edit'),
    editDetail: pick(
      'Ad, doz, saat ve takvimi değiştirin',
      'Change name, dose, times and schedule'
    ),
    pause: pick('Tedaviyi duraklat', 'Pause treatment'),
    pauseDetail: pick('Alarmlar durur, kayıtlar kalır', 'Alarms stop, records stay'),
    resume: pick('Tedaviye devam et', 'Resume treatment'),
    resumeDetail: pick('Alarmlar yeniden çalar', 'Alarms ring again'),
    remove: pick('İlacı sil', 'Delete medicine'),
    removeDetail: pick('Önce onay istenir', 'You are asked to confirm first'),

    deleteTitle: (names: string[]) =>
      names.length === 1
        ? pick(`${names[0]} silinsin mi?`, `Delete ${names[0]}?`)
        : pick(`${names.length} ilaç silinsin mi?`, `Delete ${medicines(names.length)}?`),
    deleteText: pick(
      'Alarmları durur, doz geçmişi de silinir. Bu işlem geri alınamaz.',
      'Alarms stop and the dose history is deleted too. This cannot be undone.'
    ),
    deleteConfirm: (count: number) =>
      count === 1
        ? pick('Evet, ilacı sil', 'Yes, delete')
        : pick(`Evet, ${count} ilacı sil`, `Yes, delete ${medicines(count)}`),

    announceResults: (count: number) =>
      count > 0
        ? pick(`${medicines(count)} bulundu`, `${medicines(count)} found`)
        : pick('İlaç bulunamadı', 'No medicines found'),
    announceSelectionClosed: pick('Seçim kapandı', 'Selection closed'),
    announceDeleted: (names: string[]) =>
      names.length === 1
        ? pick(`${names[0]} silindi`, `${names[0]} deleted`)
        : pick(`${medicines(names.length)} silindi`, `${medicines(names.length)} deleted`),
    announceToggled: (name: string, isActive: boolean) =>
      isActive
        ? pick(`${name} devam ediyor`, `${name} resumed`)
        : pick(`${name} duraklatıldı`, `${name} paused`),
  };
}

export type MedicinesCopy = ReturnType<typeof getMedicinesCopy>;
