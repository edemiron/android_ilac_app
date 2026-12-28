/* global __dirname */
/**
 * Eski doz kaydı bakıcıyı çaldırmaz. İzin sonradan verilince 30 günlük kayıt buluta topluca
 * yazılır; istemci ve sunucu AYNI kararı vermeli, bu yüzden tek tablo ikisinde de koşulur.
 */
import fs from 'fs';
import path from 'path';
import { isStaleDoseLog } from '../../domain/doseLogFreshness';

const SERVER_FUNCTIONS = path.join(__dirname, '..', '..', '..', '..', 'server', 'functions');
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const notify: any = require(path.join(SERVER_FUNCTIONS, 'notify.js'));

const NOW = Date.parse('2026-12-28T12:00:00.000Z');
const CASES: [string, Record<string, unknown>, boolean][] = [
  ['az önce alındı', { takenAt: '2026-12-28T11:59:00.000Z' }, false],
  ['çevrimdışı alındı, 20 saat sonra yüklendi', { takenAt: '2026-12-27T16:00:00.000Z' }, false],
  ['üç gün önce alındı', { takenAt: '2026-12-25T12:00:00.000Z' }, true],
  ['iki gün önce atlandı', { createdAt: '2026-12-26T09:00:00.000Z' }, true],
  [
    'dünkü doz bugün işaretlendi',
    { takenAt: '2026-12-28T11:00:00.000Z', scheduledTime: '2026-12-26T08:00:00' },
    false,
  ],
  ['yalnız eski doz saati var', { scheduledTime: '2026-12-20T08:00:00' }, true],
  ['yalnız HH:mm var: susturulmaz', { scheduledTime: '08:00' }, false],
  ['hiç zaman yok: susturulmaz', {}, false],
];

describe.each([
  ['istemci', isStaleDoseLog],
  ['sunucu', notify.isStaleDoseLog],
])('isStaleDoseLog (%s)', (_name, isStale) => {
  it.each(CASES)('%s', (_label, log, expected) => {
    expect(isStale(log, NOW)).toBe(expected);
  });
});

describe('onMedicineLogCreated', () => {
  it('bakıcı jetonlarını okumadan önce eski kaydı eler', () => {
    const code = fs.readFileSync(path.join(SERVER_FUNCTIONS, 'index.js'), 'utf8');
    const body = code.slice(code.indexOf('exports.onMedicineLogCreated'));
    const gate = body.indexOf('if (isStaleDoseLog(logData))');
    expect(gate).toBeGreaterThan(0);
    expect(gate).toBeLessThan(body.indexOf('getAuthorizedCaregiverTokens('));
  });
});
