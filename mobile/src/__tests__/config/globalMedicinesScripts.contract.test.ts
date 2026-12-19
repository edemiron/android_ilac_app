/* global __dirname */
/**
 * globalMedicines betik sozlesmesi (M1).
 *
 * `firestore.rules` globalMedicines icin `allow write: if false` der: istemci
 * SDK'siyla yazan betikler PERMISSION_DENIED alir ve mobile/ paketine sunucu
 * kimligi yolu acar (CLAUDE.md #15 ruhu). Karar: importTITCK.js kalir (cevrimdisi
 * titck_medicines.json uretir) ama Firestore yukleme kolu YOK; seedMedicines.js ve
 * addTestMedicine.js silindi. Katalog yuklemesi gerekirse server/ + Admin SDK.
 */

import { spawnSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const SCRIPTS = path.join(__dirname, '..', '..', '..', 'scripts');
const IMPORT_SCRIPT = path.join(SCRIPTS, 'importTITCK.js');

describe('globalMedicines betikleri', () => {
  it.each(['seedMedicines.js', 'addTestMedicine.js'])('%s SILINMIS', name => {
    expect(fs.existsSync(path.join(SCRIPTS, name))).toBe(false);
  });

  describe('importTITCK.js', () => {
    // Yorumlar ve acik hata mesaji (kaldirilan kolu anlatiyor) disinda KOD aranir.
    const code = fs
      .readFileSync(IMPORT_SCRIPT, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*console\.error\('--upload-firebase kaldirildi[^\n]*\n/m, '');

    it.each(['firebase/firestore', 'firebase/app', 'writeBatch', 'globalMedicines'])(
      "kodda '%s' gecmiyor (Firestore yukleme kolu yok)",
      token => {
        expect(code).not.toContain(token);
      }
    );

    it('--upload-firebase sessizce yok sayilmaz: exit 1 ve "kaldirildi" mesaji', () => {
      const result = spawnSync(process.execPath, [IMPORT_SCRIPT, '--upload-firebase'], {
        encoding: 'utf8',
        timeout: 30000,
      });

      expect(result.status).toBe(1);
      expect(result.stderr).toContain('kaldirildi');
    });
  });
});
