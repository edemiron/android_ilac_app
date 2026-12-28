/**
 * Barkod araması: katalog istemciden YAZILMAZ (`firestore.rules` globalMedicines
 * `allow write: if false`). Yazma beklenseydi çevrimdışı arama askıda kalırdı.
 */
import { getDocs, setDoc } from 'firebase/firestore';
import { searchByBarcode } from '../../services/medicineSearchOrchestrator';
import { searchTITCKCache } from '../../services/turkishMedicineService';

jest.mock('firebase/firestore', () => ({
  collection: jest.fn(),
  doc: jest.fn(() => ({ id: 'yeni' })),
  getDoc: jest.fn(),
  getDocs: jest.fn(),
  setDoc: jest.fn(() => new Promise(() => {})),
  query: jest.fn(),
  where: jest.fn(),
  orderBy: jest.fn(),
  limit: jest.fn(),
  Timestamp: { now: () => ({ toDate: () => new Date() }) },
}));
jest.mock('../../config/firebase', () => ({ db: {} }));
jest.mock('../../utils/logger', () => ({
  createScopedLogger: () => ({
    debug: jest.fn(),
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
  }),
}));
jest.mock('../../services/turkishMedicineService', () => ({
  searchTITCKCache: jest.fn(),
  searchTITCKAutocomplete: jest.fn(),
}));

const BARCODE = '8699514010012';

describe('searchByBarcode', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getDocs as jest.Mock).mockResolvedValue({ empty: true, docs: [] });
    (searchTITCKCache as jest.Mock).mockResolvedValue(null);
  });

  it('TİTCK listesinde bulunan ilacı kataloğa yazmayı beklemeden döndürür', async () => {
    (searchTITCKCache as jest.Mock).mockResolvedValue({ name: 'PAROL', dosage: '500 mg' });

    const result = await Promise.race([
      searchByBarcode(BARCODE),
      new Promise(resolve => setTimeout(() => resolve('askıda kaldı'), 200)),
    ]);

    expect(result).toMatchObject({
      success: true,
      source: 'titck_cache',
      medicine: { name: 'PAROL' },
    });
    expect(setDoc).not.toHaveBeenCalled();
  });

  it('doğrulanmış katalogda varsa TİTCK listesine bakmaz', async () => {
    (getDocs as jest.Mock).mockResolvedValue({
      empty: false,
      docs: [{ id: 'k1', data: () => ({ name: 'KATALOG' }) }],
    });

    const result = await searchByBarcode(BARCODE);
    expect(result).toMatchObject({ success: true, source: 'firebase', medicine: { id: 'k1' } });
    expect(searchTITCKCache).not.toHaveBeenCalled();
  });

  it('hiçbir kaynakta yoksa elle girişe yönlendirir', async () => {
    const result = await searchByBarcode(BARCODE);
    expect(result).toMatchObject({ success: false, source: 'manual', confidence: 0 });
  });
});
