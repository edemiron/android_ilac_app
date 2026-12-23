/* global __dirname */
/**
 * "Canlı Alarm & Sistem Teşhisi" kartı durum rozetleri (Kesin Alarm İzni / Pil Koruması):
 * sabit #059669 ve #D97706 yazı rengi açık temada 3,51 ve 2,95:1 çıkıyordu. Yazı artık
 * tema token'larından (successText/warningText/textMuted) türetilir ve kartla karışmış
 * görünen zeminde AA (4,5:1) olacak şekilde ayarlanır.
 */
import fs from 'fs';
import path from 'path';

import { lightColors, darkColors } from '../../contexts/ThemeContext';
import {
  MIN_TEXT_CONTRAST,
  compositeOver,
  contrastRatio,
  ensureContrast,
} from '../../theme/contrast';

const SOURCE = fs.readFileSync(
  path.resolve(__dirname, '../../screens/SettingsScreen/components/AlarmDiagnosticCard.tsx'),
  'utf8'
);

const TONES = [
  { name: 'Açık izin', base: '#10B981', ink: 'successText', lightA: 0.08, darkA: 0.12 },
  { name: 'Pil/uyarı', base: '#F59E0B', ink: 'warningText', lightA: 0.1, darkA: 0.15 },
  { name: 'Nötr', base: '#64748B', ink: 'textMuted', lightA: 0.08, darkA: 0.12 },
] as const;

describe('AlarmDiagnosticCard rozet kontrastı', () => {
  it('sabit düşük kontrastlı yazı renkleri kaynakta kalmadı', () => {
    expect(SOURCE).not.toMatch(/#059669|#D97706/);
  });

  it.each(['light', 'dark'] as const)('%s temada her ton kart/zemin üstünde ≥4,5:1', theme => {
    const colors = theme === 'light' ? lightColors : darkColors;
    for (const tone of TONES) {
      const alpha = theme === 'light' ? tone.lightA : tone.darkA;
      const base = theme === 'dark' && tone.name === 'Nötr' ? '#94A3B8' : tone.base;
      const ink = [colors.card, colors.background].reduce(
        (acc, surface) =>
          ensureContrast(acc, compositeOver(base, alpha, surface), MIN_TEXT_CONTRAST),
        colors[tone.ink]
      );
      for (const surface of [colors.card, colors.background]) {
        expect(contrastRatio(ink, compositeOver(base, alpha, surface)) ?? 0).toBeGreaterThanOrEqual(
          MIN_TEXT_CONTRAST
        );
      }
    }
  });
});
