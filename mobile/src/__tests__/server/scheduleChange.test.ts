/* global __dirname */
/**
 * "Hastanın programı değişti" sessiz push'u: ne zaman, kime ve hangi içerikle gider.
 *
 * Yüksek öncelikli ama ekranda görünmeyen mesaj çok gönderilirse FCM uygulamanın
 * önceliğini düşürebilir; bu SOS'u da geciktirir. Gereksiz gönderim bu yüzden hatadır.
 */

import fs from 'fs';
import path from 'path';
import { makeFakeFirestore } from './fakeFirestore.helper';

const SERVER_FUNCTIONS = path.join(__dirname, '..', '..', '..', '..', 'server', 'functions');
/* eslint-disable @typescript-eslint/no-explicit-any */
const notify: any = require(path.join(SERVER_FUNCTIONS, 'notify.js'));
const scheduleChange: any = require(path.join(SERVER_FUNCTIONS, 'scheduleChange.js'));
/* eslint-enable @typescript-eslint/no-explicit-any */

const relationship = (fields: object = {}) => ({
  patientId: 'hasta',
  caregiverId: 'bakici',
  status: 'active',
  caregiverFcmToken: 'token-yeni',
  ...fields,
});
const caregiver = (fields: object = {}) => ({ scheduleSyncToken: 'token-yeni', ...fields });

describe('isScheduleChange', () => {
  const medicine = { isActive: true, specificDays: [1, 3], stockCount: 20, updatedAt: 'a' };
  const reminder = { medicineId: 'm', time: '08:00', isEnabled: true, updatedAt: 'a' };

  it.each([
    ['hatırlatma kapatıldı', 'reminderTimes', reminder, { ...reminder, isEnabled: false }],
    ['hatırlatma silindi', 'reminderTimes', reminder, undefined],
    ['saat değişti', 'reminderTimes', reminder, { ...reminder, time: '09:00' }],
    ['ilaç pasifleştirildi', 'medicines', medicine, { ...medicine, isActive: false }],
    ['ilaç silindi', 'medicines', medicine, undefined],
    ['ilaç günleri değişti', 'medicines', medicine, { ...medicine, specificDays: [1] }],
    ['bitiş tarihi kondu', 'medicines', medicine, { ...medicine, endDate: '2026-12-22' }],
  ])('%s → bildirilir', (_label, collection, before, after) => {
    expect(scheduleChange.isScheduleChange(collection, before, after)).toBe(true);
  });

  it.each([
    ['stok düştü', 'medicines', medicine, { ...medicine, stockCount: 19, updatedAt: 'b' }],
    ['yalnız damga değişti', 'reminderTimes', reminder, { ...reminder, updatedAt: 'b' }],
    ['yeni ilaç eklendi', 'medicines', undefined, medicine],
  ])('%s → bildirilmez', (_label, collection, before, after) => {
    expect(scheduleChange.isScheduleChange(collection, before, after)).toBe(false);
  });
});

describe('getScheduleSyncTokens', () => {
  const tokensFor = async (rel: object, user: object | undefined = caregiver()) => {
    const db = makeFakeFirestore({
      'caregiverRelationships/r1': rel as Record<string, unknown>,
      ...(user && { 'users/bakici': user as Record<string, unknown> }),
    });
    return notify.getScheduleSyncTokens(db, 'hasta');
  };

  it('aktif bakıcının mesajı anlayan cihazını, temizlik için ilişki kimliğiyle döner', async () => {
    const { tokens, relationshipRefs } = await tokensFor(relationship());
    expect(tokens).toEqual(['token-yeni']);
    expect(relationshipRefs.get('token-yeni')).toEqual(['r1']);
  });

  it('doz uyarısı almayan bakıcıya da gider: bildirim onun telefonunda da kurulu', async () => {
    const { tokens } = await tokensFor(relationship({ canReceiveAlerts: false }));
    expect(tokens).toEqual(['token-yeni']);
  });

  it.each<[string, object, object | undefined]>([
    ['eski sürüm (işaret yok) boş bildirim gösterirdi', relationship(), {}],
    [
      'bakıcı eski sürümlü başka telefona geçti',
      relationship({ caregiverFcmToken: 'token-eski-surum' }),
      caregiver(),
    ],
    ['bakıcının belgesi yok', relationship(), undefined],
    ['ilişki duraklatılmış', relationship({ status: 'paused' }), caregiver()],
    ['program izni kapalı', relationship({ canViewSchedule: false }), caregiver()],
    [
      'program izni eski biçimde kapalı',
      relationship({ permissions: { canViewSchedule: false } }),
      caregiver(),
    ],
    [
      'cihaz kaydı yok',
      relationship({ caregiverFcmToken: undefined }),
      { scheduleSyncToken: undefined },
    ],
  ])('%s → gönderilmez', async (_label, rel, user) => {
    const { tokens } =
      user === undefined
        ? await notify.getScheduleSyncTokens(
            makeFakeFirestore({ 'caregiverRelationships/r1': rel as Record<string, unknown> }),
            'hasta'
          )
        : await tokensFor(rel, user);
    expect(tokens).toEqual([]);
  });
});

describe('handleScheduleWrite', () => {
  const snapshot = (data?: object) => ({ exists: data !== undefined, data: () => data });
  const write = (before: object | undefined, after: object | undefined, userId = 'hasta') => ({
    params: { userId },
    data: { before: snapshot(before), after: snapshot(after) },
  });
  const closed = () =>
    write({ time: '08:00', isEnabled: true }, { time: '08:00', isEnabled: false });

  const db = makeFakeFirestore({
    'caregiverRelationships/r1': relationship(),
    'caregiverRelationships/r2': relationship({ patientId: 'diger-hasta' }),
    'users/bakici': caregiver(),
  });
  const send = jest.fn();
  const handle = (event: object) =>
    scheduleChange.handleScheduleWrite('reminderTimes', event, { db, send, delayMs: 20 });

  beforeEach(() => {
    send.mockReset().mockResolvedValue({ sent: 1 });
  });

  it('sessiz mesaj: yalnız tür ve hasta kimliği; ilaç bilgisi, başlık ve collapseKey yok', async () => {
    await handle(closed());

    expect(send).toHaveBeenCalledTimes(1);
    const [, tokens, message] = send.mock.calls[0];
    expect(tokens).toEqual(['token-yeni']);
    expect(message.data).toEqual({ type: 'caregiver_schedule_changed', patientId: 'hasta' });
    expect(message).not.toHaveProperty('notification');
    expect(message.android).toEqual({ priority: 'high', ttl: 24 * 60 * 60 * 1000 });
  });

  it('aynı düzenlemenin art arda değişiklikleri tek mesajda toplanır, sonraki düzenleme ayrı gider', async () => {
    await Promise.all([
      handle(closed()),
      handle(closed()),
      handle(write({ time: '1' }, undefined)),
    ]);
    expect(send).toHaveBeenCalledTimes(1);

    await handle(closed());
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('farklı hastaların değişiklikleri birbirine karışmaz', async () => {
    await Promise.all([
      handle(closed()),
      handle({ ...closed(), params: { userId: 'diger-hasta' } }),
    ]);
    expect(send.mock.calls.map(([, , message]) => message.data.patientId).sort()).toEqual([
      'diger-hasta',
      'hasta',
    ]);
  });

  it('programı etkilemeyen yazmada hiçbir şey göndermez', async () => {
    await handle(write(undefined, { time: '08:00' }));
    await handle({ params: { userId: 'hasta' }, data: undefined });
    expect(send).not.toHaveBeenCalled();
  });

  it('gönderim hatası fırlatılmaz ve sonraki değişikliği engellemez', async () => {
    send.mockRejectedValueOnce(new Error('FCM'));
    await expect(handle(closed())).resolves.toBeUndefined();
    await handle(closed());
    expect(send).toHaveBeenCalledTimes(2);
  });
});

describe('handleRelationshipWrite (bakıcı artık programı göremiyor)', () => {
  const snapshot = (data?: object) => ({ exists: data !== undefined, data: () => data });
  const db = makeFakeFirestore({ 'users/bakici': caregiver() });
  const send = jest.fn();
  const handle = (before: object | undefined, after: object | undefined, store = db) =>
    scheduleChange.handleRelationshipWrite(
      { data: { before: snapshot(before), after: snapshot(after) } },
      { db: store, send }
    );

  beforeEach(() => {
    send.mockReset().mockResolvedValue({ sent: 1 });
  });

  it.each<[string, object, object | undefined]>([
    ['ilişki silindi (kaldırma ya da hesap silme)', relationship(), undefined],
    ['ilişki sona erdi', relationship(), relationship({ status: 'removed' })],
    ['program izni kapandı', relationship(), relationship({ canViewSchedule: false })],
    [
      'program izni eski biçimde kapandı',
      relationship(),
      relationship({ permissions: { canViewSchedule: false } }),
    ],
  ])('%s → bakıcının cihazına sessiz mesaj gider', async (_label, before, after) => {
    await handle(before, after);

    expect(send).toHaveBeenCalledTimes(1);
    const [, tokens, message] = send.mock.calls[0];
    expect(tokens).toEqual(['token-yeni']);
    expect(message).toEqual({
      data: { type: 'caregiver_schedule_changed', patientId: 'hasta' },
      android: { priority: 'high', ttl: 24 * 60 * 60 * 1000 },
    });
  });

  it.each<[string, object | undefined, object | undefined]>([
    ['yeni ilişki', undefined, relationship()],
    ['cihaz token yenilendi', relationship({ caregiverFcmToken: 'token-eski' }), relationship()],
    ['başka izin kapandı', relationship(), relationship({ canReceiveAlerts: false })],
    ['program izni açıldı', relationship({ canViewSchedule: false }), relationship()],
    ['zaten kapalı ilişki silindi', relationship({ status: 'paused' }), undefined],
    ['zaten izinsiz ilişki silindi', relationship({ canViewSchedule: false }), undefined],
    ['cihaz kaydı yok', relationship({ caregiverFcmToken: undefined }), undefined],
    ['eski sürüm mesajı tanımaz', relationship({ caregiverFcmToken: 'token-eski' }), undefined],
  ])('%s → gönderilmez', async (_label, before, after) => {
    await handle(before, after);
    expect(send).not.toHaveBeenCalled();
  });

  it('hesabını silen bakıcıya gönderilmez', async () => {
    await handle(relationship(), undefined, makeFakeFirestore({}));
    expect(send).not.toHaveBeenCalled();
  });

  it('gönderim hatası fırlatılmaz', async () => {
    send.mockRejectedValueOnce(new Error('FCM'));
    await expect(handle(relationship(), undefined)).resolves.toBeUndefined();
  });
});

describe('index.js (kaynak kapısı)', () => {
  const code = fs.readFileSync(path.join(SERVER_FUNCTIONS, 'index.js'), 'utf8');

  it.each([
    ['onMedicineWritten', 'medicines'],
    ['onReminderTimeWritten', 'reminderTimes'],
  ])('%s, %s koleksiyonunu dinler', (name, collection) => {
    const body = code.slice(code.indexOf(`exports.${name} = onDocumentWritten(`));
    expect(body).toContain(`users/{userId}/${collection}/{`);
    expect(body).toContain(`handleScheduleWrite('${collection}', event)`);
  });

  it('onCaregiverRelationshipWritten, ilişki kayıtlarını dinler', () => {
    const body = code.slice(
      code.indexOf('exports.onCaregiverRelationshipWritten = onDocumentWritten(')
    );
    expect(body).toMatch(
      /^[^;]*'caregiverRelationships\/\{relationshipId\}'[^;]*handleRelationshipWrite/
    );
  });
});
