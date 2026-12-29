/**
 * Uygulama açıkken bildirimdeki "Ertele" (App.tsx `handleAction`) — SÖZLEŞME TESTİ.
 *
 * App.tsx testte kurulamıyor, bu yüzden kaynak taranır. Bu dal planlayıcıyı doğrudan ve AYARSIZ
 * çağırıyordu: gizlenen ilaç adı bildirime yazılıyor, Gece Modu yok sayılıyordu.
 */
/* global __dirname */
import fs from 'fs';
import path from 'path';

const source = fs
  .readFileSync(path.join(__dirname, '../../../App.tsx'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/(^|[^:])\/\/.*$/gm, '$1');
const start = source.indexOf("} else if (actionId === 'snooze') {");
const snoozeBranch = source.slice(start, source.indexOf("} else if (actionId === 'stop') {"));

describe('App.tsx — bildirimden erteleme', () => {
  it('ortak erteleme yolunu kullanır, planlayıcıyı doğrudan çağırmaz', () => {
    expect(start).toBeGreaterThan(-1);
    expect(snoozeBranch).toMatch(/await snoozeDose\(/);
    expect(source).not.toContain('scheduleSnoozeNotification');
  });

  it('ertelemeden sonra sonraki çalmayı kurar (o gecenin ana yinelemeleri de böyle iptal olur)', () => {
    expect(snoozeBranch).toMatch(/await snoozeDose\([\s\S]*await rearmAfterNotificationAction\(\)/);
  });
});
