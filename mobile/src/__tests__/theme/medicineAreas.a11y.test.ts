/* global __dirname */
/**
 * İlaç ekleme / İlaçlarım / Prospektüs alanında erişilebilirlik kapısı.
 *
 * - 12sp altı yazı boyutu literali yok (kısa rozetler dosya başında adlandırılmış 12 sabiti kullanır).
 * - Renkli dolgu üstündeki yazı sabit beyaz değil: colors.textOnPrimary / pickOnColor kullanılır.
 *   Bilinçli istisnalar (allowlist): kapatma düğmesi gibi karanlık örtü üstü ikonlar ve anahtar başparmağı.
 */
import fs from 'fs';
import path from 'path';

const SRC = path.join(__dirname, '..', '..');

function walk(target: string): string[] {
  const abs = path.join(SRC, target);
  if (!fs.existsSync(abs)) return [];
  if (fs.statSync(abs).isFile()) return [abs];
  return fs.readdirSync(abs, { withFileTypes: true }).flatMap(entry => {
    const rel = path.join(target, entry.name);
    if (entry.isDirectory()) return walk(rel);
    return /\.(ts|tsx)$/.test(entry.name) ? [path.join(SRC, rel)] : [];
  });
}

const OWNED = [
  'components/addMedicine',
  'screens/AddMedicineScreen',
  'screens/AddMedicineScreen.tsx',
  'screens/MedicinesScreen',
  'screens/MedicinesScreen.tsx',
  'screens/MedicineProspectusScreen',
  'screens/MedicineProspectusScreen.tsx',
].flatMap(walk);

/** Bilinçli sabit beyazlar: karanlık örtü üstü ikon ve Switch başparmağı. */
const WHITE_ALLOWLIST = [
  'components/addMedicine/ImagePickerSection.tsx',
  'components/addMedicine/MedicinePhotoChip.tsx',
  'components/addMedicine/AdvancedSettingsSection.tsx',
];

describe('İlaç alanı erişilebilirlik kapısı', () => {
  it('kaynak dosyalar bulundu', () => {
    expect(OWNED.length).toBeGreaterThan(30);
  });

  it('12sp altı fontSize literali yok', () => {
    const offenders: string[] = [];
    for (const file of OWNED) {
      const lines = fs.readFileSync(file, 'utf8').split('\n');
      lines.forEach((line, i) => {
        const m = line.match(/fontSize:\s*(\d+(?:\.\d+)?)\s*[,}]/);
        if (m && parseFloat(m[1]) < 12) {
          offenders.push(`${path.relative(SRC, file)}:${i + 1} -> ${m[1]}`);
        }
      });
    }
    expect(offenders).toEqual([]);
  });

  it('sabit beyaz yalnızca allowlist dosyalarında', () => {
    const offenders: string[] = [];
    for (const file of OWNED) {
      const rel = path.relative(SRC, file).replace(/\\/g, '/');
      if (WHITE_ALLOWLIST.includes(rel)) continue;
      const text = fs.readFileSync(file, 'utf8');
      if (/['"]#(?:fff|ffffff)['"]/i.test(text)) offenders.push(rel);
    }
    expect(offenders).toEqual([]);
  });
});
