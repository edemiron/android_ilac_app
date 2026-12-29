/**
 * PDF raporunda kullanım talimatı okunur metindir; ham kod ("any_time") sızmaz.
 */
const mockGeneratePDF = jest.fn((_options: { html: string }) =>
  Promise.resolve({ filePath: '/tmp/rapor.pdf' })
);
jest.mock('react-native-html-to-pdf', () => ({
  generatePDF: (options: { html: string }) => mockGeneratePDF(options),
}));
jest.mock('react-native-share', () => ({ __esModule: true, default: { open: jest.fn() } }));
jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));
jest.mock('../../stores/symptomStore', () => ({}));

import { generatePDFReport, prepareReportData } from '../../services/pdfReportService';
import type { Medicine, MedicineInstruction, UserSettings } from '../../types';

async function renderReport(
  instructions: MedicineInstruction | undefined,
  language: 'tr' | 'en',
  overrides: Partial<Medicine> = {}
): Promise<string> {
  const medicine = {
    id: 'm1',
    name: 'Parol',
    dosage: '500 mg',
    frequency: 1,
    instructions,
    color: '#000000',
    startDate: '2026-12-01T00:00:00.000Z',
    isActive: true,
    ...overrides,
  } as Medicine;
  const data = prepareReportData([medicine], [], {} as UserSettings, 100, 0, 7);
  await generatePDFReport(data, { days: 7, includeDetails: false, language });
  return mockGeneratePDF.mock.calls[0][0].html;
}

describe('pdfReportService — kullanım talimatı', () => {
  beforeEach(() => mockGeneratePDF.mockClear());

  it.each([
    ['tr', 'Herhangi bir zaman'],
    ['en', 'Any time'],
  ] as const)('any_time %s raporunda "%s" yazar', async (language, label) => {
    const html = await renderReport('any_time', language);
    expect(html).toContain(label);
    expect(html).not.toContain('any_time');
  });

  it('talimatsız ilaçta talimat metni hiç yazılmaz', async () => {
    const html = await renderReport(undefined, 'tr');
    expect(html).toContain('Parol');
    expect(html).not.toMatch(/Tok Karnına|Herhangi bir zaman|undefined/);
  });

  it('yarım dozdan kalan stoku rapor diline göre yazar', async () => {
    const stocked = { stockEnabled: true, stockCount: 9.5 };
    expect(await renderReport(undefined, 'tr', stocked)).toContain('Stok: 9,5');
    mockGeneratePDF.mockClear();
    expect(await renderReport(undefined, 'en', stocked)).toContain('Stock: 9.5');
  });
});

describe('pdfReportService — kaydı eksik dönem', () => {
  beforeEach(() => mockGeneratePDF.mockClear());

  const htmlOf = async (adherenceRate: number | null, coverageNote?: string) => {
    const data = prepareReportData([], [], {} as UserSettings, adherenceRate, 0, 7);
    await generatePDFReport(
      { ...data, coverageNote },
      { days: 7, includeDetails: false, language: 'tr' }
    );
    return mockGeneratePDF.mock.calls[0][0].html;
  };

  it('kayıt yoksa oran uydurulmaz, çizgi yazılır', async () => {
    const html = await htmlOf(null);
    expect(html).toContain('—');
    expect(html).not.toMatch(/null|NaN/);
    expect(html).not.toMatch(/(?:%\s*100|100\s*%)\s*</);
  });

  it('orana girmeyen dozların notu, HTML’e çevrilerek yazılır', async () => {
    const html = await htmlOf(80, '4 dozun kaydı yok <b>');
    expect(html).toContain('4 dozun kaydı yok &lt;b&gt;');
  });
});
