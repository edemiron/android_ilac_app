module.exports = {
  transform: {
    '^.+\\.(ts|tsx|js|jsx)$': 'babel-jest',
  },
  // ts-jest aktif: yeni test dosyalari icin `/** @jest-environment node */`
  // veya `ts-jest` config ekleyebiliriz. Babel-jest uyumsuzluk devam ederken
  // alternatif yaklasim: explicit type declaration ile test yaz (Sprint 43'te
  // kullandigimiz pattern).
  // Sprint 44.1: ts-jest eklendi (package.json), babel-jest fallback korundu.
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg|@notifee/react-native|uuid|moti|react-native-reanimated|react-native-worklets|react-native-gesture-handler)',
    // v1.8.5: `server/functions/*.js` Babel'den GECMEZ.
    // Sebep: o dosyalar saf CommonJS ve Node 20 icin yazilmis; babel-jest
    // onlari donusturunce `@babel/runtime/helpers/...` require'i uretiyor ve
    // o paket `server/functions/node_modules` altinda yok (mobil paketin
    // bagimliligi). Donusume ihtiyac da yok.
    //
    // Niye mobil jest bu dosyalara bakiyor: `server/functions` altinda
    // calisan bir test altyapisi yok ve v1.8.5'te kapatilan FCM topic
    // sizintisini korumasiz birakmak istemedim. Dogru yer server/functions
    // icinde kendi jest yapilandirmasi — Faz 4 madde 28 kapsaminda.
    // Windows'ta yol ayiricisi `\`, POSIX'te `/` — ikisini de kabul eden
    // desen. `<rootDir>/../server/functions/` yazmak Windows'ta ESLESMIYOR.
    '[\\\\/]server[\\\\/]functions[\\\\/]',
  ],
  // Sprint 87A: react-native-svg ve svg-bagli component'leri stub'la — Babel'in
  // parse edemedigi node_modules'u test ortaminda bypass et.
  // Sprint 103.2: .woff2 font binary'leri Babel parser'da syntax error verir → stub'a map et.
  moduleNameMapper: {
    '^react-native-svg$': '<rootDir>/__mocks__/react-native-svg.js',
    '\\.woff2$': '<rootDir>/__mocks__/fileMock.js',
    // K5: outbox flusher NetInfo'ya bagimli; native modul (RNCNetInfo) test
    // ortaminda yok ve paketin kendi jest mock klasoru bu surumde bulunmuyor.
    // Eslenmezse medicineStore'u import eden TUM suite'ler calisamiyor.
    '^@react-native-community/netinfo$':
      '<rootDir>/__mocks__/@react-native-community/netinfo.js',
  },
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testMatch: [
    '**/__tests__/**/*.test.(ts|tsx|js)',
    '**/__tests__/**/*.spec.(ts|tsx|js)',
    '**/*.(test|spec).(ts|tsx|js)',
  ],
  testPathIgnorePatterns: [
    '<rootDir>/node_modules/',
    '<rootDir>/src/__tests__/helpers/',
    '<rootDir>/src/__tests__/mocks/',
  ],
  testEnvironment: 'node',
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/index.ts',
  ],
  coverageThreshold: {
    global: {
      // CLAUDE.md konvansiyonu: esik = olculen - 5 puan (asagi yuvarlanmis).
      // Olcum 2026-12-19 (250 suite / 2644 test):
      //   statements 52.55, branches 41.57, functions 46.91, lines 52.88.
      // Eski esikler (%28) gercegin cok altindaydi, regresyonu yakalamiyordu.
      // Yeni test eklendikce esikleri yeniden olc ve +5 headroom ile yukselt.
      branches: 36,
      functions: 41,
      lines: 47,
      statements: 47,
    },
  },
};
