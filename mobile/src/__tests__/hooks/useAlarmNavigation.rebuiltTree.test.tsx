/**
 * Alarm çalarken React ağacı yeniden kurulursa ne olur?
 *
 * Yazı boyutu değişince Android `MainActivity`yi yeniden kurar: süreç yaşar, React ağacı sökülüp
 * sıfırdan bağlanır. Alarmı geri getiren tek şey Activity intent'inde kalan alarm bağlantısıydı:
 * uygulamaya simgesinden dönülünce o bağlantı yoktur ve çalan alarm kapanıyordu; öndeyken ise
 * bağlantı durduğu için ertelenmiş alarm geri açılıyordu.
 *
 * Gezinme, yönlendirme kuralları ve kayıt gerçek; yalnız store ve native kapanış taklit.
 */
import React, { useEffect } from 'react';

const mockBackListeners: Array<() => boolean | null | undefined> = [];
jest.mock('react-native', () => ({
  __esModule: true,
  Text: 'Text',
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s },
  Platform: { OS: 'android', select: (o: Record<string, unknown>) => o.android ?? o.default },
  I18nManager: { getConstants: () => ({ isRTL: false }) },
  BackHandler: {
    addEventListener: (_event: string, listener: () => boolean) => {
      mockBackListeners.push(listener);
      return { remove: () => mockBackListeners.splice(mockBackListeners.indexOf(listener), 1) };
    },
  },
  Linking: {
    getInitialURL: () => Promise.resolve(null),
    addEventListener: () => ({ remove: () => undefined }),
  },
  Animated: {},
}));
const mockEndRejected = jest.fn((..._args: unknown[]) => Promise.resolve());
jest.mock('../../utils/notifications/rejectedAlarm', () => ({
  endRejectedAlarm: (...args: unknown[]) => mockEndRejected(...args),
}));
const mockState = {
  medicineLogs: [] as object[],
  snoozes: [] as object[],
  getMedicineById: (id: string) => ({ id, name: 'Deneme', dosage: '1 tablet' }),
  getReminderTimesForMedicine: (medicineId: string) => [
    { id: 'r1', medicineId, time: '14:00', isEnabled: true },
    { id: 'r2', medicineId, time: '14:00', isEnabled: true },
  ],
  setAlarmActive: jest.fn(),
  deactivateSnooze: jest.fn(),
};
jest.mock('../../stores/medicineStore', () => ({
  useMedicineStore: { getState: () => mockState },
}));

import {
  BaseNavigationContainer,
  CommonActions,
  createNavigationContainerRef,
  createNavigatorFactory,
  StackRouter,
  useNavigationBuilder,
} from '@react-navigation/native';
import { act, render } from '@testing-library/react-native';

import { useAlarmNavigation } from '../../hooks/useAlarmNavigation';
import { useOpenAlarmRecord } from '../../screens/AlarmScreen/hooks/useOpenAlarmRecord';
import { isClosedAlarmUrl } from '../../utils/alarmNavigation';
import { __resetAlarmDedupForTests } from '../../utils/notifications/alarmDedup';

const RING_AT = new Date(2026, 11, 30, 14, 0, 0);
const MAIN_RING = {
  medicineId: 'm1',
  reminderTimeId: 'r1',
  scheduledTime: String(RING_AT.getTime()),
};
/** `AlarmReceiver`ın Activity intent'ine koyduğu bağlantı. */
const urlOf = (ring: typeof MAIN_RING, isSnooze = 'false') =>
  `ilachatirlatici://alarm?medicineId=${ring.medicineId}&reminderTimeId=${ring.reminderTimeId}` +
  `&scheduledTime=${ring.scheduledTime}&isSnooze=${isSnooze}`;

function TestStackNavigator(props: any) {
  const { state, descriptors, NavigationContent } = useNavigationBuilder(StackRouter, props);
  return (
    <NavigationContent>
      {state.routes.map(route => (
        <React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>
      ))}
    </NavigationContent>
  );
}
const Stack = (createNavigatorFactory(TestStackNavigator) as any)();

let alarmMounts = 0;
function MainScreen() {
  return null;
}
function AlarmScreen() {
  useOpenAlarmRecord();
  useEffect(() => {
    alarmMounts += 1;
  }, []);
  return null;
}

/** Bildirimden arka planda yanıtlanan çalmalar (`index.ts` → `markAlarmHandled`). */
let isHandledInBackground = false;
let navigation = createNavigationContainerRef<any>();
let handleIncomingAlarm: ReturnType<typeof useAlarmNavigation>['handleIncomingAlarm'];

function TestApp({ intentUrl }: { intentUrl: string | null }) {
  const alarm = useAlarmNavigation({
    isNavigationReady: () => navigation.isReady(),
    isAlarmScreenOpenFor: (medicineId, reminderTimeId) => {
      const route = navigation.getCurrentRoute() as { name: string; params?: any } | undefined;
      return (
        route?.name === 'Alarm' &&
        route.params?.medicineId === medicineId &&
        route.params?.reminderTimeId === reminderTimeId
      );
    },
    isAlarmAlreadyHandled: () => isHandledInBackground,
    navigateToAlarmScreen: params => navigation.navigate('Alarm', params),
    cancelMedicineNotifications: jest.fn(),
  });
  handleIncomingAlarm = alarm.handleIncomingAlarm;

  // React Navigation intent'teki bağlantıyla alarm ekranını bizim kapımıza uğramadan açar.
  const opensFromLink = !!intentUrl && !isClosedAlarmUrl(intentUrl);
  const params = opensFromLink
    ? Object.fromEntries(new URLSearchParams(intentUrl.split('?')[1]))
    : {};
  return (
    <BaseNavigationContainer
      ref={navigation}
      initialState={{ routes: [opensFromLink ? { name: 'Alarm', params } : { name: 'Main' }] }}
    >
      <Stack.Navigator>
        <Stack.Screen name="Main" component={MainScreen} />
        <Stack.Screen name="Alarm" component={AlarmScreen} />
      </Stack.Navigator>
    </BaseNavigationContainer>
  );
}

const settle = () => act(async () => jest.advanceTimersByTimeAsync(50));
let view: ReturnType<typeof render> | null = null;
/** Activity (yeniden) kuruldu: önceki ağaç sökülür, süreç ve modül durumu yaşar. */
async function buildTree(intentUrl: string | null = null) {
  view?.unmount();
  navigation = createNavigationContainerRef<any>();
  view = render(<TestApp intentUrl={intentUrl} />);
  await settle();
}
async function ring(data: Parameters<typeof handleIncomingAlarm>[0]) {
  await act(async () => handleIncomingAlarm(data));
}
/** `closeAlarmScreen`: al, atla, ertele ve başka yerden çözülen doz hep buradan kapanır. */
const closeAlarmScreen = () =>
  act(async () =>
    navigation.dispatch(CommonActions.reset({ index: 0, routes: [{ name: 'Main' }] }))
  );
/** Dinleyiciler sondan başa sorulur; hiçbiri üstlenmezse Android Activity'yi bitirir, ağaç sökülür. */
const pressBack = () =>
  act(async () => {
    const isHandled = [...mockBackListeners].reverse().some(listener => listener());
    if (isHandled) return;
    if (navigation.canGoBack()) navigation.goBack();
    else view?.unmount();
  });
const alarmRoutes = () =>
  (navigation.getRootState()?.routes ?? []).filter((r: { name: string }) => r.name === 'Alarm');

beforeEach(async () => {
  jest.useFakeTimers({ now: RING_AT.getTime() + 2_000 });
  mockBackListeners.length = 0;
  __resetAlarmDedupForTests();
  mockEndRejected.mockClear();
  mockState.medicineLogs = [];
  mockState.snoozes = [];
  isHandledInBackground = false;
  await buildTree();
  alarmMounts = 0;
});
afterEach(() => {
  view?.unmount();
  view = null;
  jest.useRealTimers();
});

describe('alarm ekranı açıkken ağaç yeniden kurulur', () => {
  it('uygulamaya simgesinden dönülünce alarm geri gelir', async () => {
    await ring(MAIN_RING);
    expect(alarmRoutes()).toHaveLength(1);

    await buildTree();

    expect(alarmRoutes()).toHaveLength(1);
    expect(alarmRoutes()[0].params).toMatchObject(MAIN_RING);
    expect(alarmMounts).toBe(2);
  });

  it('erteleme alarmı türü, kimliği ve erteleme sayısıyla geri gelir', async () => {
    const snoozeRing = {
      ...MAIN_RING,
      isSnooze: 'true',
      snoozeId: 's1',
      snoozeCount: '2',
      originalScheduledTime: '2026-12-30T13:50:00',
    };
    await ring(snoozeRing);

    await buildTree();

    expect(alarmRoutes()[0]?.params).toMatchObject({
      isSnooze: true,
      snoozeId: 's1',
      snoozeCount: 2,
      originalScheduledTime: '2026-12-30T13:50:00',
    });
  });

  it('art arda iki kez kurulursa da geri gelir', async () => {
    await ring(MAIN_RING);
    view?.unmount();
    view = render(<TestApp intentUrl={null} />);

    await buildTree();

    expect(alarmRoutes()).toHaveLength(1);
  });

  it('bağlantı da aynı alarmı açarsa ekran bir kez kurulur', async () => {
    await ring(MAIN_RING);

    await buildTree(urlOf(MAIN_RING));

    expect(alarmRoutes()).toHaveLength(1);
    expect(alarmMounts).toBe(2);
  });

  it('o sırada çalan başka doz öne geçer, iki alarm ekranı üst üste binmez', async () => {
    await ring(MAIN_RING);

    await buildTree();
    await ring({ ...MAIN_RING, reminderTimeId: 'r2' });

    expect(alarmRoutes()).toHaveLength(1);
    expect(alarmRoutes()[0].params).toMatchObject({ reminderTimeId: 'r2' });

    await buildTree();
    expect(alarmRoutes()[0]?.params).toMatchObject({ reminderTimeId: 'r2' });
  });
});

describe('çözülmüş alarm yeniden kurulan ağaçta geri gelmez', () => {
  it.each([
    ['simgesinden dönüş', null],
    ['intent`te kalan bağlantı', urlOf(MAIN_RING)],
  ])('kapatılan alarm: %s', async (_name, intentUrl) => {
    await ring(MAIN_RING);
    await closeAlarmScreen();

    await buildTree(intentUrl);

    expect(alarmRoutes()).toHaveLength(0);
  });

  it('geri tuşuyla kapatılan alarm', async () => {
    await ring(MAIN_RING);
    await pressBack();

    await buildTree(urlOf(MAIN_RING));

    expect(alarmRoutes()).toHaveLength(0);
  });

  // Bağlantının açtığı alarmın altında ekran yoktur: geri tuşu ekranı değil uygulamayı kapatır.
  it('geri tuşuyla uygulamadan çıkılan alarm', async () => {
    await buildTree(urlOf(MAIN_RING));
    expect(navigation.canGoBack()).toBe(false);
    await pressBack();

    await buildTree();

    expect(alarmRoutes()).toHaveLength(0);
  });

  it('uygulama arkadayken bildirimden yanıtlanan alarm', async () => {
    await ring(MAIN_RING);
    isHandledInBackground = true;

    await buildTree();

    expect(alarmRoutes()).toHaveLength(0);
    // Kilit ekranı penceresi açık kalmasın.
    expect(mockEndRejected).toHaveBeenCalled();
  });

  it('kaydı başka yerden yazılan doz', async () => {
    await ring(MAIN_RING);
    mockState.medicineLogs = [
      {
        medicineId: 'm1',
        reminderTimeId: 'r1',
        scheduledTime: '2026-12-30T14:00:00',
        status: 'taken',
      },
    ];

    await buildTree();

    expect(alarmRoutes()).toHaveLength(0);
  });
});

it('ertelenen dozun yeni çalması, önceki çalma kapatılmış olsa da bağlantıdan açılır', async () => {
  await ring(MAIN_RING);
  await closeAlarmScreen();

  const snoozeRing = {
    ...MAIN_RING,
    scheduledTime: String(RING_AT.getTime() + 5 * 60_000),
  };
  jest.setSystemTime(RING_AT.getTime() + 5 * 60_000 + 500);
  await buildTree(urlOf(snoozeRing, 'true'));

  expect(alarmRoutes()).toHaveLength(1);
});
