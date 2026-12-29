/**
 * Takvim ekranı bütünüyle: gerçek bileşenler, gerçek kontrolcü ve gerçek gün okuması; yalnız depo,
 * PDF ve cihaza dokunan katmanlar taklit edilir. Bugün 29 Aralık 2026 Salı, saat 14:10.
 */
import type { ReactNode } from 'react';
import { act, fireEvent, render, within } from '@testing-library/react-native';
import { AccessibilityInfo, Share } from 'react-native';
import type { Medicine, MedicineLog, ReminderTime, Snooze } from '../../../types';
import { createMedicine, createMedicineLog, createReminderTime } from '../../helpers/factories';
import { flatStyle } from '../../helpers/kutuTestKit';

let mockFontScale = 1;
let mockLanguage = 'tr';

jest.mock('react-native', () => {
  const { createElement } = require('react');
  const { reactNativeMock } = require('../../helpers/kutuTestKit');
  const base = reactNativeMock();
  return {
    ...base,
    // Gerçek TouchableOpacity erişilebilir öğedir; taklit de öyle çizilir.
    TouchableOpacity: (props: object) =>
      createElement('TouchableOpacity', { accessible: true, ...props }),
    Modal: ({ visible, children }: { visible: boolean; children: ReactNode }) =>
      visible ? children : null,
    Share: { share: jest.fn(() => Promise.resolve()) },
    AccessibilityInfo: { ...base.AccessibilityInfo, announceForAccessibility: jest.fn() },
    AppState: { addEventListener: () => ({ remove: () => undefined }), currentState: 'active' },
    BackHandler: { addEventListener: () => ({ remove: () => undefined }) },
    PixelRatio: { getFontScale: () => 1, get: () => 1 },
    Dimensions: { get: () => ({ width: 390, height: 844, fontScale: 1, scale: 1 }) },
    useWindowDimensions: () => ({ width: 390, height: 844, fontScale: mockFontScale, scale: 1 }),
  };
});
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-safe-area-context', () => ({
  SafeAreaView: 'SafeAreaView',
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../../../components/common/MotiPressable', () => ({ MotiPressable: 'MotiPressable' }));
jest.mock('../../../components/common/RecordSymptomModal', () => ({
  RecordSymptomModal: 'RecordSymptomModal',
}));
const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
  useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
}));
jest.mock('../../../contexts/ThemeContext', () => {
  const { mockUseTheme } = require('../../helpers/themeMock');
  return {
    ...(jest.requireActual('../../../contexts/ThemeContext') as object),
    useTheme: () => mockUseTheme(),
  };
});
jest.mock('../../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: mockLanguage }),
}));
const mockShowError = jest.fn();
jest.mock('../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showError: mockShowError }),
}));
jest.mock('../../../hooks/useHaptics', () => ({ useHaptics: () => ({ trigger: jest.fn() }) }));
jest.mock('../../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));
jest.mock('../../../stores/appLockStore', () => ({
  useAppLockStore: (select: (state: object) => unknown) =>
    select({ isLocked: false, isCovering: false }),
}));
const mockPdf = {
  prepareReportData: jest.fn((...args: unknown[]) => ({ args })),
  generatePDFReport: jest.fn((..._args: unknown[]) => Promise.resolve<string | null>('/rapor.pdf')),
  sharePDFReport: jest.fn((_path: string) => Promise.resolve()),
};
jest.mock('../../../services/pdfReportService', () => ({
  prepareReportData: (...args: unknown[]) => mockPdf.prepareReportData(...args),
  generatePDFReport: (...args: unknown[]) => mockPdf.generatePDFReport(...args),
  sharePDFReport: (path: string) => mockPdf.sharePDFReport(path),
}));
const mockStore = {
  medicines: [] as Medicine[],
  reminderTimes: [] as ReminderTime[],
  medicineLogs: [] as MedicineLog[],
  snoozes: [] as Snooze[],
  doseSnoozeCounts: {} as Record<string, number>,
  settings: { seniorModeEnabled: false },
  getCurrentStreak: jest.fn(() => 0),
};
jest.mock('../../../stores/medicineStore', () => ({
  useMedicineStore: (select: (state: typeof mockStore) => unknown) => select(mockStore),
}));

import StatisticsScreen from '../../../screens/StatisticsScreen';
import { DAY_NUMBER_SIZE } from '../../../screens/StatisticsScreen/components/DayNumber';

const NOW = new Date(2026, 11, 29, 14, 10);
const beloc = createMedicine({
  id: 'm1',
  name: 'Beloc',
  dosage: '50 mg',
  startDate: '2026-11-01',
  createdAt: '2026-11-01T00:00:00.000Z',
});
const glifor = { ...beloc, id: 'm2', name: 'Glifor', dosage: '1000 mg' };
const times = [
  createReminderTime({ id: 'r1', medicineId: 'm1', time: '08:00' }),
  createReminderTime({ id: 'r2', medicineId: 'm2', time: '19:30' }),
];
const log = (
  reminderTimeId: 'r1' | 'r2',
  day: string,
  status: MedicineLog['status'],
  patch: Partial<MedicineLog> = {}
) => {
  const { medicineId, time } = times.find(({ id }) => id === reminderTimeId)!;
  return createMedicineLog({
    id: `${reminderTimeId}-${day}`,
    medicineId,
    reminderTimeId,
    scheduledTime: `${day}T${time}:00`,
    status,
    ...patch,
  });
};

const HIDDEN = { includeHiddenElements: true };

const announced = () =>
  jest.mocked(AccessibilityInfo.announceForAccessibility).mock.calls.map(([text]) => text);

describe('Takvim ekranı', () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: NOW });
    jest.clearAllMocks();
    mockFontScale = 1;
    mockLanguage = 'tr';
    Object.assign(mockStore, {
      medicines: [beloc, glifor],
      reminderTimes: times,
      medicineLogs: [
        log('r1', '2026-12-21', 'taken'),
        log('r1', '2026-12-28', 'taken'),
        log('r2', '2026-12-28', 'skipped', { skipReason: 'side_effect' }),
        log('r1', '2026-12-29', 'taken'),
      ],
      snoozes: [],
      doseSnoozeCounts: {},
      settings: { seniorModeEnabled: false },
    });
    mockStore.getCurrentStreak.mockReturnValue(0);
  });
  afterEach(() => jest.useRealTimers());

  const open = (view?: 'Ay' | 'Rapor') => {
    const screen = render(<StatisticsScreen />);
    const press = (label: string | RegExp) => fireEvent.press(screen.getByLabelText(label));
    if (view) press(view);
    return {
      ...screen,
      press,
      days: () =>
        screen
          .getAllByRole('radio')
          .map(({ props }) => props as { accessibilityLabel: string; accessibilityState: object }),
    };
  };

  describe('hafta', () => {
    it('yedi gün tek düğmedir ve her biri özetiyle okunur; seçili gün bugündür', () => {
      const { getByText, days } = open();
      expect(getByText('Bu hafta')).toBeTruthy();
      expect(days().map(day => day.accessibilityLabel)).toEqual([
        '28 Aralık Pazartesi, 2 dozdan 1 tanesi alındı, 1 doz atlandı',
        '29 Aralık Salı, bugün, 2 dozdan 1 tanesi alındı, 1 doz bekliyor',
        '30 Aralık Çarşamba, 2 doz planlı',
        '31 Aralık Perşembe, 2 doz planlı',
        '1 Ocak Cuma, 2 doz planlı',
        '2 Ocak Cumartesi, 2 doz planlı',
        '3 Ocak Pazar, 2 doz planlı',
      ]);
      expect(days().map(day => day.accessibilityState)).toEqual(
        [false, true, false, false, false, false, false].map(checked => ({ checked }))
      );
    });

    it('gözün işareti dozun durumudur, işaret açıklaması yalnız görünenleri yazar', () => {
      const { getAllByTestId, queryByText } = open();
      // 28: alındı + atlandı, 29: alındı + bekliyor, kalan 5 gün bekliyor.
      expect(getAllByTestId('slot-taken')).toHaveLength(2);
      expect(getAllByTestId('slot-skipped')).toHaveLength(1);
      expect(getAllByTestId('slot-empty')).toHaveLength(14);
      expect(queryByText('Atlandı', HIDDEN)).toBeTruthy();
      expect(queryByText('Kaçtı', HIDDEN)).toBeNull();
      // Günler zaten sözle okunur; açıklama ekran okuyucuya ikinci kez sunulmaz.
      expect(queryByText('Atlandı')).toBeNull();
    });

    it('bir kısmı alınan göz sayıyla yazılır; kaçan doz varsa kaçış öne geçer', () => {
      mockStore.reminderTimes = [
        times[0],
        createReminderTime({ id: 'r2', medicineId: 'm2', time: '09:00' }),
      ];
      const both = (status: MedicineLog['status']) => [
        log('r1', '2026-12-28', 'taken'),
        { ...log('r2', '2026-12-28', status), scheduledTime: '2026-12-28T09:00:00' },
      ];
      mockStore.medicineLogs = both('skipped');
      const first = open();
      expect(first.getByText('1/2')).toBeTruthy();
      expect(first.getByText('Bir kısmı alındı', HIDDEN)).toBeTruthy();
      first.unmount();
      mockStore.medicineLogs = both('missed');
      expect(open().queryByText('1/2')).toBeNull();
    });

    it('günün dozları okunur: durum, saat, erteleme ve atlama nedeni', () => {
      mockStore.doseSnoozeCounts = { 'r2|2026-12-28': 2 };
      const { press, getByLabelText, getByText } = open();
      expect(getByText('29 Aralık Salı, bugün')).toBeTruthy();
      press(/^28 Aralık/);
      expect(getByText('28 Aralık Pazartesi')).toBeTruthy();
      expect(
        getByLabelText(
          'Glifor 1000 mg, Atlandı, 19:30, akşam, 2 kez ertelendi, Atlama nedeni: Yan etki'
        )
      ).toBeTruthy();
    });

    it('önceki haftada kaydı olmayan doz "İşaretlenmedi" yazar; bugüne dönülür', () => {
      mockStore.medicineLogs = [...mockStore.medicineLogs, log('r2', '2026-12-01', 'taken')];
      const { press, getByText, getByLabelText, queryByText } = open();
      expect(queryByText('Bugüne dön')).toBeNull();
      press('Önceki hafta');
      expect(announced()).toEqual(['21–27 Aralık']);
      expect(getByText('21–27 Aralık')).toBeTruthy();
      expect(getByLabelText('Glifor 1000 mg, İşaretlenmedi, 19:30, akşam')).toBeTruthy();
      press('Bugüne dön');
      expect(announced()).toEqual(['21–27 Aralık', 'Bu hafta']);
      expect(getByText('Bu hafta')).toBeTruthy();
      expect(getByText('29 Aralık Salı, bugün')).toBeTruthy();
    });

    it('saati sonradan değişen dozun kaydı eski saatiyle durur', () => {
      mockStore.reminderTimes = [{ ...times[0], time: '10:15' }, times[1]];
      const { press, getByLabelText, queryByLabelText } = open();
      press(/^28 Aralık/);
      expect(getByLabelText(/^Beloc 50 mg, Alındı.*, 08:00, sabah$/)).toBeTruthy();
      expect(queryByLabelText(/10:15/)).toBeNull();
    });

    it('seri iki günden başlar', () => {
      mockStore.getCurrentStreak.mockReturnValue(1);
      const first = open();
      expect(first.queryByText(/gündür kaydı olan/)).toBeNull();
      first.unmount();
      mockStore.getCurrentStreak.mockReturnValue(4);
      expect(open().getByText('4 gündür kaydı olan her doz alındı.')).toBeTruthy();
    });
  });

  describe('ay', () => {
    it('ayın bütün günleri düğmedir; 1 Aralık Salı sütununda başlar', () => {
      const { days, getByText, UNSAFE_getAllByProps } = open('Ay');
      expect(getByText('Aralık 2026')).toBeTruthy();
      expect(days()).toHaveLength(31);
      const [group] = UNSAFE_getAllByProps({ accessibilityRole: 'radiogroup' });
      const firstWeek = group.findAllByType('View' as never)[1];
      expect(within(firstWeek).queryAllByRole('radio')).toHaveLength(6);
    });

    it('başka aya geçince ilk günü, bugünün ayına dönünce bugünü seçer', () => {
      const { press, getByText } = open('Ay');
      press('Önceki ay');
      expect(getByText('Kasım 2026')).toBeTruthy();
      expect(getByText('1 Kasım Pazar')).toBeTruthy();
      press('Sonraki ay');
      expect(getByText('29 Aralık Salı, bugün')).toBeTruthy();
    });

    it('bugünün bekleyen türleri tek işarettir, geciken doz ayrıdır', () => {
      const marksAt = (time: string) => {
        mockStore.reminderTimes = [times[0], { ...times[1], time }];
        const { queryAllByTestId, unmount } = open('Ay');
        const marks = ['late', 'now', 'upcoming'].map(
          mark => queryAllByTestId(`mini-${mark}`, HIDDEN).length > 0
        );
        unmount();
        return marks;
      };
      expect(marksAt('14:00')).toEqual([true, false, true]);
      expect(marksAt('14:10')).toEqual([false, false, true]);
    });

    it('seçilen gün hafta görünümüne taşınır', () => {
      const { press, getByText } = open('Ay');
      press(/^16 Aralık/);
      press('Hafta');
      expect(getByText('14–20 Aralık')).toBeTruthy();
      expect(getByText('16 Aralık Çarşamba')).toBeTruthy();
    });
  });

  describe('rapor', () => {
    const missedEvenings = () => {
      mockStore.medicineLogs = [
        log('r1', '2026-12-01', 'taken'),
        log('r2', '2026-12-01', 'taken'),
        ...[24, 25, 26, 27, 28].flatMap(day => [
          log('r1', `2026-12-${day}`, 'taken'),
          ...(day > 25 ? [log('r2', `2026-12-${day}`, day > 26 ? 'missed' : 'taken')] : []),
        ]),
      ];
    };

    it('oranı, nedenini ve orana girmeyen dozları yazar', () => {
      missedEvenings();
      const { press, getByText, getByLabelText } = open('Rapor');
      press('7 gün');
      expect(getByText('%75')).toBeTruthy();
      expect(getByText('8 dozdan 6 tanesi alındı')).toBeTruthy();
      expect(getByText('En çok akşam dozları kaçıyor.')).toBeTruthy();
      // 23'ünde iki, 24 ve 25'inde birer dozun kaydı yok; bugünün bekleyen dozları sayılmaz.
      expect(getByText(/^4 dozun kaydı yok\./)).toBeTruthy();
      expect(getByLabelText('Akşam, %33, 2 doz alınmadı')).toBeTruthy();
      expect(getByLabelText('Beloc 50 mg, %100, 5/5')).toBeTruthy();
      expect(getByLabelText(/^Çarşamba kayıt yok, Perşembe %100, .*Salı kayıt yok$/)).toBeTruthy();
    });

    it('en çok kaçan vaktin satırı İlaçlarım sekmesini açar', () => {
      missedEvenings();
      const { press } = open('Rapor');
      press(/^Akşam alarmını gözden geçirin\. .*eczacınıza sorun\.$/);
      expect(mockNavigate).toHaveBeenCalledWith('Medicines');
    });

    it('kayıt yokken %0 ya da %100 yazmaz, rapor düğmelerini göstermez', () => {
      mockStore.medicineLogs = [];
      const { getByText, queryByText, queryByLabelText } = open('Rapor');
      expect(getByText('Rapor için kayıt gerekiyor')).toBeTruthy();
      expect(queryByText(/^%/)).toBeNull();
      expect(queryByLabelText('Özeti paylaş')).toBeNull();
    });

    it('özet, ekrandaki sayılarla paylaşılır', async () => {
      const { press } = open('Rapor');
      await act(async () => press('Özeti paylaş'));
      expect(Share.share).toHaveBeenCalledWith({
        title: 'İlaç kullanım özeti',
        message: expect.stringContaining('son 30 gün\nAlınan doz: 3 / 4 (%75)'),
      });
    });
  });

  describe('doktor raporu', () => {
    it('başlıktaki düğme dönemi sorar, seçilen dönemin PDF’i ekrandaki oranla hazırlanır', async () => {
      const { press } = open();
      press('Doktor raporu');
      await act(async () => press('Son 90 gün'));
      expect(mockPdf.prepareReportData).toHaveBeenCalledTimes(1);
      const [, , , rate, , period] = mockPdf.prepareReportData.mock.calls[0];
      expect([rate, period]).toEqual([75, 90]);
      expect(mockPdf.sharePDFReport).toHaveBeenCalledWith('/rapor.pdf');
      expect(mockShowError).not.toHaveBeenCalled();
    });

    it('dönemde kayıt yoksa PDF’e uydurma oran değil boş değer gider', async () => {
      mockStore.medicineLogs = [log('r1', '2026-12-21', 'taken')];
      const { press } = open();
      press('Doktor raporu');
      await act(async () => press('Son 7 gün'));
      expect(mockPdf.prepareReportData.mock.calls[0][3]).toBeNull();
      const [data] = mockPdf.generatePDFReport.mock.calls[0];
      expect(data).toMatchObject({ coverageNote: expect.stringMatching(/^\d+ dozun kaydı yok\./) });
    });

    it('PDF oluşmazsa kullanıcı uyarılır ve paylaşma açılmaz', async () => {
      mockPdf.generatePDFReport.mockResolvedValueOnce(null);
      const { press } = open('Rapor');
      await act(async () => press('Son 30 günün doktor raporu'));
      expect(mockPdf.sharePDFReport).not.toHaveBeenCalled();
      expect(mockShowError).toHaveBeenCalledWith('Hata', 'PDF oluşturulamadı.');
    });
  });

  it('büyük yazıda dozun durumu adın altına iner', () => {
    /** Adı ve durumu birlikte saran en içteki kabın yönü. */
    const direction = () => {
      const { getByLabelText, unmount } = open();
      const row = getByLabelText(/^Beloc 50 mg, Alındı/);
      let box = within(row).getByText('Beloc 50 mg').parent;
      while (box && !within(box).queryByText(/^Alındı/)) box = box.parent;
      const { flexDirection } = flatStyle(box?.props.style);
      unmount();
      return flexDirection;
    };
    expect(direction()).toBe('row');
    mockFontScale = 2;
    expect(direction()).toBeUndefined();
  });

  it('büyük yazıda oranın açıklaması alta iner, hafta kutusunun satırları hizalı kalır', () => {
    mockFontScale = 2;
    const { getByText, getAllByText, press } = open();
    const names = getAllByText('Sabah', HIDDEN)[0].parent?.parent?.parent;
    const [spacer] = names!.findAll(
      (node: { props: { style?: { height?: number } } }) => (node.props.style?.height ?? 0) > 0
    );
    const header = getByText('Pzt', HIDDEN);
    let weekday = header.parent;
    while (weekday && !weekday.props.style?.height) weekday = weekday.parent;
    expect(spacer.props.style.height).toBe(weekday!.props.style.height + DAY_NUMBER_SIZE);

    press('Rapor');
    let headline = getByText('%75').parent;
    while (headline && !within(headline).queryByText(/tanesi alındı/)) headline = headline.parent;
    expect(flatStyle(headline?.props.style).flexDirection).toBe('column');
  });

  it('İngilizce', () => {
    mockLanguage = 'en';
    const { getByText, getByLabelText } = render(<StatisticsScreen />);
    expect(getByText('Calendar')).toBeTruthy();
    expect(getByText('This week')).toBeTruthy();
    expect(
      getByLabelText('Tuesday, December 29, today, 1 of 2 doses taken, 1 waiting')
    ).toBeTruthy();
  });
});
