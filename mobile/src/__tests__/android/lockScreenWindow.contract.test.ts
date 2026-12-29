/**
 * Kilit ekranı penceresi sözleşmesi (LockScreenWindowRules.kt ↔ JS bildirim yükleri).
 *
 * MainActivity bir Notifee bildiriminin doz alarmı olduğunu `data` içindeki işaretten anlar.
 * İşareti unutan yeni bir doz bildirimi kilit ekranının üstünde açılmaz; işareti taşıyan bir
 * bakıcı bildirimi ise uygulamayı kilitli telefonda görünür bırakır.
 *
 * Sınır: kaynak taranır, Kotlin çalıştırılmaz (kuralın kendisi `LockScreenWindowRulesTest`te).
 */

/* global __dirname */
import fs from 'fs';
import path from 'path';

const ROOT = path.join(__dirname, '..', '..', '..');
const RULES = 'android/app/src/main/java/com/ilachatirlatici/LockScreenWindowRules.kt';
const read = (file: string) => fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');

const sourceFiles = (dir: string): string[] =>
  fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(entry => {
    const file = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : sourceFiles(file);
    return /\.tsx?$/.test(entry.name) ? [file] : [];
  });

/** Bildirim gösteren/kuran dosyalardaki, doz kimliği taşıyan `data: { … }` blokları. */
const doseIdPayloads = [...sourceFiles('src'), 'index.ts'].flatMap(file => {
  const source = read(file);
  if (!/notifee\s*\.\s*(displayNotification|createTriggerNotification)\(/.test(source)) return [];
  return [...source.matchAll(/^( *)data: \{\n([\s\S]*?)\n\1\}/gm)]
    .map(match => ({ file, body: match[2] }))
    .filter(({ body }) => /\breminderTimeId\b/.test(body));
});

describe('kilit ekranı penceresi sözleşmesi', () => {
  const marker = /DOSE_MARKER = "(\w+)"/.exec(read(RULES))?.[1] ?? '';
  const isDose = ({ body }: { body: string }) => new RegExp(`\\b${marker}:`).test(body);
  const isPatientDose = ({ body }: { body: string }) => /\bpatientId\b/.test(body);

  it('doz kimliği taşıyan her bildirim ya doz işaretini ya hasta kimliğini taşır, ikisini birden değil', () => {
    expect(marker).not.toBe('');
    const ambiguous = doseIdPayloads.filter(p => isDose(p) === isPatientDose(p));
    expect(ambiguous).toEqual([]);
  });

  // Uygulama kapalıyken erteleme (index.ts) kendi yükünü yazmaz, schedule.ts'tekini kullanır.
  it('ana, erteleme, açılış sonrası ve bakıcı bildirimleri taranır', () => {
    const dose = new Set(doseIdPayloads.filter(isDose).map(p => p.file));
    const patient = new Set(doseIdPayloads.filter(isPatientDose).map(p => p.file));
    expect([...dose]).toEqual(
      expect.arrayContaining(['src/utils/notifications/schedule.ts', 'src/utils/bootHandler.ts'])
    );
    const snooze = doseIdPayloads.filter(p => /isSnooze: 'true'/.test(p.body)).map(p => p.file);
    expect(snooze).toEqual(['src/utils/bootHandler.ts', 'src/utils/notifications/schedule.ts']);
    expect([...patient].sort()).toEqual([
      'src/services/caregiverNotification.ts',
      'src/services/caregiverWatchScheduler.ts',
    ]);
  });

  it('SOS bildirimi native tarafın aradığı işareti taşır', () => {
    expect(read(RULES)).toContain('data["isEmergency"] == "true"');
    expect(read('index.ts')).toContain("isEmergency: isEmergency ? 'true' : 'false'");
    // Bu alan olmadan Notifee, tam ekran intent'ine bildirimi hiç koymaz.
    expect(read('index.ts')).toMatch(/fullScreenAction: isEmergency\s*\?[^}]*mainComponent: 'main'/);
  });
});
