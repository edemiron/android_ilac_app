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

jest.mock('react-native', () => ({ Alert: { alert: jest.fn() } }));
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
    result.current.handleSelectEReceteMedicine(
      { name: 'Betmiga', dosage: '50 mg', frequency: 1, instructions },
      '20W0T04'
    );
    expect(mockUpdateFormField).toHaveBeenCalledWith('instruction', expected);
  });
});
