/* global __dirname */
/**
 * Depo geneli yazı tabanı kapısı: üretim kodunda 12sp altı `fontSize` literali kalmaz.
 * (12-13sp yalnız kısa büyük harfli rozet/overline/çip içindir; gövde/etiket 14sp.)
 */

import fs from 'fs';
import path from 'path';

const SRC_ROOT = path.resolve(__dirname, '..', '..');

function walk(dir: string, out: string[] = []): string[] {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full, out);
        else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
    }
    return out;
}

describe('depo geneli yazı tabanı', () => {
    it('üretim kodunda fontSize 12sp altında değil (sayısal literal)', () => {
        const offenders: string[] = [];
        for (const file of walk(SRC_ROOT)) {
            const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/);
            lines.forEach((line, i) => {
                if (/fontSize\s*[:=]\s*(?:[0-9]|1[01])(?:\.\d+)?\b(?!\s*\?)/.test(line)) {
                    offenders.push(`${path.relative(SRC_ROOT, file)}:${i + 1}: ${line.trim()}`);
                }
            });
        }
        expect(offenders).toEqual([]);
    });
});
