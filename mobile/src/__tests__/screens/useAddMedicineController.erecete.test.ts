/**
 * E-reçeteden forma aktarım: talimatsız ilaç, formda önceden duran talimatı devralmaz.
 */
import { renderHook } from '@testing-library/react-native';

const mockUpdateFormField = jest.fn();
const mockAddMedicineData = {
  formState: { name: '', category: undefined, barcode: undefined, instruction: 'after_meal' },
  isEditing: false,
  t: (key: string) => key,
  updateFormField: mockUpdateFormField,
  handleMedicineFormChange: jest.fn(),
  handleDosageAmountChange: jest.fn(),
  handleAutoTimes: jest.fn(),
};

const mockShowAlert = jest.fn();
jest.mock('../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert }),
}));
jest.mock('../../hooks/useAddMedicine', () => ({ useAddMedicine: () => mockAddMedicineData }));
jest.mock('../../stores/medicineStore', () => ({ useMedicineStore: () => ({ medicines: [] }) }));

import { useAddMedicineController } from '../../screens/AddMedicineScreen/hooks/useAddMedicineController';

describe('handleSelectEReceteMedicine — kullanım talimatı', () => {
  beforeEach(() => mockUpdateFormField.mockClear());

  it.each([
    [undefined, 'any_time'],
    ['after_meal', 'after_meal'],
  ] as const)('reçete talimatı %p -> form %s', (instructions, expected) => {
    const { result } = renderHook(() => useAddMedicineController());
    result.current.handleSelectEReceteMedicine({
      name: 'Betmiga',
      dosage: '50 mg',
      frequency: 1,
      instructions,
    });
    expect(mockUpdateFormField).toHaveBeenCalledWith('instruction', expected);
  });

  it('dozu belirsiz ilaç forma alınınca kullanıcı uyarılır', () => {
    const { result } = renderHook(() => useAddMedicineController());
    result.current.handleSelectEReceteMedicine({
      name: 'Betmiga',
      dosage: '50 mg',
      frequency: 1,
      needsDoseReview: true,
      doseReviewNote: 'Doz okunamadı.',
    });
    expect(mockShowAlert).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Dozu kontrol edin', message: 'Doz okunamadı.' })
    );
  });
});
