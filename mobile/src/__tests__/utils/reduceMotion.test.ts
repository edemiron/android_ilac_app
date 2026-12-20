/**
 * reduceMotion — sistem "hareketi azalt" tercihi ve LayoutAnimation sarmalayicisi.
 * Modul durumu (cache/initialized) testler arasi sizmasin diye jest.isolateModules kullanilir.
 */

type Listener = (v: boolean) => void;

interface Harness {
  mod: typeof import('../../utils/reduceMotion');
  configureNext: jest.Mock;
  isReduceMotionEnabled: jest.Mock;
  addEventListener: jest.Mock;
  emit: Listener;
}

function load(initial: boolean | 'reject'): Harness {
  let listener: Listener = () => {};
  const configureNext = jest.fn();
  const isReduceMotionEnabled = jest.fn(() =>
    initial === 'reject' ? Promise.reject(new Error('boom')) : Promise.resolve(initial)
  );
  const addEventListener = jest.fn((_event: string, cb: Listener) => {
    listener = cb;
    return { remove: jest.fn() };
  });
  let mod!: typeof import('../../utils/reduceMotion');
  jest.isolateModules(() => {
    jest.doMock('react-native', () => ({
      AccessibilityInfo: { isReduceMotionEnabled, addEventListener },
      LayoutAnimation: { configureNext, Presets: { easeInEaseOut: { duration: 1 } } },
    }));
    mod = require('../../utils/reduceMotion');
  });
  return { mod, configureNext, isReduceMotionEnabled, addEventListener, emit: v => listener(v) };
}

const flush = () => new Promise<void>(resolve => setTimeout(resolve, 0));

describe('reduceMotion', () => {
  afterEach(() => {
    jest.dontMock('react-native');
  });

  it('hareketi azalt kapaliyken configureNext cagrilir (varsayilan preset)', async () => {
    const h = load(false);
    h.mod.configureLayoutAnimation();
    await flush();
    h.mod.configureLayoutAnimation();
    expect(h.configureNext).toHaveBeenCalledWith({ duration: 1 });
  });

  it('verilen yapilandirmayi configureNext e iletir', () => {
    const h = load(false);
    const cfg = { duration: 300 };
    h.mod.configureLayoutAnimation(cfg);
    expect(h.configureNext).toHaveBeenCalledWith(cfg);
  });

  it('hareketi azalt aciksa promise cozulduktan sonra configureNext CAGRILMAZ', async () => {
    const h = load(true);
    h.mod.configureLayoutAnimation();
    await flush();
    h.configureNext.mockClear();
    h.mod.configureLayoutAnimation();
    expect(h.configureNext).not.toHaveBeenCalled();
    expect(h.mod.isReduceMotionEnabledSync()).toBe(true);
  });

  it('reduceMotionChanged dinleyicisi onbellegi gunceller', async () => {
    const h = load(false);
    h.mod.initReduceMotion();
    await flush();
    expect(h.mod.isReduceMotionEnabledSync()).toBe(false);

    h.emit(true);
    expect(h.mod.isReduceMotionEnabledSync()).toBe(true);
    h.mod.configureLayoutAnimation();
    expect(h.configureNext).not.toHaveBeenCalled();

    h.emit(false);
    expect(h.mod.isReduceMotionEnabledSync()).toBe(false);
  });

  it('initReduceMotion idempotenttir: okuma ve abonelik yalniz bir kez', () => {
    const h = load(false);
    h.mod.initReduceMotion();
    h.mod.initReduceMotion();
    h.mod.isReduceMotionEnabledSync();
    expect(h.isReduceMotionEnabled).toHaveBeenCalledTimes(1);
    expect(h.addEventListener).toHaveBeenCalledTimes(1);
    expect(h.addEventListener).toHaveBeenCalledWith('reduceMotionChanged', expect.any(Function));
  });

  it('okuma reddedilirse varsayilan false kalir ve animasyon calisir', async () => {
    const h = load('reject');
    h.mod.initReduceMotion();
    await flush();
    expect(h.mod.isReduceMotionEnabledSync()).toBe(false);
    h.mod.configureLayoutAnimation();
    expect(h.configureNext).toHaveBeenCalled();
  });

  it('AccessibilityInfo/LayoutAnimation olmayan ortamda (mock) atmaz', () => {
    let mod!: typeof import('../../utils/reduceMotion');
    jest.isolateModules(() => {
      jest.doMock('react-native', () => ({}));
      mod = require('../../utils/reduceMotion');
    });
    expect(() => mod.configureLayoutAnimation()).not.toThrow();
    expect(mod.isReduceMotionEnabledSync()).toBe(false);
  });
});
