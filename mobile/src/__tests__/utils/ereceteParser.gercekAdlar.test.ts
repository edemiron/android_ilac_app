/**
 * ereceteParser — gerçek ticari adlarla toplu sınama.
 *
 * Bölme kuralları sözcük listelerine dayanır; elle seçilmiş birkaç ad, bir kuralın gerçek bir
 * ilacı yuttuğunu göstermez. TİTCK listesinden örneklenen her ad çok ilaçlı satırda denenir:
 * ya ayrı ilaç olarak okunmalı ya da kullanıcıya sorulmalıdır.
 */
import titck from '../../assets/data/titck_medicines.json';
import { parseEReceteInput } from '../../utils/ereceteParser';

const SAMPLE_STEP = 10;
const names = [
  ...new Set(Object.values(titck as Record<string, { name: string }>).map(m => m.name.trim())),
].filter(name => /^[A-ZÇĞİÖŞÜ].*\d\s*MG\b/.test(name));
const sample = names.filter((_, i) => i % SAMPLE_STEP === 0);

/** Ad ayrı bir ilaç olarak çıkmıyorsa ve kullanıcıya da sorulmuyorsa satır döner. */
function silentLosses(toLine: (name: string) => string, expectedCount: number): string[] {
  return sample.map(toLine).filter(line => {
    const meds = parseEReceteInput(line)!.medicines;
    return meds.length < expectedCount && !meds.some(m => m.needsDoseReview);
  });
}

it('örneklem boş değildir', () => {
  expect(sample.length).toBeGreaterThan(500);
});

it.each([
  ['dozu yazan ikinci ilaç', 2, (name: string) => `PAROL 500 MG 3x1, ${name} 2x1`],
  ['dozu yazmayan ikinci ilaç', 2, (name: string) => `PAROL 500 MG 3x1, ${name}`],
  [
    'dozu yazmayan ilaçtan sonraki üçüncü ilaç',
    3,
    (name: string) => `PAROL 500 MG 3x1, MAJEZIK 100 MG, ${name} 2x1`,
  ],
])('%s sessizce kaybolmaz ya da birleşmez', (_, count, toLine) => {
  expect(silentLosses(toLine, count)).toEqual([]);
});
