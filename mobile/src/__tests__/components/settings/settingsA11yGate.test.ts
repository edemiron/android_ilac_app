/* global __dirname */
/**
 * Ayarlar ekranı erişilebilirlik kapısı.
 *
 * - 12sp altı yazı boyutu literali yeni girmesin (rozet/overline en az 12).
 * - Sabit renkli dolgular (Yeşil/Teal/Mavi/Amber) üstündeki yazı, hesaplanmış
 *   kontrastla seçilir (>= 4,5:1); beyaz bu tonlarda AA'yı geçmez.
 */
import * as fs from 'fs';
import * as path from 'path';
import { contrastRatio, pickOnColor, MIN_TEXT_CONTRAST } from '../../../theme/contrast';

const SRC = path.resolve(__dirname, '../../..');
const OWNED_DIRS = ['components/settings', 'screens/SettingsScreen'];

function collect(dir: string): string[] {
    const abs = path.join(SRC, dir);
    const out: string[] = [];
    for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
        const rel = path.join(dir, entry.name);
        if (entry.isDirectory()) out.push(...collect(rel));
        else if (/\.(ts|tsx)$/.test(entry.name)) out.push(rel);
    }
    return out;
}

describe('Ayarlar a11y kapısı', () => {
    const files = [...OWNED_DIRS.flatMap(collect), 'screens/SettingsScreen.tsx'];

    it.each(files)('%s: 12sp altı fontSize literali yok', rel => {
        const source = fs.readFileSync(path.join(SRC, rel), 'utf8');
        const small = source.match(/fontSize:\s*(?:9|10|11)(?:\.\d+)?\b/g);
        expect(small).toBeNull();
    });

    it.each(['#0D9488', '#10B981', '#3B82F6', '#F59E0B'])(
        '%s dolgusu üstündeki yazı rengi >= 4,5:1',
        fill => {
            const ratio = contrastRatio(pickOnColor(fill), fill);
            expect(ratio).not.toBeNull();
            expect(ratio as number).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
        }
    );
});
