/* global jest, module */
// @react-native-firebase/app-check icin jest mock'u (native modul yok).
// Kok `__mocks__` dizini node_modules paketlerini otomatik taklit eder.
const mockProvider = { configure: jest.fn() };

const mockInstance = {
  newReactNativeFirebaseAppCheckProvider: jest.fn(() => mockProvider),
  initializeAppCheck: jest.fn(() => Promise.resolve()),
  getToken: jest.fn(() => Promise.resolve({ token: 'mock' })),
};

const rnfbAppCheck = jest.fn(() => mockInstance);

module.exports = {
  __esModule: true,
  default: rnfbAppCheck,
  __mockInstance: mockInstance,
  __mockProvider: mockProvider,
};
