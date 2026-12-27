/**
 * Native bildirim dugmesi ([İlacı Aldım]) dozu KAYDEDER.
 * Gerekce: src/utils/notifications/nativeAlarmActions.ts dosya basi.
 */

const mockGetPending = jest.fn();
const mockClearPending = jest.fn().mockResolvedValue(true);
const mockClearProcessed = jest.fn().mockResolvedValue(true);
jest.mock('react-native', () => ({
  NativeModules: {
    AlarmModule: {
      getPendingAlarmActions: (...args: unknown[]) => mockGetPending(...args),
      clearPendingAlarmActions: (...args: unknown[]) => mockClearPending(...args),
      clearProcessedAlarmActions: (...args: unknown[]) => mockClearProcessed(...args),
    },
  },
}));

jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));

const mockEnsure = jest.fn().mockResolvedValue(0);
jest.mock('../../utils/notifications/continuity', () => ({
  ensureUpcomingAlarms: (...args: unknown[]) => mockEnsure(...args),
}));

const mockLogTaken = jest.fn();
const mockCountSnooze = jest.fn();
const mockState = {
  reminderTimes: [
    { id: 'rt-1', medicineId: 'med-1', time: '22:42', isEnabled: true },
    { id: 'rt-geceyarisi', medicineId: 'med-1', time: '23:58', isEnabled: true },
  ],
  logMedicineTaken: (...args: unknown[]) => mockLogTaken(...args),
  countDoseSnooze: (...args: unknown[]) => mockCountSnooze(...args),
};
jest.mock('../../stores/medicineStore', () => ({
  useMedicineStore: { getState: () => mockState, persist: { hasHydrated: () => true } },
  whenNotificationWorkSettled: () => Promise.resolve(),
}));

/* global __dirname */
import * as fs from 'fs';
import * as path from 'path';
import {
  applyPendingNativeAlarmActions,
  parseNativeAlarmActions,
  resolveActionScheduledTime,
} from '../../utils/notifications/nativeAlarmActions';

const pressedAt = new Date(2026, 10, 12, 22, 42, 8);
const queue = (items: unknown[]) => JSON.stringify(items);

beforeEach(() => {
  jest.clearAllMocks();
});

describe('resolveActionScheduledTime', () => {
  it('dugmeye basilan gunun planlanan saatini yerel bicimde verir', () => {
    expect(resolveActionScheduledTime({ time: '22:42' }, pressedAt)).toBe('2026-11-12T22:42:00');
  });

  it('gece yarisindan sonra basilan dugme ONCEKI gecenin dozuna yazilir', () => {
    const afterMidnight = new Date(2026, 10, 13, 0, 3, 0);
    expect(resolveActionScheduledTime({ time: '23:58' }, afterMidnight)).toBe(
      '2026-11-12T23:58:00'
    );
  });

  it('saatinden biraz ONCE basilan dugme ayni gunun dozudur', () => {
    const early = new Date(2026, 10, 12, 20, 0, 0);
    expect(resolveActionScheduledTime({ time: '22:42' }, early)).toBe('2026-11-12T22:42:00');
  });
});

describe('parseNativeAlarmActions', () => {
  it('bozuk veriyi ve eksik alanli kayitlari atar', () => {
    expect(parseNativeAlarmActions(null)).toEqual([]);
    expect(parseNativeAlarmActions('bozuk')).toEqual([]);
    expect(parseNativeAlarmActions(queue([{ action: 'take' }]))).toEqual([]);
  });
});

describe('applyPendingNativeAlarmActions', () => {
  it('kuyruktaki "take" aksiyonunu doz olarak kaydeder, SONRA kuyrugu temizler', async () => {
    mockGetPending.mockResolvedValue(
      queue([
        {
          action: 'take',
          medicineId: 'med-1',
          reminderTimeId: 'rt-1',
          timestamp: pressedAt.getTime(),
        },
      ])
    );
    const order: string[] = [];
    mockLogTaken.mockImplementation(() => order.push('log'));
    mockClearProcessed.mockImplementation(async () => {
      order.push('clear');
      return true;
    });

    const applied = await applyPendingNativeAlarmActions('test');

    expect(applied).toBe(1);
    expect(mockLogTaken).toHaveBeenCalledWith('rt-1', '2026-11-12T22:42:00', 'med-1');
    expect(order).toEqual(['log', 'clear']);
    // Doz cozumlendi: sonraki calmanin kurulu oldugu dogrulanir.
    expect(mockEnsure).toHaveBeenCalledTimes(1);
  });

  it('kuyruk bossa hicbir sey yapmaz', async () => {
    mockGetPending.mockResolvedValue('[]');

    expect(await applyPendingNativeAlarmActions('test')).toBe(0);
    expect(mockLogTaken).not.toHaveBeenCalled();
    expect(mockClearProcessed).not.toHaveBeenCalled();
  });

  it('hatirlatmasi silinmis aksiyonu kaydetmez ama kuyrukta da birakmaz', async () => {
    mockGetPending.mockResolvedValue(
      queue([
        {
          action: 'take',
          medicineId: 'med-9',
          reminderTimeId: 'rt-yok',
          timestamp: pressedAt.getTime(),
        },
      ])
    );

    expect(await applyPendingNativeAlarmActions('test')).toBe(0);
    expect(mockLogTaken).not.toHaveBeenCalled();
    expect(mockClearProcessed).toHaveBeenCalledTimes(1);
  });

  it('"snooze" aksiyonu doz kaydi yazmaz', async () => {
    mockGetPending.mockResolvedValue(
      queue([
        {
          action: 'snooze',
          medicineId: 'med-1',
          reminderTimeId: 'rt-1',
          timestamp: pressedAt.getTime(),
        },
      ])
    );

    expect(await applyPendingNativeAlarmActions('test')).toBe(0);
    expect(mockLogTaken).not.toHaveBeenCalled();
  });

  it('"10 Dk Ertele" dozun erteleme hakkindan duser; kuyruk temizlenemezse iki kez dusmez', async () => {
    mockGetPending.mockResolvedValue(
      queue([
        {
          action: 'snooze',
          medicineId: 'med-1',
          reminderTimeId: 'rt-geceyarisi',
          timestamp: new Date(2026, 10, 13, 0, 4).getTime(),
        },
      ])
    );
    mockClearProcessed.mockRejectedValueOnce(new Error('kopru yok'));

    await applyPendingNativeAlarmActions('test');
    await applyPendingNativeAlarmActions('test');

    expect(mockCountSnooze.mock.calls).toEqual([['rt-geceyarisi', '2026-11-12T23:58:00']]);
  });

  it('SOZLESME: native taraf ertelemeyi de kuyruga yazar, yalnizca "take"i degil', () => {
    const module = fs.readFileSync(
      path.join(__dirname, '../../../android/app/src/main/java/com/ilachatirlatici/AlarmModule.kt'),
      'utf8'
    );
    const body = module.slice(
      module.indexOf('fun recordAlarmAction('),
      module.indexOf('queue.put(')
    );
    expect(body).toContain('if (medicineId.isNotEmpty() && reminderTimeId.isNotEmpty())');
    expect(body).not.toContain('action == "take"');
  });
});

/**
 * Widget "Alindi" dugmesi (WidgetTakenReceiver.kt) AYNI kuyruga yazar. Widget
 * bildirimden farkli olarak gun icinde HERHANGI bir saatte basilabilir; bu
 * yuzden kuyruk ogesi widget onbellegindeki planlanan zamani (`scheduledTime`)
 * da tasir.
 */
describe('widget kaynakli "take" aksiyonu', () => {
  const widgetItem = (extra: Record<string, unknown> = {}) => ({
    action: 'take',
    source: 'widget',
    medicineId: 'med-1',
    reminderTimeId: 'rt-geceyarisi',
    // Varsayilan: doz saatinde (23:58) hemen sonra basis; erken alim testleri zamani kendisi verir.
    timestamp: new Date(2026, 10, 12, 23, 59, 0).getTime(),
    ...extra,
  });

  it('dozdan SAATLER ONCE basilan widget dugmesi (erken alim) KAYDEDILMEZ, kuyruktan temizlenir', async () => {
    // 10:00'da 23:58 dozu icin basildi: kayit yazilirsa notifee tam ekran alarm tetigi
    // yerinde kalir ve doz saatinde alarm yine calar (cift doz). Alarm zinciri bozulmaz.
    mockGetPending.mockResolvedValue(
      queue([
        widgetItem({
          scheduledTime: '2026-11-12T23:58:00',
          timestamp: new Date(2026, 10, 12, 10, 0, 0).getTime(),
        }),
      ])
    );

    expect(await applyPendingNativeAlarmActions('widget')).toBe(0);
    expect(mockLogTaken).not.toHaveBeenCalled();
    expect(mockEnsure).not.toHaveBeenCalled();
    expect(mockClearProcessed).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['tam saatinde (0 sn) KABUL', [23, 58, 0], 1],
    ['saatinden 1 sn sonra KABUL', [23, 58, 1], 1],
    ['1 sn erken RED', [23, 57, 59], 0],
    ['1 dk erken RED', [23, 57, 0], 0],
    ['eski 15 dk tolerans siniri (tam 15 dk erken) RED', [23, 43, 0], 0],
    ['08:00 dozu icin 07:50 (alarm iptal edilmez: cift doz) RED', [7, 50, 0], 0],
  ])('tolerans SIFIR: basis %s', async (_ad, [h, m, sn], beklenen) => {
    const scheduledTime = '2026-11-12T23:58:00';
    mockGetPending.mockResolvedValue(
      queue([widgetItem({ scheduledTime, timestamp: new Date(2026, 10, 12, h, m, sn).getTime() })])
    );

    expect(await applyPendingNativeAlarmActions('sinir')).toBe(beklenen);
    if (beklenen === 1) {
      expect(mockLogTaken).toHaveBeenCalledWith('rt-geceyarisi', scheduledTime, 'med-1');
    } else {
      expect(mockLogTaken).not.toHaveBeenCalled();
    }
    expect(mockClearProcessed).toHaveBeenCalledTimes(1);
  });

  it('scheduledTime olmayan/bozuk widget ogesi: bugun HH:mm gelecekteyse (erken) ATLANIR ve temizlenir', async () => {
    // Geri dusus yolu: HH:mm kismi ile bugun slotu cozulur; slot basistan ileride (tolerans sifir).
    mockGetPending.mockResolvedValue(
      queue([widgetItem({ timestamp: new Date(2026, 10, 12, 10, 0, 0).getTime() })])
    );

    expect(await applyPendingNativeAlarmActions('widget')).toBe(0);
    expect(mockLogTaken).not.toHaveBeenCalled();
    expect(mockClearProcessed).toHaveBeenCalledTimes(1);
  });

  it('dozu gelmis/gecmis widget dugmesi ayni gunun dozuna yazilir', async () => {
    mockGetPending.mockResolvedValue(queue([widgetItem({ scheduledTime: '2026-11-12T23:58:00' })]));

    expect(await applyPendingNativeAlarmActions('widget')).toBe(1);
    expect(mockLogTaken).toHaveBeenCalledWith('rt-geceyarisi', '2026-11-12T23:58:00', 'med-1');
    expect(mockClearProcessed).toHaveBeenCalledTimes(1);
  });

  it('gece yarisindan sonra eski gunun widget satirina basilirsa o gunun dozuna yazilir', async () => {
    mockGetPending.mockResolvedValue(
      queue([
        widgetItem({
          scheduledTime: '2026-11-12T23:58:00',
          timestamp: new Date(2026, 10, 13, 0, 3, 0).getTime(),
        }),
      ])
    );

    await applyPendingNativeAlarmActions('widget');
    expect(mockLogTaken).toHaveBeenCalledWith('rt-geceyarisi', '2026-11-12T23:58:00', 'med-1');
  });

  it.each([
    ['bozuk bicim', 'dun-gece'],
    ['gunlerce bayat onbellek', '2026-11-05T23:58:00'],
    ['gelecek gun', '2026-11-14T23:58:00'],
  ])(
    'planlanan zaman guvenilmezse (%s) BUGUN HH:mm kullanilir (12 saatlik kurala dusmez)',
    async (_ad, bad) => {
      mockGetPending.mockResolvedValue(queue([widgetItem({ scheduledTime: bad })]));

      await applyPendingNativeAlarmActions('widget');
      // Doz saatinde basilan 23:58 satiri: "dune kayma" kurali widget icin uygulanmaz.
      expect(mockLogTaken).toHaveBeenCalledWith('rt-geceyarisi', '2026-11-12T23:58:00', 'med-1');
    }
  );

  it('BAYAT widget: ertesi gun 09:00 basista dunku 08:00 satiri BUGUNUN dozuna yazilir', async () => {
    mockState.reminderTimes.push({
      id: 'rt-sabah',
      medicineId: 'med-1',
      time: '08:00',
      isEnabled: true,
    });
    mockGetPending.mockResolvedValue(
      queue([
        widgetItem({
          reminderTimeId: 'rt-sabah',
          // Onbellek dunku gune ait (uygulama acilmadi), basis bugun 09:00.
          scheduledTime: '2026-11-11T08:00:00',
          timestamp: new Date(2026, 10, 12, 9, 0, 0).getTime(),
        }),
      ])
    );

    await applyPendingNativeAlarmActions('widget');
    expect(mockLogTaken).toHaveBeenCalledWith('rt-sabah', '2026-11-12T08:00:00', 'med-1');
    mockState.reminderTimes.pop();
  });

  it('onceki gun ancak basistan en fazla 12 saat once ise kabul edilir (sinirda)', async () => {
    // 11 Kasim 23:58 -> 12 Kasim 11:58 = tam 12 sa: kabul; bir dakika sonrasi: onceki gun
    // artik gecerli degil, "bugun 23:58" ise gelecekte (erken alim) -> atlanir.
    mockGetPending.mockResolvedValue(
      queue([
        widgetItem({
          scheduledTime: '2026-11-11T23:58:00',
          timestamp: new Date(2026, 10, 12, 11, 58, 0).getTime(),
        }),
      ])
    );
    await applyPendingNativeAlarmActions('widget');
    expect(mockLogTaken).toHaveBeenLastCalledWith('rt-geceyarisi', '2026-11-11T23:58:00', 'med-1');

    mockGetPending.mockResolvedValue(
      queue([
        widgetItem({
          scheduledTime: '2026-11-11T23:58:00',
          timestamp: new Date(2026, 10, 12, 11, 59, 0).getTime(),
        }),
      ])
    );
    mockLogTaken.mockClear();
    await applyPendingNativeAlarmActions('widget');
    expect(mockLogTaken).not.toHaveBeenCalled();
  });

  it('saati degisen hatirlatmanin eski slotuna yazilmaz (HH:mm eslesmesi)', async () => {
    // Widget onbellegi 07:30 gosteriyordu; hatirlatma sonradan 22:42 oldu.
    mockGetPending.mockResolvedValue(
      queue([
        widgetItem({
          reminderTimeId: 'rt-1',
          scheduledTime: '2026-11-12T07:30:00',
          timestamp: new Date(2026, 10, 12, 22, 43, 0).getTime(),
        }),
      ])
    );

    await applyPendingNativeAlarmActions('widget');
    expect(mockLogTaken).toHaveBeenCalledWith('rt-1', '2026-11-12T22:42:00', 'med-1');
  });

  it('planlanan zamani olmayan eski kuyruk ogesi (bildirim dugmesi) aynen calisir', async () => {
    mockGetPending.mockResolvedValue(
      queue([
        {
          action: 'take',
          medicineId: 'med-1',
          reminderTimeId: 'rt-1',
          timestamp: pressedAt.getTime(),
        },
      ])
    );

    await applyPendingNativeAlarmActions('notification');
    expect(mockLogTaken).toHaveBeenCalledWith('rt-1', '2026-11-12T22:42:00', 'med-1');
  });

  it('ayni widget dozuna cift dokunus kuyrukta iki kez olsa da tek kez kaydedilir', async () => {
    const item = widgetItem({ scheduledTime: '2026-11-12T23:58:00' });
    mockGetPending.mockResolvedValue(queue([item, { ...item, timestamp: item.timestamp + 900 }]));

    expect(await applyPendingNativeAlarmActions('widget')).toBe(1);
    expect(mockLogTaken).toHaveBeenCalledTimes(1);
  });

  it('bildirim ve widget aksiyonu ayni kuyrukta birlikte islenir', async () => {
    mockGetPending.mockResolvedValue(
      queue([
        widgetItem({ scheduledTime: '2026-11-12T23:58:00' }),
        {
          action: 'take',
          medicineId: 'med-1',
          reminderTimeId: 'rt-1',
          timestamp: pressedAt.getTime(),
        },
      ])
    );

    expect(await applyPendingNativeAlarmActions('karisik')).toBe(2);
    expect(mockLogTaken).toHaveBeenCalledWith('rt-geceyarisi', '2026-11-12T23:58:00', 'med-1');
    expect(mockLogTaken).toHaveBeenCalledWith('rt-1', '2026-11-12T22:42:00', 'med-1');
  });
});

/**
 * BOZUK OGE: `parseNativeAlarmActions` eksik alanli ogeleri eler; elenen oge "islendi"
 * listesinde olmadigi icin native kuyrukta KALICI birikirdi. Kuyruk yalnizca bozuk
 * ogelerden olusunca bile native temizleme cagrilmali (native bozuk ogeleri kendisi atar).
 */
describe('bozuk kuyruk ogeleri', () => {
  it('kuyrukta YALNIZCA bozuk oge varsa bos "islendi" listesiyle temizleme istenir', async () => {
    mockGetPending.mockResolvedValue(queue([{ action: 'take' }, 'saçma', { medicineId: 5 }]));

    expect(await applyPendingNativeAlarmActions('bozuk')).toBe(0);
    expect(mockLogTaken).not.toHaveBeenCalled();
    expect(mockClearProcessed).toHaveBeenCalledTimes(1);
    expect(mockClearProcessed).toHaveBeenCalledWith('[]');
    // Tam temizleme (arada yazilan gecerli ogeyi de silerdi) KULLANILMAZ.
    expect(mockClearPending).not.toHaveBeenCalled();
  });

  it('JSON olarak okunamayan kuyruk metni de temizletilir', async () => {
    mockGetPending.mockResolvedValue('{bozuk json');

    expect(await applyPendingNativeAlarmActions('bozuk-metin')).toBe(0);
    expect(mockClearProcessed).toHaveBeenCalledWith('[]');
  });

  it.each([[null], ['[]'], ['  [] ']])(
    'bos kuyrukta (%p) native temizleme CAGRILMAZ',
    async raw => {
      mockGetPending.mockResolvedValue(raw);

      expect(await applyPendingNativeAlarmActions('bos')).toBe(0);
      expect(mockClearProcessed).not.toHaveBeenCalled();
    }
  );

  it('gecerli ogeyle karisik kuyrukta gecerli oge islenir, temizleme cagrisi yapilir', async () => {
    mockGetPending.mockResolvedValue(
      queue([
        { action: 'take' },
        {
          action: 'take',
          medicineId: 'med-1',
          reminderTimeId: 'rt-1',
          timestamp: pressedAt.getTime(),
        },
      ])
    );

    expect(await applyPendingNativeAlarmActions('karisik-bozuk')).toBe(1);
    expect(mockClearProcessed).toHaveBeenCalledTimes(1);
  });
});

/**
 * KUYRUK YARISI: JS kuyrugu okuyup temizlerken arada native yeni oge yazabilir
 * (widget dokunusu). Eski `clearPendingAlarmActions` kuyrugun TAMAMINI siliyordu;
 * oge kayboluyor ama widget satiri "alindi" gosteriyordu.
 */
describe('kuyruk yarisi (okuma ile temizleme arasinda yazilan oge)', () => {
  type Item = { action: string; medicineId: string; reminderTimeId: string; timestamp: number };
  const taken = (reminderTimeId: string, timestamp: number): Item => ({
    action: 'take',
    medicineId: 'med-1',
    reminderTimeId,
    timestamp,
  });

  /** Native kuyrugun taklidi: get = anlik goruntu, clearProcessed = yalnizca verilenleri sil. */
  function fakeNativeQueue(initial: Item[]) {
    const state = { items: [...initial] };
    mockGetPending.mockImplementation(async () => JSON.stringify(state.items));
    mockClearProcessed.mockImplementation(async (json: string) => {
      const processed = JSON.parse(json) as { timestamp: number; reminderTimeId: string }[];
      state.items = state.items.filter(
        it =>
          !processed.some(
            p => p.timestamp === it.timestamp && p.reminderTimeId === it.reminderTimeId
          )
      );
      return true;
    });
    return state;
  }

  it('temizleme yalnizca ISLENEN ogeleri ister, tam temizleme KULLANILMAZ', async () => {
    const t = pressedAt.getTime();
    fakeNativeQueue([taken('rt-1', t), taken('rt-geceyarisi', t + 5)]);

    await applyPendingNativeAlarmActions('test');

    expect(mockClearProcessed).toHaveBeenCalledWith(
      JSON.stringify([
        { timestamp: t, reminderTimeId: 'rt-1' },
        { timestamp: t + 5, reminderTimeId: 'rt-geceyarisi' },
      ])
    );
    expect(mockClearPending).not.toHaveBeenCalled();
  });

  it('isleme sirasinda yazilan oge KAYBOLMAZ ve ikinci turda kaydedilir', async () => {
    const t = pressedAt.getTime();
    const queueState = fakeNativeQueue([taken('rt-1', t)]);

    let racedOnce = false;
    mockLogTaken.mockImplementation(() => {
      if (racedOnce) return;
      racedOnce = true;
      // Okuma ile temizleme ARASINDA: widget yeni bir oge yazar ve JS'e olay gelir.
      queueState.items.push(taken('rt-geceyarisi', t + 1000));
      void applyPendingNativeAlarmActions('olay');
    });

    const applied = await applyPendingNativeAlarmActions('ilk');

    expect(applied).toBe(2);
    expect(mockLogTaken).toHaveBeenCalledWith('rt-1', '2026-11-12T22:42:00', 'med-1');
    expect(mockLogTaken).toHaveBeenCalledWith('rt-geceyarisi', '2026-11-12T23:58:00', 'med-1');
    expect(queueState.items).toEqual([]);
  });

  it('ikinci tura ragmen temizleme sonrasi gelen oge kuyrukta durur (kayip yok)', async () => {
    const t = pressedAt.getTime();
    const queueState = fakeNativeQueue([taken('rt-1', t)]);
    // Temizleme cagrisi sirasinda yeni oge yazilir, JS olay almaz: oge kuyrukta KALMALI.
    const baseClear = mockClearProcessed.getMockImplementation()!;
    mockClearProcessed.mockImplementation(async (json: string) => {
      queueState.items.push(taken('rt-geceyarisi', t + 2000));
      return baseClear(json);
    });

    await applyPendingNativeAlarmActions('test');

    expect(queueState.items).toEqual([taken('rt-geceyarisi', t + 2000)]);
  });

  it('yeni native metot yoksa (eski ikili) eski tam temizlemeye duser', async () => {
    jest.resetModules();
    jest.doMock('react-native', () => ({
      NativeModules: {
        AlarmModule: {
          getPendingAlarmActions: (...args: unknown[]) => mockGetPending(...args),
          clearPendingAlarmActions: (...args: unknown[]) => mockClearPending(...args),
        },
      },
    }));
    mockGetPending.mockResolvedValue(queue([taken('rt-1', pressedAt.getTime())]));

    const fresh =
      require('../../utils/notifications/nativeAlarmActions') as typeof import('../../utils/notifications/nativeAlarmActions');
    await fresh.applyPendingNativeAlarmActions('eski-native');

    expect(mockClearPending).toHaveBeenCalledTimes(1);
    expect(mockClearProcessed).not.toHaveBeenCalled();
  });
});
