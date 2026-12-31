/**
 * "İlaç ekle" formu açıkken React ağacı yeniden kurulursa ne olur?
 *
 * Yazı boyutu değişince Android `MainActivity`yi yeniden kurar: süreç yaşar, React ağacı ve gezinme
 * durumu gider. Yarım kalan form siliniyor, uygulama Bugün'e dönüyordu.
 *
 * Gezinme, form kancası ve kayıt gerçek; yalnız store, bağlamlar ve kaydetme taklit.
 */
import React from 'react';

jest.mock('react-native', () => ({
  __esModule: true,
  Text: 'Text',
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s },
  Platform: { OS: 'android', select: (o: Record<string, unknown>) => o.android ?? o.default },
  I18nManager: { getConstants: () => ({ isRTL: false }) },
  BackHandler: { addEventListener: () => ({ remove: () => undefined }) },
  Linking: {
    getInitialURL: () => Promise.resolve(null),
    addEventListener: () => ({ remove: () => undefined }),
  },
  Animated: {},
}));
const mockExisting = { id: 'm1', name: 'Kayıtlı ilaç', dosage: '1 tablet', frequency: 1 };
jest.mock('../../stores/medicineStore', () => ({
  useMedicineStore: () => ({
    getMedicineById: (id: string) => (id === 'm1' ? mockExisting : undefined),
    settings: { wakeUpTime: '08:00', sleepTime: '23:00' },
    getNextAvailableColor: () => '#4F46E5',
    medicines: [],
  }),
}));
jest.mock('../../contexts/ThemeContext', () => ({
  useTheme: () => ({ colors: {}, isDark: false }),
}));
jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ t: (key: string) => key, language: 'tr' }),
}));
jest.mock('../../contexts/AlertContext', () => ({ useAlert: () => ({ showAlert: jest.fn() }) }));
jest.mock('../../components/addMedicine/MedicineAddedCelebrationModal', () => ({}));
jest.mock('../../services/consentPrompt', () => ({ requestConsent: jest.fn() }));
jest.mock('../../services/aiMedicineService', () => ({ recognizeMedicineBoxPhotoAI: jest.fn() }));
jest.mock('../../utils/imageCapture', () => ({
  captureImageForAI: jest.fn(),
  captureFailureMessage: jest.fn(),
}));
const mockAutocomplete = jest.fn((..._args: unknown[]) => Promise.resolve([]));
jest.mock('../../services/globalMedicineService', () => ({
  autocomplete: (...args: unknown[]) => mockAutocomplete(...args),
}));
jest.mock('../../hooks/useMedicinePersistence', () => {
  const { useNavigation } = jest.requireActual('@react-navigation/native');
  return {
    useMedicinePersistence: ({ onSaveSuccess }: { onSaveSuccess: (data: object) => void }) => {
      const navigation = useNavigation();
      return {
        handleSave: async () => onSaveSuccess({ medicineName: 'x' }),
        handleScanBarcode: jest.fn(),
        handleCancel: () => navigation.goBack(),
      };
    },
  };
});

import {
  BaseNavigationContainer,
  createNavigationContainerRef,
  createNavigatorFactory,
  StackRouter,
  TabRouter,
  useNavigationBuilder,
} from '@react-navigation/native';
import { act, render } from '@testing-library/react-native';

import { useAddMedicine } from '../../hooks/useAddMedicine';
import { useOpenMedicineFormRecord } from '../../screens/AddMedicineScreen/hooks/useOpenMedicineFormRecord';
import { forgetAllMedicineForms, reopenMedicineForm } from '../../utils/openMedicineForm';

function createTestNavigator(router: any) {
  function TestNavigator(props: any) {
    const { state, descriptors, NavigationContent } = useNavigationBuilder(router, props);
    return (
      <NavigationContent>
        {state.routes.map(route => (
          <React.Fragment key={route.key}>{descriptors[route.key].render()}</React.Fragment>
        ))}
      </NavigationContent>
    );
  }
  return (createNavigatorFactory(TestNavigator) as any)();
}
const Stack = createTestNavigator(StackRouter);
const Tab = createTestNavigator(TabRouter);

let form: ReturnType<typeof useAddMedicine>;
const noForm = undefined as unknown as typeof form;
function FormScreen() {
  form = useAddMedicine();
  useOpenMedicineFormRecord({
    formState: form.formState,
    badgeText: form.prefillBadgeText,
    isSaved: form.celebrationState.visible,
  });
  return null;
}
const Empty = () => null;
// Uygulamadaki gibi alt sekmeli: açılışta odaktaki gezgin kök yığın değil, bu sekmelerdir.
const Tabs = () => (
  <Tab.Navigator>
    <Tab.Screen name="Home" component={Empty} />
    <Tab.Screen name="Settings" component={Empty} />
  </Tab.Navigator>
);

let navigation = createNavigationContainerRef<any>();
let view: ReturnType<typeof render> | null = null;
const settle = () => act(async () => jest.advanceTimersByTimeAsync(400));
/** Activity (yeniden) kuruldu: önceki ağaç sökülür, süreç ve modül durumu yaşar. */
async function buildTree(initialRoutes: object[] = [{ name: 'Main' }]) {
  view?.unmount();
  form = noForm;
  navigation = createNavigationContainerRef<any>();
  view = render(
    <BaseNavigationContainer
      ref={navigation}
      initialState={{ routes: initialRoutes as { name: string }[] }}
      onReady={() => reopenMedicineForm(navigation.current)}
    >
      <Stack.Navigator>
        <Stack.Screen name="Main" component={Tabs} />
        <Stack.Screen name="AddMedicine" component={FormScreen} />
        <Stack.Screen name="Alarm" component={Empty} />
      </Stack.Navigator>
    </BaseNavigationContainer>
  );
  await settle();
}
const open = (params: object = {}) => act(async () => navigation.navigate('AddMedicine', params));
const routeNames = () => navigation.getRootState().routes.map((r: { name: string }) => r.name);

beforeEach(async () => {
  jest.useFakeTimers();
  forgetAllMedicineForms();
  mockAutocomplete.mockClear();
  await buildTree();
});
afterEach(() => {
  view?.unmount();
  view = null;
  jest.useRealTimers();
});

describe('form açıkken ağaç yeniden kurulur', () => {
  it('yazılanlarla geri açılır', async () => {
    await open();
    await act(async () => {
      form.updateFormField('name', 'Yarım ilaç');
      form.updateFormField('stockCount', 12);
      form.handleDosageAmountChange('2');
    });

    await buildTree();

    expect(routeNames()).toEqual(['Main', 'AddMedicine']);
    expect(form.formState).toMatchObject({ name: 'Yarım ilaç', stockCount: 12, dosageAmount: '2' });
    expect(form.isEditing).toBe(false);
  });

  it('art arda iki kez kurulursa da geri açılır', async () => {
    await open();
    await act(async () => form.updateFormField('name', 'Yarım ilaç'));

    await buildTree();
    await buildTree();

    expect(routeNames()).toEqual(['Main', 'AddMedicine']);
    expect(form.formState.name).toBe('Yarım ilaç');
  });

  it('düzenlenen kayıtlı ilaç düzenleme olarak geri açılır', async () => {
    await open({ medicineId: 'm1' });
    await act(async () => form.updateFormField('name', 'Yeni ad'));

    await buildTree();

    expect(form.isEditing).toBe(true);
    expect(form.formState.name).toBe('Yeni ad');
  });

  it('barkoddan gelen adın üstüne yazılan ad korunur, kapatılan rozet geri gelmez', async () => {
    await open({ barcode: '869', prefillName: 'Taranan', prefillBadgeText: 'Otomatik' });
    await act(async () => {
      form.updateFormField('name', 'Elle düzeltilen');
      form.handleDismissBadge();
    });

    await buildTree();

    expect(form.formState).toMatchObject({ name: 'Elle düzeltilen', barcode: '869' });
    expect(form.prefillBadgeText).toBeUndefined();
    expect(form.routeParams.barcode).toBe('869');
  });

  it('geri açılınca ad önerileri kendiliğinden aranmaz', async () => {
    await open();
    await act(async () => form.updateFormField('name', 'Yarım ilaç'));
    await settle();
    mockAutocomplete.mockClear();

    await buildTree();

    expect(mockAutocomplete).not.toHaveBeenCalled();
  });

  it('alarm ekranının altına girer', async () => {
    await open();

    await buildTree([{ name: 'Alarm' }]);

    expect(routeNames()).toEqual(['Main', 'AddMedicine', 'Alarm']);
  });
});

describe('kapanan form geri gelmez', () => {
  it('vazgeçilince', async () => {
    await open();
    await act(async () => form.updateFormField('name', 'Vazgeçilen'));
    await act(async () => form.handleCancel());

    await buildTree();

    expect(routeNames()).toEqual(['Main']);
  });

  it('kaydedilince: kutlama penceresi hâlâ açıkken bile', async () => {
    await open();
    await act(async () => form.updateFormField('name', 'Kaydedilen'));
    await act(async () => form.handleSave());
    expect(form.celebrationState.visible).toBe(true);

    await buildTree();

    expect(routeNames()).toEqual(['Main']);
  });

  it('kutlama kapatılınca', async () => {
    await open();
    await act(async () => form.handleSave());
    await act(async () => form.handleDismissCelebration());

    await buildTree();

    expect(routeNames()).toEqual(['Main']);
  });

  it('oturum kapanınca', async () => {
    await open();
    view?.unmount();
    forgetAllMedicineForms();

    await buildTree();

    expect(routeNames()).toEqual(['Main']);
  });
});
