// Define __DEV__ for React Native
global.__DEV__ = true;

// Mock react-native-reanimated (Sprint 97.1: Moti entegrasyonu icin).
// Reanimated 4 resmi mock yerine minimal API surface'i saglayan bir noop mock
// kullaniyoruz — cunku babel worklet plugin test ortaminda devre disi.
jest.mock('react-native-reanimated', () => {
  const View = require('react-native').View;
  const mock = {
    __esModule: true,
    default: { View, createAnimatedComponent: (c) => c, Value: function () {} },
    View,
    createAnimatedComponent: (c) => c,
    Value: function () {},
    useSharedValue: (v) => ({ value: v }),
    useAnimatedStyle: (cb) => cb(),
    useDerivedValue: (cb) => ({ value: cb() }),
    withTiming: (v) => v,
    withSpring: (v) => v,
    withDelay: (_d, v) => v,
    withSequence: (...args) => args[args.length - 1],
    withRepeat: (v) => v,
    runOnJS: (fn) => fn,
    runOnUI: (fn) => fn,
    Easing: {
      linear: () => 0,
      ease: () => 0,
      in: () => 0,
      out: () => 0,
      inOut: () => 0,
      cubic: () => 0,
      bezier: () => 0,
    },
  };
  return mock;
});

// Mock react-native-gesture-handler (Sprint 97.1).
// Test ortaminda native gesture bridge yok; press + tap primitive'leri stub'la.
jest.mock('react-native-gesture-handler', () => {
  const View = require('react-native').View;
  const Pass = ({ children }) => children;
  return {
    __esModule: true,
    GestureHandlerRootView: View,
    PanGestureHandler: Pass,
    TapGestureHandler: Pass,
    LongPressGestureHandler: Pass,
    State: {},
    Directions: {},
    gestureHandlerRootHOC: (c) => c,
    Gesture: {
      Pan: () => ({ onUpdate: () => ({}), onEnd: () => ({}) }),
      Tap: () => ({ onEnd: () => ({}) }),
    },
    GestureDetector: Pass,
  };
});

// Mock moti (Sprint 97.1).
// Moti Reanimated worklets'e dayanir; test ortaminda worklet plugin calismaz.
// Tum Moti component'leri children'i wrap eden noop View olarak davranir.
jest.mock('moti', () => {
  const React = require('react');
  const { View } = require('react-native');
  const MotiView = React.forwardRef(({ children, style, ...rest }, ref) =>
    React.createElement(View, { ref, style, ...rest }, children)
  );
  return {
    __esModule: true,
    MotiView,
  };
});

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Mock Notifee
jest.mock('@notifee/react-native', () => ({
  createChannel: jest.fn(),
  displayNotification: jest.fn(),
  cancelNotification: jest.fn(),
  cancelAllNotifications: jest.fn(),
  createTriggerNotification: jest.fn(),
  getTriggerNotificationIds: jest.fn(() => Promise.resolve([])),
  getTriggerNotifications: jest.fn(() => Promise.resolve([])),
  cancelTriggerNotifications: jest.fn(() => Promise.resolve()),
  AndroidImportance: {
    HIGH: 4,
    DEFAULT: 3,
  },
  AndroidVisibility: {
    PUBLIC: 1,
  },
  AndroidStyle: {
    BIGTEXT: 1,
    BIGPICTURE: 2,
    INBOX: 3,
    MESSAGING: 4,
  },
  TriggerType: {
    TIMESTAMP: 0,
  },
  AlarmType: {
    SET_ALARM_CLOCK: 0,
  },
}));

// Mock Firebase Crashlytics
jest.mock('@react-native-firebase/crashlytics', () => {
  const mockInstance = {
    setUserId: jest.fn(() => Promise.resolve()),
    setAttribute: jest.fn(() => Promise.resolve()),
    setAttributes: jest.fn(() => Promise.resolve()),
    recordError: jest.fn(),
    log: jest.fn(),
    crash: jest.fn(),
  };

  return () => mockInstance;
});

// Mock react-native-haptic-feedback
jest.mock('react-native-haptic-feedback', () => ({
  trigger: jest.fn(),
}));

// Mock react-native-tts.
// Babel'in esModuleInterop davranisi: `import Tts from 'react-native-tts'` once
// `_reactNativeTts = require('react-native-tts')` der, sonra `Tts = _reactNativeTts.default`.
// Bizim mock'umuzda `_reactNativeTts.default` mockTts olmali; ayrica
// bireysel fonksiyonlara erisim de calismali (some code may do Tts.setDefaultLanguage).
jest.mock('react-native-tts', () => {
  const mock = {
    speak: jest.fn(),
    stop: jest.fn(),
    setDefaultLanguage: jest.fn(),
    setDefaultRate: jest.fn(),
    setDefaultPitch: jest.fn(),
    voices: jest.fn(() => Promise.resolve([])),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    removeAllListeners: jest.fn(),
  };
  return {
    __esModule: true,
    default: mock,
    ...mock,
  };
});

// Mock react-native-vector-icons
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

// Mock expo-secure-store
jest.mock('expo-secure-store', () => {
  const AsyncStorage =
    require('@react-native-async-storage/async-storage').default ??
    require('@react-native-async-storage/async-storage');

  return {
    getItemAsync: jest.fn(key => AsyncStorage.getItem(key)),
    setItemAsync: jest.fn((key, value) => AsyncStorage.setItem(key, value)),
    deleteItemAsync: jest.fn(key => AsyncStorage.removeItem(key)),
  };
});

jest.mock('expo-file-system', () => ({
  File: class MockFile {
    uri: string;
    type: string;

    constructor(...uris) {
      this.uri = String(uris[0] ?? 'file:///mock-file.jpg');
      this.type = 'image/jpeg';
    }

    async bytes() {
      return new Uint8Array([1, 2, 3, 4]);
    }

    async base64() {
      return 'bW9jaw==';
    }
  },
  Paths: {
    cache: { uri: 'file:///mock-cache/' },
    document: { uri: 'file:///mock-document/' },
  },
}));

jest.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///mock-document/',
  getInfoAsync: jest.fn(async uri => ({
    exists: true,
    isDirectory: false,
    uri,
  })),
  copyAsync: jest.fn(async () => undefined),
  makeDirectoryAsync: jest.fn(async () => undefined),
  deleteAsync: jest.fn(async () => undefined),
}));

// Mock react-native-html-to-pdf
jest.mock('react-native-html-to-pdf', () => ({
  generatePDF: jest.fn(() => Promise.resolve({ filePath: '/mock/path/report.pdf' })),
}));

// Mock react-native-share
jest.mock('react-native-share', () => ({
  open: jest.fn(() => Promise.resolve()),
}));

// Mock expo-local-authentication
jest.mock('expo-local-authentication', () => ({
  hasHardwareAsync: jest.fn(() => Promise.resolve(true)),
  isEnrolledAsync: jest.fn(() => Promise.resolve(true)),
  supportedAuthenticationTypesAsync: jest.fn(() => Promise.resolve([1])),
  authenticateAsync: jest.fn(() => Promise.resolve({ success: true })),
  AuthenticationType: {
    FINGERPRINT: 1,
    FACIAL_RECOGNITION: 2,
    IRIS: 3,
  },
}));

// Mock expo-crypto
jest.mock('expo-crypto', () => ({
  digestStringAsync: jest.fn(() => Promise.resolve('mock-hash')),
  getRandomBytesAsync: jest.fn(() => Promise.resolve(new Uint8Array([1, 2, 3, 4]))),
  CryptoDigestAlgorithm: {
    SHA256: 'SHA256',
    SHA512: 'SHA512',
  },
  CryptoEncoding: {
    HEX: 'hex',
    BASE64: 'base64',
  },
}));

// Mock expo-constants (Sprint 1: medicineStoreSelectors test icin gerekli)
// expo-constants Platform.OS'a erisim saglar, test ortaminda yok.
jest.mock('expo-constants', () => ({
  default: {
    platform: { ios: {}, android: {} },
    expoConfig: { name: 'ilac-hatirlatici', slug: 'ilac-hatirlatici' },
    manifest: { name: 'ilac-hatirlatici' },
  },
  expoConfig: { name: 'ilac-hatirlatici', slug: 'ilac-hatirlatici' },
  manifest: { name: 'ilac-hatirlatici' },
}));

// Mock expo-modules-core (Platform.OS test ortaminda undefined)
// medicineStoreSelectors test'inde firebase/auth'in Platform.OS'a
// erisimi icin gerekli. Test'te 'android' dondurmeli.
jest.mock('expo-modules-core', () => ({
  Platform: { OS: 'android', Version: 33 },
  CodedError: class CodedError extends Error {
    constructor(code: string, message: string) {
      super(message);
      this.code = code;
    }
  },
  NativeModulesProxy: {},
  requireNativeModule: jest.fn(() => ({})),
  EventEmitter: class {
    addListener() { return { remove: jest.fn() }; }
    removeListeners() {}
  },
}));

// Silence console warnings in tests
global.console = {
  ...console,
  warn: jest.fn(),
  error: jest.fn(),
};

// react-native-safe-area-context native module; jsdom ortaminda yuklenmez
jest.mock('react-native-safe-area-context', () => {
  const React = require('react');
  const SafeAreaView = ({ children, ...props }) =>
    React.createElement('View', props, children);
  return {
    SafeAreaView,
    SafeAreaProvider: ({ children }) => children,
    SafeAreaInsetsContext: {
      Consumer: ({ children }) => children({ insets: { top: 0, bottom: 0, left: 0, right: 0 } }),
      Provider: ({ children }) => children,
    },
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
    useSafeAreaFrame: () => ({ x: 0, y: 0, width: 390, height: 844 }),
  };
});

// react-native-screens native bridge (stack navigator tarafindan kullanilir)
jest.mock('react-native-screens', () => {
  const actual = jest.requireActual('react-native-screens');
  return {
    ...actual,
    enableScreens: jest.fn(),
  };
});

// Sprint 103.2: expo-font mock — Jest'te font binary (woff2) yok, useFonts true döner.
// useAppFonts hook'u bu mock'a bağlı; aksi halde require() undefined döner ve test crash eder.
jest.mock('expo-font', () => ({
  useFonts: jest.fn(() => [true, null]),
}));

// Mock react-native-sound
jest.mock('react-native-sound', () => {
  class SoundMock {
    static setCategory = jest.fn();
    static MAIN_BUNDLE = '';
    constructor(_filename, _basePath, onError) {
      if (onError) onError(null);
    }
    setVolume = jest.fn();
    setNumberOfLoops = jest.fn();
    play = jest.fn(cb => {
      if (cb) cb(true);
    });
    stop = jest.fn(cb => {
      if (cb) cb();
    });
    release = jest.fn();
  }
  return SoundMock;
});

// Mock expo-clipboard
jest.mock('expo-clipboard', () => ({
  setStringAsync: jest.fn().mockResolvedValue(true),
  getStringAsync: jest.fn().mockResolvedValue(''),
  hasStringAsync: jest.fn().mockResolvedValue(true),
}));

// Mock react-native-inappbrowser-reborn
jest.mock('react-native-inappbrowser-reborn', () => ({
  InAppBrowser: {
    isAvailable: jest.fn().mockResolvedValue(true),
    open: jest.fn().mockResolvedValue({ type: 'dismiss' }),
    close: jest.fn(),
  },
}));

// Mock expo-image-picker
jest.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  requestMediaLibraryPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
  launchCameraAsync: jest.fn().mockResolvedValue({ canceled: true, assets: [] }),
  launchImageLibraryAsync: jest.fn().mockResolvedValue({ canceled: true, assets: [] }),
}));

// Mock expo-file-system
jest.mock('expo-file-system', () => ({
  File: jest.fn(),
  getInfoAsync: jest.fn().mockResolvedValue({ exists: true, size: 1000 }),
  readAsStringAsync: jest.fn().mockResolvedValue(''),
}));


