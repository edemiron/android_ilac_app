/**
 * İstatistik / Bildirim Merkezi / Etkileşimler / Nöbetçi Eczane ekranları —
 * erişilebilirlik tabanı:
 *  1) Sabit dolgulu düğmelerin üstündeki yazı rengi >= 4,5:1 kontrast verir (pickOnColor).
 *  2) Bu ekran klasörlerinde 12sp altı sayısal fontSize literali kalmamıştır.
 */
import * as fs from 'fs';
import * as path from 'path';
import { contrastRatio, pickOnColor, MIN_TEXT_CONTRAST } from '../../theme/contrast';

describe('sabit dolgu üstü yazı kontrastı', () => {
  it.each([
    ['bildirim test düğmesi teal', '#0D9488'],
    ['AI sekmesi mor', '#8A2BE2'],
    ['seçili şehir çipi / yol tarifi teal', '#0F766E'],
    ['hemen ara yeşil', '#10B981'],
  ])('%s', (_ad, fill) => {
    const fg = pickOnColor(fill);
    expect(contrastRatio(fg, fill) ?? 0).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });
});

describe('12sp altı yazı kalmadı', () => {
  const screens = path.join(process.cwd(), 'src', 'screens');
  const roots = [
    'StatisticsScreen',
    'NotificationCenterScreen',
    'InteractionsScreen',
    'DutyPharmacyScreen',
  ];

  function collect(target: string, out: string[]): void {
    if (fs.existsSync(target + '.tsx')) out.push(target + '.tsx');
    if (!fs.existsSync(target) || !fs.statSync(target).isDirectory()) return;
    for (const name of fs.readdirSync(target)) {
      const full = path.join(target, name);
      if (fs.statSync(full).isDirectory()) collect(full, out);
      else if (/\.tsx?$/.test(name)) out.push(full);
    }
  }

  it('fontSize literali >= 12', () => {
    const files: string[] = [];
    roots.forEach(r => collect(path.join(screens, r), files));
    expect(files.length).toBeGreaterThan(10);
    const offenders: string[] = [];
    for (const f of files) {
      const src = fs.readFileSync(f, 'utf8');
      const re = /fontSize:\s*(\d+(?:\.\d+)?)/g;
      let m: RegExpExecArray | null;
      while ((m = re.exec(src)) !== null) {
        if (parseFloat(m[1]) < 12) offenders.push(`${path.basename(f)}: ${m[0]}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
