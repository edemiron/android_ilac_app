/* global __dirname */
/**
 * Uygulama, sağlık verisini şifrelediğini SÖYLEMEZ; çünkü şifrelemiyor.
 *
 * İlaç ve doz kayıtları AsyncStorage'da ve Firestore'da düz metindir; güvenli depoda (SecureStore)
 * yalnız PIN'in tuzlanmış özeti durur. "256-bit / uçtan uca şifreli" iddiası v1.7.4'te kaldırılmış,
 * sonraki ekran yenilemesinde geri gelmişti. Gerçek şifreleme eklenirse bu test de değişmelidir.
 */
import fs from 'fs';
import path from 'path';

const SRC = path.resolve(__dirname, '../..');
const APP = path.resolve(SRC, '../App.tsx');
/** Metin satıra bölünmüş olabilir ("uçtan uca\n şifreli"); boşluklar bu yüzden esnektir. */
const CLAIM_RE =
  /\b(?:128|256)[\s-]?bit|\bAES\b|HIPAA|şifrele(?:me|n|yerek)|şifreli|uçtan\s+uca|end[\s-]to[\s-]end|encrypt(?:ed|ion|s)\b/gi;

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === '__tests__' ? [] : sourceFiles(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

/** Açıklama satırları gerçeği anlatmak için bu sözcükleri kullanabilir. */
function withoutComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

it('ekran metinlerinde olmayan bir şifreleme vaat edilmez', () => {
  const claims = [APP, ...sourceFiles(SRC)].flatMap(file =>
    [...withoutComments(fs.readFileSync(file, 'utf8')).matchAll(CLAIM_RE)].map(
      claim => `${path.relative(SRC, file).replace(/\\/g, '/')}: ${claim[0]}`
    )
  );
  expect(claims).toEqual([]);
});
