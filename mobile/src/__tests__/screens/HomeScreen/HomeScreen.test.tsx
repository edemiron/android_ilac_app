/**
 * Bugün ekranı ("Kutu") bütünüyle: gerçek ilaç deposu durumu ve gerçek bileşenlerle çizilir; yalnız
 * cihaza dokunan katmanlar (gezinme, bildirim, widget, ses, izin kancası) taklit edilir.
 * Kural: bir dokunuş yalnız KENDİ dozunu, KENDİ gününe yazar.
 */
import { act, fireEvent, render } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { createMedicine, createReminderTime } from '../../helpers/factories';
import { SENIOR_TOUCH_TARGET } from '../../../theme/a11y';
import type { Medicine, ReminderTime } from '../../../types';

let mockFontScale = 1;
let mockLanguage = 'tr';
let mockFocused = true;
const mockAppStateListeners = new Set<(state: string) => void>();
/** Telefonun erişilebilirlik ayarındaki "işlem yapma süresi"; `null` = ayar yok. */
let mockRecommendedTimeout: number | null = null;

jest.mock('react-native', () => {
  const React = require('react');
  class AnimatedValue {
    setValue() {}
    interpolate() {
      return 0;
    }
  }
  const noopAnimation = { start: () => undefined, stop: () => undefined };
  return {
    __esModule: true,
    View: 'View',
    Text: 'Text',
    Image: 'Image',
    ScrollView: 'ScrollView',
    TextInput: 'TextInput',
    Pressable: 'Pressable',
    ActivityIndicator: 'ActivityIndicator',
    KeyboardAvoidingView: 'KeyboardAvoidingView',
    StatusBar: 'StatusBar',
    // Gerçek TouchableOpacity erişilebilir öğedir; taklit de öyle çizilir.
    TouchableOpacity: (props: Record<string, unknown>) =>
      React.createElement('TouchableOpacity', { accessible: true, ...props }),
    Animated: {
      View: 'Animated.View',
      Value: AnimatedValue,
      timing: () => noopAnimation,
    },
    Easing: { bezier: () => undefined },
    StyleSheet: {
      create: <T,>(styles: T): T => styles,
      flatten: <T,>(style: T): T => style,
      hairlineWidth: 1,
    },
    Platform: {
      OS: 'android',
      select: (map: Record<string, unknown>) => map.android ?? map.default,
    },
    AppState: {
      currentState: 'active',
      addEventListener: (_event: string, listener: (state: string) => void) => {
        mockAppStateListeners.add(listener);
        return { remove: () => mockAppStateListeners.delete(listener) };
      },
    },
    AccessibilityInfo: {
      announceForAccessibility: jest.fn(),
      isReduceMotionEnabled: () => Promise.resolve(false),
      getRecommendedTimeoutMillis: (timeout: number) =>
        Promise.resolve(mockRecommendedTimeout ?? timeout),
      addEventListener: () => ({ remove: () => undefined }),
    },
    PixelRatio: { getFontScale: () => 1, get: () => 1 },
    Dimensions: { get: () => ({ width: 390, height: 844, fontScale: 1, scale: 1 }) },
    useWindowDimensions: () => ({ width: 390, height: 844, fontScale: mockFontScale, scale: 1 }),
  };
});

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

const mockNavigate = jest.fn();
jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ navigate: mockNavigate }),
  useIsFocused: () => mockFocused,
}));

jest.mock('../../../contexts/ThemeContext', () => {
  const { mockUseTheme } = require('../../helpers/themeMock');
  return {
    ...(jest.requireActual('../../../contexts/ThemeContext') as object),
    useTheme: () => mockUseTheme(),
  };
});
jest.mock('../../../contexts/AccentContext', () => ({
  useAccent: () => ({ palette: { id: 'mint' } }),
}));
jest.mock('../../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: mockLanguage }),
}));
jest.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({ user: { uid: 'u1', displayName: 'Ayşe Yılmaz' } }),
}));
const mockShowError = jest.fn();
jest.mock('../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showError: mockShowError }),
}));

jest.mock('../../../hooks/useHaptics', () => ({ useHaptics: () => ({ trigger: jest.fn() }) }));
jest.mock('../../../hooks/useReduceMotion', () => ({ useReduceMotion: () => false }));
jest.mock('../../../hooks/useResponsiveLayout', () => ({
  useResponsiveLayout: () => ({ isTablet: false }),
}));
jest.mock('../../../hooks/useOemShieldStatus', () => ({
  useOemShieldStatus: () => ({
    isResolved: true,
    status: {
      notifications: true,
      exactAlarm: true,
      fullScreenIntent: true,
      batteryOptimizationIgnored: true,
    },
    notifySettingsOpened: jest.fn(),
  }),
}));
jest.mock('../../../utils/oemShieldEngine', () => ({ openOEMShieldSetting: jest.fn() }));

const mockScheduleSnooze = jest.fn();
const mockCancelNotification = jest.fn((..._args: unknown[]) => Promise.resolve());
const mockScheduleMain = jest.fn((..._args: unknown[]) => Promise.resolve('alarm-n1'));
const mockDismissNotification = jest.fn((..._args: unknown[]) => Promise.resolve());
jest.mock('../../../utils/notifications', () => ({
  scheduleMedicineNotification: (...args: unknown[]) => mockScheduleMain(...args),
  dismissNotification: (...args: unknown[]) => mockDismissNotification(...args),
  cancelNotification: (...args: unknown[]) => mockCancelNotification(...args),
  scheduleSnoozeNotification: (...args: unknown[]) => mockScheduleSnooze(...args),
}));
jest.mock('../../../utils/persistentNotification', () => ({
  checkAndShowPersistentNotifications: jest.fn(() => Promise.resolve()),
  dismissAllPersistentNotifications: jest.fn(),
}));
jest.mock('../../../services/widgetService', () => ({ refreshWidget: jest.fn() }));
jest.mock('../../../services/caregiverService', () => ({
  getUserPhoneNumber: jest.fn(() => Promise.resolve('')),
}));
jest.mock('../../../utils/speech', () => ({
  speak: jest.fn(() => Promise.resolve()),
  stopSpeaking: jest.fn(),
}));

// Pencere kabuğu gerçek RN Modal'ı ister; açıkken gövdesini çizmesi yeter.
jest.mock('../../../components/common/AppModal', () => ({
  AppModal: ({ visible, children }: { visible: boolean; children: unknown }) =>
    visible ? children : null,
}));
jest.mock('../../../components/common/EmergencySosModal', () => ({
  EmergencySosModal: ({ visible }: { visible: boolean }) => {
    const { Text } = require('react-native');
    const React = require('react');
    return visible ? React.createElement(Text, null, 'SOS penceresi') : null;
  },
}));

import HomeScreen from '../../../screens/HomeScreen';
import { useMedicineStore } from '../../../stores/medicineStore';

const mockTaken = jest.fn();
const mockSkipped = jest.fn();
const mockCreateSnooze = jest.fn();
const mockUpdateSettings = jest.fn();
const initialState = useMedicineStore.getState();

interface Seed {
  medicine?: Partial<Medicine>;
  time: string;
}

/** Her tohum bir ilaç + bir saat: kimlikler `m<n>` ve `r<n>` olur. */
function seedStore(seeds: Seed[], settings: Record<string, unknown> = {}) {
  const medicines: Medicine[] = [];
  const reminderTimes: ReminderTime[] = [];
  seeds.forEach(({ medicine, time }, index) => {
    const id = `m${index + 1}`;
    medicines.push(
      createMedicine({
        id,
        name: `İlaç${index + 1}`,
        dosage: '100 mg',
        startDate: '2026-01-01T00:00:00',
        ...medicine,
      })
    );
    reminderTimes.push(createReminderTime({ id: `r${index + 1}`, medicineId: id, time }));
  });
  useMedicineStore.setState({
    medicines,
    reminderTimes,
    medicineLogs: [],
    snoozes: [],
    doseSnoozeCounts: {},
    settings: {
      ...initialState.settings,
      maxSnoozeCount: 3,
      seniorModeEnabled: false,
      ...settings,
    },
    logMedicineTaken: mockTaken,
    logMedicineSkipped: mockSkipped,
    createSnooze: mockCreateSnooze,
    updateSettings: mockUpdateSettings,
    markMissedReminders: jest.fn(),
  });
}

/** 9 Eylül 2026 Çarşamba; hafta 7–13 Eylül. */
const at = (day: number, hour: number, minute = 0) =>
  jest.setSystemTime(new Date(2026, 8, day, hour, minute));

/** Bugün ekranından işaretlenen her doz geri alınabilir yazılır. */
const expectTaken = (reminderTimeId: string, scheduledTime: string, medicineId: string) =>
  expect(mockTaken).toHaveBeenCalledWith(reminderTimeId, scheduledTime, medicineId, undefined, {
    undoable: true,
  });

const press = (view: ReturnType<typeof render>, label: string | RegExp) =>
  fireEvent.press(view.getByLabelText(label));

describe('Bugün ekranı', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    mockFontScale = 1;
    mockLanguage = 'tr';
    mockFocused = true;
    mockRecommendedTimeout = null;
  });
  afterEach(() => {
    useMedicineStore.setState(initialState, true);
    jest.useRealTimers();
  });

  describe('alma', () => {
    it('"Aldım" dozun kendi saat ve ilaç kimliğiyle kayıt yazar', () => {
      at(9, 8, 0);
      seedStore([{ time: '08:00' }, { time: '20:00' }]);
      const view = render(<HomeScreen />);

      press(view, 'Aldım');

      expect(mockTaken).toHaveBeenCalledTimes(1);
      expectTaken('r1', '2026-09-09T08:00:00', 'm1');
    });

    it('aynı saatteki iki ilaç tek dokunuşla ikisi de yazılır', () => {
      at(9, 8, 0);
      seedStore([{ time: '08:00' }, { time: '08:00' }]);
      const view = render(<HomeScreen />);

      press(view, 'İkisini de aldım');

      expect(mockTaken).toHaveBeenCalledTimes(2);
      expectTaken('r1', '2026-09-09T08:00:00', 'm1');
      expectTaken('r2', '2026-09-09T08:00:00', 'm2');
    });

    it('farklı saatteki dozlar asla birlikte yazılmaz', () => {
      at(9, 7, 50);
      seedStore([{ time: '08:00' }, { time: '08:30' }, { time: '09:00' }]);
      const view = render(<HomeScreen />);

      press(view, 'Aldım');

      expect(mockTaken).toHaveBeenCalledTimes(1);
      expectTaken('r1', '2026-09-09T08:00:00', 'm1');
    });

    it('vakti çok uzak doz onay istemeden yazılmaz, Vazgeç yazmaz, onay yazar', () => {
      at(9, 8, 0);
      seedStore([{ time: '09:00' }]);
      const view = render(<HomeScreen />);

      press(view, 'Erken aldım');
      expect(mockTaken).not.toHaveBeenCalled();
      expect(view.getByText('Erken ilaç alım uyarısı')).toBeTruthy();

      fireEvent.press(view.getByText('Vazgeç'));
      expect(mockTaken).not.toHaveBeenCalled();
      expect(view.queryByText('Erken ilaç alım uyarısı')).toBeNull();

      press(view, 'Erken aldım');
      fireEvent.press(view.getByText('Evet, erken aldım'));
      expect(mockTaken).toHaveBeenCalledTimes(1);
      expectTaken('r1', '2026-09-09T09:00:00', 'm1');
    });
  });

  describe('kaçan doz şeridi', () => {
    const strip = '08:00 dozu kaçtı: İlaç1';

    it('sıradaki doz aynı gözdeyken de görünür; gösterilince kapanır', () => {
      at(9, 9, 10);
      // 08:00 kaçtı, 11:00 bekliyor: ikisi de sabah gözünde.
      seedStore([{ time: '08:00' }, { time: '11:00' }]);
      const view = render(<HomeScreen />);
      expect(view.getByText(strip)).toBeTruthy();
      expect(view.getByText('11:00')).toBeTruthy();

      press(view, 'Kaçan dozu göster');

      expect(view.getByLabelText('Geç de olsa aldım')).toBeTruthy();
      expect(view.queryByText(strip)).toBeNull();

      press(view, 'Sıradaki doza dön');
      expect(view.getByText(strip)).toBeTruthy();
    });
  });

  describe('gerçek depo ile', () => {
    it('Aldım: göz alındı olur ve kart sıradaki doza geçer', () => {
      at(9, 8, 0);
      seedStore([{ time: '08:00' }, { time: '20:00' }]);
      useMedicineStore.setState({ logMedicineTaken: initialState.logMedicineTaken });
      const view = render(<HomeScreen />);

      press(view, 'Aldım');

      expect(view.getByLabelText('Sabah, Alındı, 1 dozdan 1 tanesi alındı')).toBeTruthy();
      // Akşam gözünün altında ve kartın büyük saatinde.
      expect(view.getAllByText('20:00')).toHaveLength(2);
      expect(view.getByText('1 / 2 alındı')).toBeTruthy();
      expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(
        'İlaç1 alındı olarak işaretlendi. Geri almak için ekranın altındaki Geri al düğmesini kullanın.'
      );
    });

    it('Ertele: kart yeni saati, altında planlanan saati yazar; Ertele kalkar', async () => {
      at(9, 8, 5);
      seedStore([{ time: '08:00' }], { seniorModeEnabled: true });
      useMedicineStore.setState({ createSnooze: initialState.createSnooze });
      mockScheduleSnooze.mockResolvedValue({
        notificationId: 'snooze-n1',
        triggerTime: new Date(2026, 8, 9, 8, 20),
      });
      const view = render(<HomeScreen />);

      await act(async () => {
        press(view, '15 dakika ertele');
      });

      expect(view.getByText('08:20')).toBeTruthy();
      expect(view.getByText('08:00 dozu, ertelendi')).toBeTruthy();
      expect(view.queryByLabelText('15 dakika ertele')).toBeNull();
    });
  });

  describe('geri al', () => {
    const mockSettled = jest.fn();
    /** Gerçek depo; bekleyen kayıtların ne zaman kesinleştiği sayılır. */
    const seedUndo = (seeds: Seed[], settings: Record<string, unknown> = {}) => {
      seedStore(seeds, settings);
      useMedicineStore.setState({
        logMedicineTaken: initialState.logMedicineTaken,
        logMedicineSkipped: initialState.logMedicineSkipped,
        settleUndoableDoses: () => {
          if (useMedicineStore.getState().undoableDoses.length > 0) mockSettled();
          initialState.settleUndoableDoses();
        },
      });
    };
    const statuses = () => useMedicineStore.getState().medicineLogs.map(log => log.status);
    /** Süre erişilebilirlik ayarından okunduğu için sayaç bir söz sonra başlar. */
    const wait = async (ms: number) => {
      await act(async () => undefined);
      await act(async () => {
        jest.advanceTimersByTime(ms);
      });
    };

    it('Aldım: şerit ilacı ve saati yazar; Geri al dozu yeniden bekletir', async () => {
      at(9, 7, 50);
      seedUndo([{ time: '08:00' }, { time: '20:00' }]);
      const view = render(<HomeScreen />);

      press(view, 'Aldım');
      expect(view.getByText('İlaç1 alındı, 07:50')).toBeTruthy();
      expect(statuses()).toEqual(['taken']);

      press(view, 'Geri al');

      expect(statuses()).toEqual([]);
      expect(view.getByText('0 / 2 alındı')).toBeTruthy();
      expect(view.getByLabelText('Aldım')).toBeTruthy();
      expect(view.queryByLabelText('Geri al')).toBeNull();
      expect(view.getByText('Geri alındı. Doz yeniden bekliyor.')).toBeTruthy();
      expect(AccessibilityInfo.announceForAccessibility).toHaveBeenLastCalledWith(
        'Geri alındı. Doz yeniden bekliyor.'
      );
      expect(mockSettled).not.toHaveBeenCalled();

      await wait(6_000);
      expect(view.queryByText('Geri alındı. Doz yeniden bekliyor.')).toBeNull();
    });

    it('birlikte alınan ilaçlar tek dokunuşla birlikte geri alınır', () => {
      at(9, 7, 50);
      seedUndo([{ time: '08:00' }, { time: '08:00' }]);
      const view = render(<HomeScreen />);

      press(view, 'İkisini de aldım');
      expect(view.getByText('2 ilaç alındı, 07:50')).toBeTruthy();
      press(view, 'Geri al');

      expect(statuses()).toEqual([]);
    });

    it('saati geçmiş doz geri alınınca alarmın bugün çalmayacağı söylenir', () => {
      at(9, 8, 5);
      seedUndo([{ time: '08:00' }]);
      const view = render(<HomeScreen />);

      press(view, 'Aldım');
      press(view, 'Geri al');

      expect(
        view.getByText('Geri alındı. Doz bekliyor, alarmı bugün bir daha çalmaz.')
      ).toBeTruthy();
    });

    it('atlanan doz da geri alınır', () => {
      at(9, 7, 50);
      seedUndo([{ time: '08:00' }]);
      const view = render(<HomeScreen />);

      press(view, 'Dozu atla');
      fireEvent.press(view.getByText('Yan etki yaptı / Rahatsız etti'));
      fireEvent.press(view.getByText('Atla ve kaydet'));
      expect(view.getByText('İlaç1 atlandı')).toBeTruthy();
      expect(statuses()).toEqual(['skipped']);
      press(view, 'Geri al');

      expect(statuses()).toEqual([]);
    });

    it('10 saniye sonra şerit kalkar ve kayıt kesinleşir', async () => {
      at(9, 8, 0);
      seedUndo([{ time: '08:00' }]);
      const view = render(<HomeScreen />);
      press(view, 'Aldım');

      await wait(9_900);
      expect(view.getByLabelText('Geri al')).toBeTruthy();
      expect(mockSettled).not.toHaveBeenCalled();

      await wait(200);
      expect(view.queryByLabelText('Geri al')).toBeNull();
      expect(mockSettled).toHaveBeenCalledTimes(1);
      expect(statuses()).toEqual(['taken']);
    });

    it('telefonun erişilebilirlik ayarı daha uzun süre istiyorsa şerit o kadar kalır', async () => {
      mockRecommendedTimeout = 60_000;
      at(9, 8, 0);
      seedUndo([{ time: '08:00' }]);
      const view = render(<HomeScreen />);
      press(view, 'Aldım');

      await wait(59_000);
      expect(view.getByLabelText('Geri al')).toBeTruthy();
      await wait(2_000);
      expect(view.queryByLabelText('Geri al')).toBeNull();
    });

    it('yeni doz işaretlenince önceki kesinleşir, Geri al yalnız sonuncuyu geri alır', () => {
      at(9, 8, 20);
      seedUndo([{ time: '08:00' }, { time: '08:30' }]);
      const view = render(<HomeScreen />);

      press(view, 'Aldım');
      press(view, 'Aldım');
      expect(mockSettled).toHaveBeenCalledTimes(1);
      expect(view.getByText('İlaç2 alındı, 08:20')).toBeTruthy();
      press(view, 'Geri al');

      expect(useMedicineStore.getState().medicineLogs.map(log => log.medicineId)).toEqual(['m1']);
    });

    it.each<[string, (view: ReturnType<typeof render>) => void]>([
      [
        'başka ekrana geçince',
        view => {
          mockFocused = false;
          view.rerender(<HomeScreen />);
        },
      ],
      [
        'uygulama arka plana geçince',
        () => mockAppStateListeners.forEach(tell => tell('background')),
      ],
      ['ekran kapanınca', view => view.unmount()],
    ])('%s kayıt beklemeden kesinleşir', async (_label, leave) => {
      at(9, 8, 0);
      seedUndo([{ time: '08:00' }]);
      const view = render(<HomeScreen />);
      press(view, 'Aldım');
      await act(async () => leave(view));

      expect(mockSettled).toHaveBeenCalledTimes(1);
      expect(statuses()).toEqual(['taken']);
    });

    it('Kolay Mod: düğme büyük dokunma alanındadır', () => {
      at(9, 8, 0);
      seedUndo([{ time: '08:00' }], { seniorModeEnabled: true });
      const view = render(<HomeScreen />);
      press(view, 'Aldım');

      const styles = [view.getByLabelText('Geri al').props.style].flat(5).filter(Boolean);
      const minHeight = Object.assign({}, ...styles).minHeight;
      expect(minHeight).toBeGreaterThanOrEqual(SENIOR_TOUCH_TARGET);
    });

    it('İngilizce metinler', () => {
      mockLanguage = 'en';
      at(9, 7, 50);
      seedUndo([{ time: '08:00' }]);
      const view = render(<HomeScreen />);
      press(view, 'I took it');
      expect(view.getByText('İlaç1 taken, 07:50')).toBeTruthy();
      press(view, 'Undo');

      expect(view.getByText('Undone. The dose is waiting again.')).toBeTruthy();
    });
  });

  describe('zor koşullar', () => {
    const LONG_NAME = 'Amoksisilin Klavulanik Asit Film Kaplı Tablet';

    it.each([
      ['tr', 1],
      ['tr', 2],
      ['en', 2],
    ])('%s, yazı ölçeği %d: 12 ilaç ve uzun adla ekran eksiksiz çizilir', (language, scale) => {
      mockLanguage = language;
      mockFontScale = scale;
      at(9, 8, 0);
      seedStore(
        Array.from({ length: 12 }, (_, index) => ({
          time: '08:00',
          medicine: { name: `${LONG_NAME} ${index + 1}` },
        }))
      );
      const view = render(<HomeScreen />);

      expect(
        view.getByLabelText(language === 'tr' ? '12 ilacı da aldım' : 'I took all 12')
      ).toBeTruthy();
      expect(view.getAllByText(`${LONG_NAME} 12`).length).toBeGreaterThan(0);
    });
  });

  describe('başka günler', () => {
    it('geçmiş gün seçilince alma, SEÇİLEN günün dozuna yazılır', () => {
      at(9, 12, 0);
      seedStore([{ time: '08:00' }]);
      const view = render(<HomeScreen />);

      press(view, /^7 Eylül Pazartesi/);
      press(view, /^Sabah/);
      press(view, 'Alındı olarak işaretle');

      expectTaken('r1', '2026-09-07T08:00:00', 'm1');
      expect(mockTaken).toHaveBeenCalledTimes(1);
    });

    it('geçmiş gün seçilince atlama, SEÇİLEN günün dozuna nedenle yazılır', () => {
      at(9, 12, 0);
      seedStore([{ time: '08:00' }]);
      const view = render(<HomeScreen />);

      press(view, /^7 Eylül Pazartesi/);
      press(view, /^Sabah/);
      press(view, 'Dozu atla');
      fireEvent.press(view.getByText('Yan etki yaptı / Rahatsız etti'));
      fireEvent.press(view.getByText('Atla ve kaydet'));

      expect(mockSkipped).toHaveBeenCalledTimes(1);
      expect(mockSkipped).toHaveBeenCalledWith(
        'r1',
        '2026-09-07T08:00:00',
        'm1',
        undefined,
        'side_effect',
        undefined,
        { undoable: true }
      );
      expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(
        'İlaç1 atlandı olarak işaretlendi. Geri almak için ekranın altındaki Geri al düğmesini kullanın.'
      );
    });

    it('gelecek günde hiçbir doz işaretlenemez', () => {
      at(9, 12, 0);
      seedStore([{ time: '08:00' }]);
      const view = render(<HomeScreen />);

      press(view, /^10 Eylül Perşembe/);
      expect(view.queryByLabelText('Aldım')).toBeNull();

      press(view, /^Sabah/);
      expect(view.getByText('Bu dozlar günü gelince işaretlenir.')).toBeTruthy();
      expect(view.queryByLabelText('Aldım')).toBeNull();
      expect(view.queryByLabelText('Dozu atla')).toBeNull();

      // Günün listesinden açılan seçenekler de yalnız okunurdur.
      press(view, /^İlaç1, 08:00/);
      expect(view.queryByText('Dozu atla')).toBeNull();
      expect(view.queryByText('Aldım')).toBeNull();
      expect(mockTaken).not.toHaveBeenCalled();
    });

    it("gece 00.10'da dünün 23.30 dozu görünür ve dünün tarihine yazılır", () => {
      at(10, 0, 10);
      seedStore([{ time: '23:30' }, { time: '08:00' }]);
      const view = render(<HomeScreen />);

      expect(view.getByText('Dünün 23:30 dozu')).toBeTruthy();
      press(view, 'Aldım');

      expect(mockTaken).toHaveBeenCalledTimes(1);
      expectTaken('r1', '2026-09-09T23:30:00', 'm1');
    });

    it('gece yarısı geçince seçili gün bugüne döner', () => {
      at(9, 23, 50);
      seedStore([{ time: '08:00' }]);
      const view = render(<HomeScreen />);

      press(view, /^7 Eylül Pazartesi/);
      expect(view.getByText('7 Eylül Pazartesi')).toBeTruthy();

      act(() => {
        jest.advanceTimersByTime(11 * 60_000);
      });

      expect(view.queryByText('7 Eylül Pazartesi')).toBeNull();
      expect(view.getByText('10 Eylül Perşembe')).toBeTruthy();
    });
  });

  describe('erteleme', () => {
    const snoozeScheduled = {
      notificationId: 'snooze-n1',
      triggerTime: new Date(2026, 8, 9, 8, 10),
    };

    it('hak sayacı dozun kendi günü anahtarıyla artar, kayıt bildirimin kimliğiyle yazılır', async () => {
      at(9, 8, 0);
      seedStore([{ time: '08:00' }]);
      useMedicineStore.setState({ doseSnoozeCounts: { 'r1|2026-09-09': 1, 'r1|2026-09-08': 3 } });
      mockScheduleSnooze.mockResolvedValue(snoozeScheduled);
      const view = render(<HomeScreen />);

      press(view, 'Ertele');
      await act(async () => {
        fireEvent.press(view.getByText('10 dakika'));
      });

      const request = mockScheduleSnooze.mock.calls[0][0];
      expect(request).toMatchObject({
        snoozeDuration: 10,
        snoozeCount: 2,
        originalScheduledTime: '2026-09-09T08:00:00',
      });
      expect(mockCreateSnooze).toHaveBeenCalledWith(
        'm1',
        'r1',
        '2026-09-09T08:00:00',
        snoozeScheduled.triggerTime,
        'snooze-n1',
        request.snoozeId
      );
      expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(
        'İlaç1 10 dakika sonra hatırlatılacak.'
      );
    });

    it('erteleme bildirimi kullanıcının ayarlarıyla kurulur: gizlenen ilaç adı sızmaz', async () => {
      at(9, 8, 0);
      seedStore([{ time: '08:00' }], {
        seniorModeEnabled: true,
        hideMedicineNameInReminders: true,
      });
      mockScheduleSnooze.mockResolvedValue(snoozeScheduled);
      const view = render(<HomeScreen />);

      await act(async () => {
        press(view, '15 dakika ertele');
      });

      expect(mockScheduleSnooze.mock.calls[0][0].settings).toMatchObject({
        hideMedicineNameInReminders: true,
      });
    });

    it('ertelenen dozun ana alarmı sonraki güne geçer, çalmış ertelemesi ekrandan kalkar', async () => {
      at(9, 8, 12);
      seedStore([{ time: '08:00' }], { seniorModeEnabled: true });
      useMedicineStore.setState({
        snoozes: [
          {
            id: 'eski',
            medicineId: 'm1',
            reminderTimeId: 'r1',
            originalScheduledTime: '2026-09-09T08:00:00',
            triggerTime: new Date(2026, 8, 9, 8, 11).toISOString(),
            notificationId: 'snooze-eski',
            snoozeCount: 1,
            isActive: true,
            createdAt: new Date(2026, 8, 9, 8, 1).toISOString(),
          },
        ],
      });
      mockScheduleSnooze.mockResolvedValue(snoozeScheduled);
      const view = render(<HomeScreen />);

      await act(async () => {
        press(view, '15 dakika ertele');
      });

      expect(mockScheduleMain).toHaveBeenCalledTimes(1);
      const [medicine, reminderTime, usedSettings, , nextDay] = mockScheduleMain.mock.calls[0];
      expect(medicine).toMatchObject({ id: 'm1' });
      expect(reminderTime).toMatchObject({ id: 'r1' });
      expect(usedSettings).toMatchObject({ seniorModeEnabled: true });
      expect(nextDay).toBe(true);
      expect(mockDismissNotification.mock.calls).toEqual([['snooze-eski']]);
      // İptal, yeni ertelemenin yinelemelerini de silerdi.
      expect(mockCancelNotification).not.toHaveBeenCalled();
    });

    it('gece yarısını geçen dozda ana alarm bu akşama kurulur', async () => {
      at(10, 0, 10);
      seedStore([{ time: '23:50' }], { seniorModeEnabled: true });
      mockScheduleSnooze.mockResolvedValue(snoozeScheduled);
      const view = render(<HomeScreen />);

      await act(async () => {
        press(view, '15 dakika ertele');
      });

      expect(mockScheduleMain.mock.calls[0][4]).toBe(false);
    });

    it('hızlı çift dokunuş tek erteleme kurar', async () => {
      at(9, 8, 0);
      seedStore([{ time: '08:00' }], { seniorModeEnabled: true });
      mockScheduleSnooze.mockResolvedValue(snoozeScheduled);
      const view = render(<HomeScreen />);

      await act(async () => {
        press(view, '15 dakika ertele');
        press(view, '15 dakika ertele');
      });

      expect(mockScheduleSnooze).toHaveBeenCalledTimes(1);
      expect(mockCreateSnooze).toHaveBeenCalledTimes(1);
      expect(mockShowError).not.toHaveBeenCalled();
    });

    it('birlikte ertelenen iki dozdan biri kurulamazsa ikisi de ertelenmez', async () => {
      at(9, 8, 0);
      seedStore([{ time: '08:00' }, { time: '08:00' }], { seniorModeEnabled: true });
      mockScheduleSnooze.mockResolvedValueOnce(snoozeScheduled).mockResolvedValueOnce(null);
      const view = render(<HomeScreen />);

      await act(async () => {
        press(view, '15 dakika ertele');
      });

      expect(mockCancelNotification).toHaveBeenCalledWith('snooze-n1', {
        medicineId: 'm1',
        reminderTimeId: 'r1',
      });
      expect(mockCreateSnooze).not.toHaveBeenCalled();
      expect(mockShowError).toHaveBeenCalledWith('Hata', 'Erteleme başarısız oldu.');
    });

    it('dünden kalan dozun erteleme hakkı dünün anahtarından sayılır', async () => {
      at(10, 0, 10);
      seedStore([{ time: '23:30' }], { maxSnoozeCount: 5 });
      useMedicineStore.setState({ doseSnoozeCounts: { 'r1|2026-09-09': 2 } });
      mockScheduleSnooze.mockResolvedValue(snoozeScheduled);
      const view = render(<HomeScreen />);

      press(view, 'Ertele');
      await act(async () => {
        fireEvent.press(view.getByText('5 dakika'));
      });

      expect(mockScheduleSnooze.mock.calls[0][0]).toMatchObject({
        snoozeCount: 3,
        originalScheduledTime: '2026-09-09T23:30:00',
      });
      expect(mockCreateSnooze.mock.calls[0].slice(0, 3)).toEqual([
        'm1',
        'r1',
        '2026-09-09T23:30:00',
      ]);
    });

    it('bildirim kurulamazsa kayıt yazılmaz, "ertelendi" denmez ve hata gösterilir', async () => {
      at(9, 8, 0);
      seedStore([{ time: '08:00' }]);
      mockScheduleSnooze.mockResolvedValue(null);
      const view = render(<HomeScreen />);

      press(view, 'Ertele');
      await act(async () => {
        fireEvent.press(view.getByText('10 dakika'));
      });

      expect(mockCreateSnooze).not.toHaveBeenCalled();
      expect(AccessibilityInfo.announceForAccessibility).not.toHaveBeenCalled();
      expect(mockShowError).toHaveBeenCalledWith('Hata', 'Erteleme başarısız oldu.');
    });

    it('hak bitince Ertele düğmesi kalkar ve nedeni söylenir', () => {
      at(9, 8, 0);
      seedStore([{ time: '08:00' }]);
      useMedicineStore.setState({ doseSnoozeCounts: { 'r1|2026-09-09': 3 } });
      const view = render(<HomeScreen />);

      expect(view.queryByLabelText('Ertele')).toBeNull();
      expect(view.getByText('Bu doz için erteleme hakkınız bitti.')).toBeTruthy();
      expect(mockScheduleSnooze).not.toHaveBeenCalled();
    });
  });

  describe('Kolay Mod', () => {
    it('hafta şeridi yoktur, erteleme tek dokunuşla 15 dakikadır', async () => {
      at(9, 8, 0);
      seedStore([{ time: '08:00' }], { seniorModeEnabled: true });
      mockScheduleSnooze.mockResolvedValue({
        notificationId: 'snooze-n1',
        triggerTime: new Date(2026, 8, 9, 8, 15),
      });
      const view = render(<HomeScreen />);

      expect(view.UNSAFE_queryByProps({ accessibilityRole: 'radiogroup' })).toBeNull();
      expect(view.queryByLabelText('Ertele')).toBeNull();

      await act(async () => {
        fireEvent.press(view.getByLabelText('15 dakika ertele'));
      });

      expect(mockScheduleSnooze).toHaveBeenCalledTimes(1);
      expect(mockScheduleSnooze.mock.calls[0][0]).toMatchObject({ snoozeDuration: 15 });
      expect(mockCreateSnooze).toHaveBeenCalledTimes(1);
    });

    it('"Standart moda dön" Kolay Modu ayardan kapatır', () => {
      at(9, 8, 0);
      seedStore([{ time: '08:00' }], { seniorModeEnabled: true });
      const view = render(<HomeScreen />);

      press(view, 'Standart moda dön');

      expect(mockUpdateSettings).toHaveBeenCalledWith({ seniorModeEnabled: false });
    });

    it('standart modda hafta şeridi vardır', () => {
      at(9, 8, 0);
      seedStore([{ time: '08:00' }]);
      const view = render(<HomeScreen />);

      expect(view.UNSAFE_queryByProps({ accessibilityRole: 'radiogroup' })).not.toBeNull();
      expect(view.queryByLabelText('Standart moda dön')).toBeNull();
    });
  });

  describe('uyarılar', () => {
    it('azalan ve biten stok görünür, nöbetçi eczaneye gider', () => {
      at(9, 8, 0);
      seedStore([
        {
          time: '08:00',
          medicine: { name: 'Parol', stockEnabled: true, stockCount: 2, stockUnit: 'tablet' },
        },
        { time: '09:00', medicine: { name: 'Aspirin', stockEnabled: true, stockCount: 0 } },
        { time: '10:00', medicine: { name: 'Bol', stockEnabled: true, stockCount: 80 } },
      ]);
      const view = render(<HomeScreen />);

      expect(view.getByText('Parol azalıyor')).toBeTruthy();
      expect(view.getByText('2 tablet kaldı')).toBeTruthy();
      expect(view.getByText('Aspirin bitti')).toBeTruthy();
      expect(view.queryByText(/Bol (azalıyor|bitti)/)).toBeNull();

      press(view, 'Nöbetçi eczaneler');
      expect(mockNavigate).toHaveBeenCalledWith('DutyPharmacy');
    });

    it('kaçan doz şeridi o gözü açar ve geç alım sunar', () => {
      at(9, 10, 0);
      seedStore([{ time: '08:00', medicine: { name: 'Parol' } }, { time: '13:00' }]);
      const view = render(<HomeScreen />);

      expect(view.getByText('08:00 dozu kaçtı: Parol')).toBeTruthy();
      expect(view.queryByLabelText('Geç de olsa aldım')).toBeNull();

      fireEvent.press(view.getByText('Kaçan dozu göster'));

      expect(view.queryByText('08:00 dozu kaçtı: Parol')).toBeNull();
      press(view, 'Geç de olsa aldım');
      expectTaken('r1', '2026-09-09T08:00:00', 'm1');
    });

    it('SOS düğmesi acil durum penceresini açar', () => {
      at(9, 8, 0);
      seedStore([{ time: '08:00' }]);
      const view = render(<HomeScreen />);

      expect(view.queryByText('SOS penceresi')).toBeNull();
      press(view, 'Acil durum, SOS');

      expect(view.getByText('SOS penceresi')).toBeTruthy();
    });
  });
});
