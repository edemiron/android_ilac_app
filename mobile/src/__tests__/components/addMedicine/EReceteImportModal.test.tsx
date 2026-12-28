import React from 'react';
import { render, fireEvent, waitFor, act } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: <T,>(s: T): T => s,
    hairlineWidth: 1,
    absoluteFillObject: {},
  },
  Modal: 'Modal',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  Pressable: 'Pressable',
  TouchableOpacity: 'TouchableOpacity',
  TextInput: 'TextInput',
  ScrollView: 'ScrollView',
  ActivityIndicator: 'ActivityIndicator',
  Keyboard: {
    addListener: jest.fn(() => ({ remove: jest.fn() })),
    dismiss: jest.fn(),
  },
  Platform: { OS: 'android' },
  NativeModules: {
    WidgetDataModule: {
      updateWidgetData: jest.fn(),
    },
  },
}));
const mockShowAlert = jest.fn();
jest.mock('../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert }),
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

// Sayfa kabuğu (ModalSheet) ve düğmeler (ClinicalButton) tema bağlamını okur.
jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: new Proxy({}, { get: () => '#000000' }),
    isDark: false,
  }),
}));

jest.mock('expo-clipboard', () => ({
  getStringAsync: jest.fn(() =>
    Promise.resolve(
      'NUMARANIZ: 20W0T04 - ILACLARINIZ: 2 ADET BETMIGA 50 MG UZATILMIS SALIMLI 30 FILM TABLET (Gunde 1x1.0) - ACIL SIFALAR DILERIZ B002'
    )
  ),
}));

const mockAddMedicine = jest.fn(() => 'test-id');

jest.mock('../../../stores/medicineStore', () => ({
  useMedicineStore: Object.assign(
    jest.fn(() => ({
      medicines: [],
      addMedicine: mockAddMedicine,
      getReminderTimesForMedicine: jest.fn(() => []),
      settings: {},
    })),
    {
      getState: jest.fn(() => ({
        medicines: [],
        addMedicine: mockAddMedicine,
        getReminderTimesForMedicine: jest.fn(() => []),
        settings: {},
      })),
    }
  ),
}));

jest.mock('../../../utils/notifications/schedule', () => ({
  scheduleMedicineNotification: jest.fn(() => Promise.resolve()),
}));

import { EReceteImportModal } from '../../../components/addMedicine/EReceteImportModal';
import * as Clipboard from 'expo-clipboard';

describe('EReceteImportModal', () => {
  const mockColors = {
    primary: '#10B981',
    background: '#0F172A',
    card: '#1E293B',
    text: '#FFFFFF',
    textSecondary: '#94A3B8',
    border: '#334155',
    placeholder: '#64748B',
  } as any;

  const mockOnClose = jest.fn();
  const mockOnSelectMedicine = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders modal when visible is true', () => {
    const { getByText, getByPlaceholderText } = render(
      <EReceteImportModal
        visible={true}
        onClose={mockOnClose}
        onSelectMedicine={mockOnSelectMedicine}
        colors={mockColors}
        language="tr"
      />
    );

    expect(getByText('E-Reçete hızlı içe aktarma')).toBeTruthy();
    expect(getByPlaceholderText(/Sn. Hasta, 9AB87C/i)).toBeTruthy();
  });

  it('klavye açıkken düğmelere ilk dokunuş çalışsın: gövde keyboardShouldPersistTaps="handled" kaydırıcısıdır', () => {
    const { UNSAFE_getByProps } = render(
      <EReceteImportModal
        visible={true}
        onClose={mockOnClose}
        onSelectMedicine={mockOnSelectMedicine}
        colors={mockColors}
        language="tr"
      />
    );

    expect(UNSAFE_getByProps({ keyboardShouldPersistTaps: 'handled' })).toBeTruthy();
  });

  it('parses input text and displays parsed medicine and recipe number', async () => {
    const { getByPlaceholderText, getByText } = render(
      <EReceteImportModal
        visible={true}
        onClose={mockOnClose}
        onSelectMedicine={mockOnSelectMedicine}
        colors={mockColors}
        language="tr"
      />
    );

    const input = getByPlaceholderText(/Sn. Hasta, 9AB87C/i);
    fireEvent.changeText(
      input,
      'NUMARANIZ: 20W0T04 - ILACLARINIZ: 2 ADET BETMIGA 50 MG UZATILMIS SALIMLI 30 FILM TABLET (Gunde 1x1.0) - ACIL SIFALAR DILERIZ B002'
    );

    const parseBtn = getByText('Reçeteyi çözümle');
    fireEvent.press(parseBtn);

    await waitFor(() => {
      expect(getByText(/20W0T04/)).toBeTruthy();
      expect(getByText(/BETMIGA 50 MG/)).toBeTruthy();
    });

    const addBtn = getByText('Forma ekle');
    fireEvent.press(addBtn);

    expect(mockOnSelectMedicine).toHaveBeenCalledWith(
      expect.objectContaining({
        name: expect.stringContaining('BETMIGA 50 MG'),
        frequency: 1,
      }),
      '20W0T04'
    );
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('supports 1-tap paste from clipboard', async () => {
    const { getByText } = render(
      <EReceteImportModal
        visible={true}
        onClose={mockOnClose}
        onSelectMedicine={mockOnSelectMedicine}
        colors={mockColors}
        language="tr"
      />
    );

    const pasteBtn = getByText('Panodan yapıştır');
    fireEvent.press(pasteBtn);

    await waitFor(() => {
      expect(Clipboard.getStringAsync).toHaveBeenCalled();
      expect(getByText(/20W0T04/)).toBeTruthy();
      expect(getByText(/BETMIGA 50 MG/)).toBeTruthy();
    });
  });

  it('renders form badges and handles batch import of all prescription medicines', async () => {
    const mockBatchSuccess = jest.fn();
    const sms =
      'SN. E*** D**** 07.09.2026 TARIHLI E-RECETE NUMARANIZ: 2QJQRFP - ILACLARINIZ: 1 ADET PREPAGEL %1+%5  JEL (40 G TUP) (Gunde 1x1.0), 1 ADET NIMES COMBO 100 MG/ 8 MG 14 TABLET (Gunde 1x1.0), 1 ADET LANSOR 30 MG.28 KAPSUL (Gunde 1x1.0), 1 ADET NAPROSYN CR 750 MG UZATILMIS SALIMLI TABLET (10 TABLET) (Gunde 1x1.0) - ACIL SIFALAR DILERIZ B002';

    const { getByPlaceholderText, getByText } = render(
      <EReceteImportModal
        visible={true}
        onClose={mockOnClose}
        onSelectMedicine={mockOnSelectMedicine}
        onBatchSuccess={mockBatchSuccess}
        colors={mockColors}
        language="tr"
      />
    );

    const input = getByPlaceholderText(/Sn. Hasta, 9AB87C/i);
    fireEvent.changeText(input, sms);

    const parseBtn = getByText('Reçeteyi çözümle');
    fireEvent.press(parseBtn);

    await waitFor(() => {
      expect(getByText(/2QJQRFP/)).toBeTruthy();
      expect(getByText(/PREPAGEL/)).toBeTruthy();
      expect(getByText(/NIMES COMBO/)).toBeTruthy();
      expect(getByText(/LANSOR/)).toBeTruthy();
      expect(getByText(/NAPROSYN CR/)).toBeTruthy();
      expect(getByText(/Reçetedeki tüm ilaçları toplu ekle/)).toBeTruthy();
    });

    const batchAddBtn = getByText(/Reçetedeki tüm ilaçları toplu ekle/);
    fireEvent.press(batchAddBtn);

    await waitFor(() => {
      expect(mockShowAlert).toHaveBeenCalled();
    });

    const alertCalls = mockShowAlert.mock.calls;
    // If interaction alert was shown, click the confirm button (index 1), then click OK on the success alert
    for (const call of alertCalls) {
      const { buttons } = call[0];
      if (buttons && buttons.length > 1 && buttons[1].onPress) {
        buttons[1].onPress();
      } else if (buttons && buttons.length === 1 && buttons[0].onPress) {
        buttons[0].onPress();
      }
    }

    await waitFor(() => {
      expect(mockBatchSuccess).toHaveBeenCalledWith(4);
    });
  });
  it("toplu eklemede reçetedeki tek seferlik adet (1x2) store'a dosageAmount olarak geçer", async () => {
    const mockBatchSuccess = jest.fn();
    const sms =
      'NUMARANIZ: 2QJQRFP - ILACLARINIZ: 1 ADET MAJEZIK (1x2), 1 ADET PAROL (3x1) - ACIL SIFALAR DILERIZ B002';

    const { getByPlaceholderText, getByText } = render(
      <EReceteImportModal
        visible={true}
        onClose={mockOnClose}
        onSelectMedicine={mockOnSelectMedicine}
        onBatchSuccess={mockBatchSuccess}
        colors={mockColors}
        language="tr"
      />
    );

    fireEvent.changeText(getByPlaceholderText(/Sn. Hasta, 9AB87C/i), sms);
    fireEvent.press(getByText('Reçeteyi çözümle'));
    await waitFor(() => {
      expect(getByText(/Reçetedeki tüm ilaçları toplu ekle/)).toBeTruthy();
    });
    fireEvent.press(getByText(/Reçetedeki tüm ilaçları toplu ekle/));

    await waitFor(() => {
      expect(mockShowAlert).toHaveBeenCalled();
    });
    for (const call of mockShowAlert.mock.calls) {
      const { buttons } = call[0];
      if (buttons && buttons.length > 1 && buttons[1].onPress) buttons[1].onPress();
      else if (buttons && buttons.length === 1 && buttons[0].onPress) buttons[0].onPress();
    }

    await waitFor(() => {
      expect(mockBatchSuccess).toHaveBeenCalledWith(2);
    });
    const saved = (mockAddMedicine.mock.calls as unknown as Array<[any]>).map(c => c[0]);
    expect(saved.find(m => /MAJEZIK/.test(m.name))).toMatchObject({
      dosageAmount: '2',
      frequency: 1,
    });
    expect(saved.find(m => /PAROL/.test(m.name))).toMatchObject({
      dosageAmount: '1',
      frequency: 3,
    });
  });

  it('talimat yazmayan ilaç "belirtilmemiş" görünür ve boş kaydedilir; "Tok" yazan korunur', async () => {
    const { getByPlaceholderText, getByText } = render(
      <EReceteImportModal
        visible={true}
        onClose={mockOnClose}
        onSelectMedicine={mockOnSelectMedicine}
        colors={mockColors}
        language="tr"
      />
    );
    fireEvent.changeText(
      getByPlaceholderText(/Sn. Hasta, 9AB87C/i),
      'NUMARANIZ: 2QJQRFP - ILACLARINIZ: 1 ADET BETMIGA 50 MG TABLET (Gunde 1x1.0), 1 ADET PAROL 500 MG TABLET (3x1 Tok) - ACIL SIFALAR DILERIZ B002'
    );
    fireEvent.press(getByText('Reçeteyi çözümle'));
    await waitFor(() => {
      expect(getByText(/Talimat belirtilmemiş/)).toBeTruthy();
    });

    fireEvent.press(getByText(/Reçetedeki tüm ilaçları toplu ekle/));
    await waitFor(() => expect(mockAddMedicine).toHaveBeenCalledTimes(2));

    const saved = (mockAddMedicine.mock.calls as unknown as Array<[any]>).map(c => c[0]);
    expect(saved.find(m => /BETMIGA/.test(m.name)).instructions).toBeUndefined();
    expect(saved.find(m => /PAROL/.test(m.name)).instructions).toBe('after_meal');
  });

  describe('doz kontrolü gereken (needsDoseReview) ilaçlar', () => {
    const renderAndParse = async (sms: string, onBatchSuccess = jest.fn()) => {
      const utils = render(
        <EReceteImportModal
          visible={true}
          onClose={mockOnClose}
          onSelectMedicine={mockOnSelectMedicine}
          onBatchSuccess={onBatchSuccess}
          colors={mockColors}
          language="tr"
        />
      );
      fireEvent.changeText(utils.getByPlaceholderText(/Sn. Hasta, 9AB87C/i), sms);
      fireEvent.press(utils.getByText('Reçeteyi çözümle'));
      await waitFor(() => {
        expect(utils.getByText(/Reçetedeki tüm ilaçları toplu ekle/)).toBeTruthy();
      });
      return { ...utils, onBatchSuccess };
    };

    it('işaretli ilaç kartında uyarı notu gösterilir', async () => {
      const { getByText } = await renderAndParse(
        'NUMARANIZ: 2QJQRFP - ILACLARINIZ: 1 ADET MAJEZIK (1x2), 1 ADET PAROL 500 MG TABLET (1x12) - ACIL SIFALAR DILERIZ B002'
      );
      expect(getByText(/"1x12" yazıyor; tek seferde kaç adet/)).toBeTruthy();
    });

    it('toplu ekleme işaretli ilacı KAYDETMEZ, modalı açık tutar ve kalanları listede bırakır', async () => {
      const { getByText, queryByText, onBatchSuccess } = await renderAndParse(
        'NUMARANIZ: 2QJQRFP - ILACLARINIZ: 1 ADET MAJEZIK (1x2), 1 ADET PAROL 500 MG TABLET (1x12) - ACIL SIFALAR DILERIZ B002'
      );
      fireEvent.press(getByText(/Reçetedeki tüm ilaçları toplu ekle/));

      await waitFor(() => {
        expect(mockShowAlert).toHaveBeenCalled();
      });
      for (const call of mockShowAlert.mock.calls) {
        const { buttons } = call[0];
        if (buttons && buttons.length > 1 && buttons[1].onPress) buttons[1].onPress();
      }
      await waitFor(() => {
        expect(mockAddMedicine).toHaveBeenCalledTimes(1);
      });
      const saved = (mockAddMedicine.mock.calls as unknown as Array<[any]>).map(c => c[0]);
      expect(saved[0].name).toMatch(/MAJEZIK/);
      expect(saved.some(m => /PAROL/.test(m.name))).toBe(false);

      const successCall = mockShowAlert.mock.calls.find(c =>
        String(c[0].message).includes('1 ilacın dozu kontrol gerektiriyor')
      );
      expect(successCall).toBeDefined();
      act(() => {
        successCall![0].buttons[0].onPress();
      });

      expect(mockOnClose).not.toHaveBeenCalled();
      expect(onBatchSuccess).toHaveBeenCalledWith(1, 1);
      await waitFor(() => {
        expect(queryByText(/MAJEZIK/)).toBeNull();
        expect(getByText(/PAROL 500 MG/)).toBeTruthy();
      });
    });

    it('hepsi işaretliyse hiçbir şey kaydedilmez ve "Doz kontrolü gerekli" uyarısı çıkar', async () => {
      const { getByText, onBatchSuccess } = await renderAndParse(
        'NUMARANIZ: 2QJQRFP - ILACLARINIZ: 1 ADET PAROL 500 MG TABLET (1x12), 1 ADET MAJEZIK (12x1) - ACIL SIFALAR DILERIZ B002'
      );
      fireEvent.press(getByText(/Reçetedeki tüm ilaçları toplu ekle/));

      await waitFor(() => {
        expect(mockShowAlert).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'Doz kontrolü gerekli',
            message: expect.stringContaining('tek tek ekleyin'),
          })
        );
      });
      expect(mockAddMedicine).not.toHaveBeenCalled();
      expect(onBatchSuccess).not.toHaveBeenCalled();
    });
  });
});
