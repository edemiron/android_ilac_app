/**
 * Kilitli telefonda doz alarmını açan bildirimler susturulmamalı ve erken kapatılmamalı.
 *
 * `setSilent(true)`, AndroidX'te bildirimi "grup susturması"na alır; SystemUI böyle bir
 * bildirimin tam ekranını açmaz ("FSI suppressed: suppressive group alert behavior").
 */
/* global __dirname */
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve(__dirname, '../../..');
const KOTLIN = 'android/app/src/main/java/com/ilachatirlatici';
const read = (file: string) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const code = (file: string) => read(file).replace(/^\s*(\/\/|\*|\/\*).*$/gm, '');

describe('tam ekran alarm bildirimi', () => {
  it.each(['AlarmReceiver.kt', 'AlarmAudioService.kt'])('%s setSilent kullanmaz', file => {
    const source = code(`${KOTLIN}/${file}`);
    expect(source).toContain('.setFullScreenIntent(');
    expect(source).not.toMatch(/setSilent|setGroupAlertBehavior/);
  });

  it('taşıyıcının sessizliği kanaldan gelir', () => {
    const source = code(`${KOTLIN}/AlarmReceiver.kt`);
    expect(source).toMatch(/setSound\(null, null\)/);
    expect(source).toMatch(/enableVibration\(false\)/);
  });

  it('App.tsx alarm ekranına giderken bildirimi kapatmaz', () => {
    const app = read('App.tsx');
    const start = app.indexOf('navigateToAlarmScreen: (data');
    const body = app.slice(start, app.indexOf('cancelMedicineNotifications,', start));
    expect(start).toBeGreaterThan(-1);
    expect(body).not.toMatch(/cancelDisplayedNotification|dismissNotification/);
  });
});
