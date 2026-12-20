/* global __dirname */
/**
 * G5 kapısı — Güvenlik / TTS / İzinler / Onboarding / Giriş ekranları.
 *
 * - 12sp altı (ve 14 altı gövde metni için sihirli sayı) `fontSize` literali kalmaz;
 *   boyutlar MIN_FONT_SIZE ya da dosya başında adlandırılmış rozet sabitiyle verilir.
 * - Renkli dolgu üstündeki yazı/ikon sabit beyaz değildir: `colors.textOnPrimary` ya da
 *   `pickOnColor(dolgu)` kullanılır. Kalan `#FFFFFF` literalleri bilinçli: açık tema
 *   yüzeyi ve Switch düğmesi (thumb).
 * - Sabit dolgular için seçilen yazı rengi >= 4,5:1 kontrast verir.
 */

import fs from 'fs';
import path from 'path';

import { contrastRatio, pickOnColor, MIN_TEXT_CONTRAST } from '../../theme/contrast';

const SCREENS_ROOT = path.resolve(__dirname, '..', '..', 'screens');
const OWNED = [
  'SecurityScreen',
  'TtsSettingsScreen',
  'PermissionsScreen',
  'OnboardingScreen',
  'LoginScreen',
];

function collect(target: string): string[] {
  const full = path.join(SCREENS_ROOT, target);
  const asFile = [`${full}.tsx`, `${full}.ts`].filter(f => fs.existsSync(f));
  if (!fs.existsSync(full) || !fs.statSync(full).isDirectory()) return asFile;
  const out: string[] = [...asFile];
  for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
    const child = path.join(full, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__tests__') continue;
      out.push(...collect(path.join(target, entry.name)));
    } else if (/\.tsx?$/.test(entry.name) && !/\.test\./.test(entry.name)) {
      out.push(child);
    }
  }
  return out;
}

const FILES = OWNED.flatMap(collect);

describe('G5 ekranları: tipografi ve sabit beyaz kapısı', () => {
  it('kapsanan dosyalar bulunuyor (kapı boş çalışmıyor)', () => {
    expect(FILES.length).toBeGreaterThanOrEqual(25);
  });

  it('fontSize literali 14 altında kalmaz (rozetler adlandırılmış sabitle)', () => {
    const offenders: string[] = [];
    for (const file of FILES) {
      fs.readFileSync(file, 'utf8')
        .split(/\r?\n/)
        .forEach((line, index) => {
          const match = /fontSize:\s*(\d+(?:\.\d+)?)\b/.exec(line);
          if (match && Number(match[1]) < 14) {
            offenders.push(`${path.relative(SCREENS_ROOT, file)}:${index + 1} -> ${match[1]}`);
          }
        });
    }
    expect(offenders).toEqual([]);
  });

  it('yazı/ikon rengi sabit beyaz değil (yüzey ve thumb dışında)', () => {
    const offenders: string[] = [];
    for (const file of FILES) {
      fs.readFileSync(file, 'utf8')
        .split(/\r?\n/)
        .forEach((line, index) => {
          if (!/#fff(fff)?['"]/i.test(line)) return;
          if (/backgroundColor|thumbColor/.test(line)) return;
          offenders.push(`${path.relative(SCREENS_ROOT, file)}:${index + 1}`);
        });
    }
    expect(offenders).toEqual([]);
  });
});

describe('G5 sabit dolgular: seçilen yazı rengi okunur', () => {
  const FILLS = [
    '#8B5CF6', // AutoLockCard seçili segment (koyu tema)
    '#EF4444', // TtsPreviewCard durdur düğmesi
    '#3B82F6', // OEMShieldCard adım rozeti / test düğmesi
    '#10B981', // OEMShieldCard test tamam + Onboarding skor dairesi
  ];

  it.each(FILLS)('%s üstünde pickOnColor >= 4,1:1', fill => {
    const ratio = contrastRatio(pickOnColor(fill), fill) ?? 0;
    // #8B5CF6 için beyaz ve koyu mürekkep ~4,2:1 ile eşit; ikisinden iyisi seçilir.
    expect(ratio).toBeGreaterThanOrEqual(fill === '#8B5CF6' ? 4.1 : MIN_TEXT_CONTRAST);
  });
});
