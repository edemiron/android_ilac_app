/* global __dirname, Buffer, setImmediate */
/**
 * App Check istemci kurulumu (IZLEME modu, zorunlu degil).
 *
 * Sozlesme:
 *  - Android'de RNFB native saglayici + JS SDK'ya CustomProvider koprusu.
 *  - Hicbir hata (native modul yok, initializeAppCheck/getToken reddi) acilisa
 *    sizmaz; yalniz loglanir.
 *  - Sunucuda enforceAppCheck ACILMAZ; iki AI callable yalniz `[appCheck]`
 *    isareti loglar ve uid icermez.
 */

import fs from 'fs';
import path from 'path';
import { Platform } from 'react-native';
import { initializeAppCheck as mockJsInitializeAppCheck } from 'firebase/app-check';
import type { FirebaseApp } from 'firebase/app';

import { initializeFirebaseAppCheck, jwtExpMs } from '../../config/appCheck';

// RNFB mock'u: mobile/__mocks__/@react-native-firebase/app-check.js (otomatik).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const rnfbModule: any = require('@react-native-firebase/app-check');
const rnfbAppCheck = rnfbModule.default as jest.Mock;
const rnfbInstance = rnfbModule.__mockInstance;
const rnfbProvider = rnfbModule.__mockProvider;

const mockCustomProviderOptions: Array<{
  getToken: () => Promise<{ token: string; expireTimeMillis: number }>;
}> = [];

jest.mock('firebase/app-check', () => ({
  initializeAppCheck: jest.fn(),
  ReCaptchaEnterpriseProvider: jest.fn(),
  CustomProvider: jest.fn().mockImplementation(options => {
    mockCustomProviderOptions.push(options);
    return { options };
  }),
}));

const mockLogWarn = jest.fn();
jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: (...args: unknown[]) => mockLogWarn(...args),
    error: jest.fn(),
  }),
}));

jest.mock('react-native', () => ({
  Platform: { OS: 'android' },
}));

const fakeApp = { name: '[DEFAULT]' } as unknown as FirebaseApp;

const flush = () => new Promise<void>(resolve => setImmediate(resolve));

function b64url(value: object): string {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function makeJwt(payload: object): string {
  return `${b64url({ alg: 'RS256', typ: 'JWT' })}.${b64url(payload)}.sig`;
}

const originalOS = Platform.OS;

function setOS(os: string) {
  (Platform as { OS: string }).OS = os;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockCustomProviderOptions.length = 0;
  rnfbAppCheck.mockImplementation(() => rnfbInstance);
  rnfbInstance.newReactNativeFirebaseAppCheckProvider.mockImplementation(() => rnfbProvider);
  rnfbInstance.initializeAppCheck.mockImplementation(() => Promise.resolve());
  rnfbInstance.getToken.mockImplementation(() => Promise.resolve({ token: 'mock' }));
});

afterEach(() => {
  setOS(originalOS);
});

describe('jwtExpMs', () => {
  it('gecerli JWT icin exp * 1000 doner', () => {
    expect(jwtExpMs(makeJwt({ exp: 1_900_000_000, sub: 'x' }))).toBe(1_900_000_000_000);
  });

  it('base64url (- ve _) karakterli payload da cozulur', () => {
    const jwt = makeJwt({ exp: 1_800_000_000, note: '???>>>~~~' });
    expect(jwt.split('.')[1]).toMatch(/[-_]/);
    expect(jwtExpMs(jwt)).toBe(1_800_000_000_000);
  });

  it.each([
    ['bos string', ''],
    ['nokta yok', 'abc'],
    ['payload JSON degil', `a.${Buffer.from('not json').toString('base64url')}.c`],
    ['payload base64 degil', 'a.%%%.c'],
    ['exp yok', makeJwt({ sub: 'x' })],
    ['exp string', makeJwt({ exp: '1900000000' })],
    ['exp null', makeJwt({ exp: null })],
    ['string olmayan girdi', undefined],
    ['sayi girdi', 42],
  ])('bozuk girdide null doner: %s', (_label, input) => {
    expect(jwtExpMs(input)).toBeNull();
  });
});

describe('initializeFirebaseAppCheck (Android, izleme modu)', () => {
  beforeEach(() => setOS('android'));

  it('RNFB saglayicisini yapilandirir ve JS SDK icin CustomProvider koprusu kurar', async () => {
    expect(() => initializeFirebaseAppCheck(fakeApp)).not.toThrow();
    await flush();

    expect(mockLogWarn).not.toHaveBeenCalled();
    // __DEV__ true -> debug provider; debugToken env'den (yoksa undefined).
    expect(rnfbProvider.configure).toHaveBeenCalledWith({
      android: expect.objectContaining({ provider: 'debug' }),
    });
    expect(rnfbInstance.initializeAppCheck).toHaveBeenCalledWith({
      provider: rnfbProvider,
      isTokenAutoRefreshEnabled: true,
    });

    expect(mockJsInitializeAppCheck).toHaveBeenCalledTimes(1);
    expect(mockJsInitializeAppCheck).toHaveBeenCalledWith(
      fakeApp,
      expect.objectContaining({ isTokenAutoRefreshEnabled: true })
    );
    expect(mockCustomProviderOptions).toHaveLength(1);
  });

  describe('debug token (EXPO_PUBLIC_APPCHECK_DEBUG_TOKEN)', () => {
    const originalToken = process.env.EXPO_PUBLIC_APPCHECK_DEBUG_TOKEN;

    afterEach(() => {
      if (originalToken === undefined) {
        delete process.env.EXPO_PUBLIC_APPCHECK_DEBUG_TOKEN;
      } else {
        process.env.EXPO_PUBLIC_APPCHECK_DEBUG_TOKEN = originalToken;
      }
    });

    /** Modulu env degeri ayarlanmis taze bir kayit defterinde yukleyip kurulumu calistirir. */
    async function configureWithEnv(value: string | undefined) {
      if (value === undefined) {
        delete process.env.EXPO_PUBLIC_APPCHECK_DEBUG_TOKEN;
      } else {
        process.env.EXPO_PUBLIC_APPCHECK_DEBUG_TOKEN = value;
      }
      let isolatedProvider: { configure: jest.Mock } | undefined;
      jest.isolateModules(() => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        isolatedProvider = (require('@react-native-firebase/app-check') as any).__mockProvider;
        const isolated = require('../../config/appCheck') as typeof import('../../config/appCheck');
        isolated.initializeFirebaseAppCheck(fakeApp);
      });
      await flush();
      return isolatedProvider as { configure: jest.Mock };
    }

    it("env bos string ('.env.example' kopyalandiginda) ise debugToken undefined gecer", async () => {
      // Bos string RNFB native tarafinda null sayilmaz; DebugAppCheckProvider bos
      // secret ile kurulur ve her token takasi basarisiz olur.
      const provider = await configureWithEnv('');
      expect(provider.configure).toHaveBeenCalledWith({
        android: { provider: 'debug', debugToken: undefined },
      });
    });

    it('env tanimsizsa debugToken undefined gecer', async () => {
      const provider = await configureWithEnv(undefined);
      expect(provider.configure).toHaveBeenCalledWith({
        android: { provider: 'debug', debugToken: undefined },
      });
    });

    it('env dolu ise debugToken aynen gecer', async () => {
      const provider = await configureWithEnv('11111111-2222-3333-4444-555555555555');
      expect(provider.configure).toHaveBeenCalledWith({
        android: { provider: 'debug', debugToken: '11111111-2222-3333-4444-555555555555' },
      });
    });
  });

  it("kopru native token'i JWT exp'i ile dondurur; opak token icin 5 dk varsayilan", async () => {
    initializeFirebaseAppCheck(fakeApp);
    await flush();
    const { getToken } = mockCustomProviderOptions[0];

    const jwt = makeJwt({ exp: 1_900_000_000 });
    rnfbInstance.getToken.mockResolvedValueOnce({ token: jwt });
    await expect(getToken()).resolves.toEqual({ token: jwt, expireTimeMillis: 1_900_000_000_000 });
    expect(rnfbInstance.getToken).toHaveBeenCalledWith(false);

    const before = Date.now();
    const opaque = await getToken(); // mock: { token: 'mock' }
    expect(opaque.token).toBe('mock');
    expect(opaque.expireTimeMillis).toBeGreaterThanOrEqual(before + 5 * 60 * 1000);
    expect(opaque.expireTimeMillis).toBeLessThanOrEqual(Date.now() + 5 * 60 * 1000);
  });

  it('native bos token dondururse kopru reddeder (JS SDK tokensiz devam eder)', async () => {
    initializeFirebaseAppCheck(fakeApp);
    await flush();
    rnfbInstance.getToken.mockResolvedValueOnce({ token: '' });
    await expect(mockCustomProviderOptions[0].getToken()).rejects.toThrow();
  });

  it('RNFB initializeAppCheck reddederse firlatmaz ve JS kopruyu kurmaz', async () => {
    rnfbInstance.initializeAppCheck.mockRejectedValueOnce(new Error('play integrity yok'));
    expect(() => initializeFirebaseAppCheck(fakeApp)).not.toThrow();
    await flush();
    expect(mockJsInitializeAppCheck).not.toHaveBeenCalled();
    expect(mockLogWarn).toHaveBeenCalled(); // yalniz loglandi
  });

  it('RNFB native modulu yoksa (cagri senkron firlatirsa) acilis etkilenmez', async () => {
    rnfbAppCheck.mockImplementation(() => {
      throw new Error('Native module RNFBAppCheckModule not found');
    });
    expect(() => initializeFirebaseAppCheck(fakeApp)).not.toThrow();
    await flush();
    expect(mockJsInitializeAppCheck).not.toHaveBeenCalled();
    expect(mockLogWarn).toHaveBeenCalled(); // yalniz loglandi
  });

  it('JS SDK initializeAppCheck firlatirsa da firlatmaz', async () => {
    (mockJsInitializeAppCheck as jest.Mock).mockImplementationOnce(() => {
      throw new Error('js sdk');
    });
    expect(() => initializeFirebaseAppCheck(fakeApp)).not.toThrow();
    await flush();
  });

  it('baslatma senkron donus yapar (native init beklenmez)', () => {
    let resolveInit: () => void = () => undefined;
    rnfbInstance.initializeAppCheck.mockImplementationOnce(
      () => new Promise<void>(resolve => (resolveInit = resolve))
    );
    const result = initializeFirebaseAppCheck(fakeApp);
    expect(result).toBeUndefined();
    resolveInit();
  });
});

describe('initializeFirebaseAppCheck (diger platformlar)', () => {
  it('Android disinda RNFB cagrilmaz', async () => {
    setOS('ios');
    initializeFirebaseAppCheck(fakeApp);
    await flush();
    expect(rnfbAppCheck).not.toHaveBeenCalled();
    expect(mockJsInitializeAppCheck).not.toHaveBeenCalled();
  });

  it('web dalinda site key yoksa hicbir sey yapmaz ve firlatmaz', async () => {
    setOS('web');
    expect(() => initializeFirebaseAppCheck(fakeApp)).not.toThrow();
    await flush();
    expect(rnfbAppCheck).not.toHaveBeenCalled();
  });
});

describe('sunucu: App Check izleme logu (zorunlu degil)', () => {
  const code = fs.readFileSync(
    path.join(__dirname, '..', '..', '..', '..', 'server', 'functions', 'index.js'),
    'utf8'
  );

  it('enforceAppCheck acilmamis', () => {
    expect(code).not.toMatch(/enforceAppCheck:\s*true/);
  });

  it.each(['geminiSearch', 'geminiGenerate'])(
    '%s kota kontrolunden once [appCheck] logu yazar ve uid icermez',
    name => {
      const start = code.indexOf(`exports.${name}`);
      expect(start).toBeGreaterThan(-1);
      const rest = code.slice(start + 1);
      const next = rest.search(/\nexports\./);
      const body = next === -1 ? rest : rest.slice(0, next);

      const log = /console\.log\('\[appCheck\]',\s*JSON\.stringify\(([\s\S]*?)\)\);/.exec(body);
      expect(log).not.toBeNull();
      expect(log?.[1]).toContain(`fn: '${name}'`);
      expect(log?.[1]).toContain('Boolean(request.app)');
      expect(log?.[1]).not.toMatch(/uid|auth/i);
      expect(body.indexOf('[appCheck]')).toBeLessThan(body.indexOf('enforceAiQuota('));
    }
  );
});
