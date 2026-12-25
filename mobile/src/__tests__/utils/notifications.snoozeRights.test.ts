/* global __dirname */
import * as fs from 'fs';
import * as path from 'path';
import { buildSnoozeRights, mirrorSnoozeRights } from '../../utils/notifications/snoozeRights';

const mockSet = jest.fn().mockResolvedValue(undefined);
jest.mock('../../utils/notifications/nativeAlarm', () => ({
  setNativeSnoozeRights: (json: string) => mockSet(json),
}));

const base = {
  reminderTimes: [{ id: 'r1', time: '23:59' }],
  doseSnoozeCounts: { 'r1|2026-12-28': 2, 'silinmis|2026-12-28': 3 } as Record<string, number>,
  settings: { maxSnoozeCount: 3 },
};

function fakeStore(hydrated: boolean) {
  let state = base;
  let finish = () => {};
  let listener = (_state: typeof base, _prev: typeof base) => {};
  return {
    getState: () => state,
    subscribe: (next: typeof listener) => {
      listener = next;
      return () => {};
    },
    persist: {
      hasHydrated: () => hydrated,
      onFinishHydration: (next: () => void) => {
        finish = next;
        return () => {};
      },
    },
    finish: () => finish(),
    set: (patch: Partial<typeof base>) => {
      const prev = state;
      state = { ...state, ...patch };
      listener(state, prev);
    },
  };
}

describe('native erteleme hakki kopyasi', () => {
  beforeEach(() => mockSet.mockClear());

  it('sayaclari hatirlatmanin altinda, dozun gunuyle verir; olmayan hatirlatmayi atar', () => {
    expect(buildSnoozeRights(base)).toEqual({
      max: 3,
      reminders: { r1: { time: '23:59', used: { '2026-12-28': 2 } } },
    });
  });

  it('veri diskten yuklenmeden yazmaz, yuklenince yazar', () => {
    const store = fakeStore(false);
    mirrorSnoozeRights(store);
    store.set({ doseSnoozeCounts: {} });
    expect(mockSet).not.toHaveBeenCalled();
    store.finish();
    expect(mockSet).toHaveBeenCalledTimes(1);
  });

  it('sayac, saat ya da sinir degisince yazar; ilgisiz degisiklikte yazmaz', () => {
    const store = fakeStore(true);
    mirrorSnoozeRights(store);
    store.set({});
    expect(mockSet).not.toHaveBeenCalled();
    store.set({ doseSnoozeCounts: { 'r1|2026-12-28': 3 } });
    store.set({ settings: { maxSnoozeCount: 5 } });
    store.set({ reminderTimes: [{ id: 'r1', time: '08:00' }] });
    expect(mockSet).toHaveBeenCalledTimes(3);
    expect(JSON.parse(mockSet.mock.calls[2][0])).toEqual({
      max: 5,
      reminders: { r1: { time: '08:00', used: { '2026-12-28': 3 } } },
    });
  });
});

describe('SOZLESME: native erteleme dugmesi siniri denetler', () => {
  const read = (name: string) =>
    fs.readFileSync(
      path.join(__dirname, '../../../android/app/src/main/java/com/ilachatirlatici', name),
      'utf8'
    );

  it('hak bitince alici sesi kesmeden ve ertelemeden doner', () => {
    const source = read('AlarmActionReceiver.kt');
    const guard = source.indexOf('!SnoozeRights.canSnooze(context, reminderTimeId)');
    expect(guard).toBeGreaterThan(-1);
    expect(source.slice(guard, source.indexOf('AlarmAudioService.stop(context)'))).toContain(
      'return'
    );
  });

  it.each(['AlarmReceiver.kt', 'AlarmAudioService.kt'])(
    '%s dugmeyi yalniz hak varken ekler',
    name => {
      expect(read(name)).toMatch(
        /if \(SnoozeRights\.canSnooze\([^)]*\)\) \{\s*addAction\(0, "⏱️ 10 Dk Ertele"/
      );
    }
  );
});
