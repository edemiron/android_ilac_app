import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';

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
  Pressable: 'Pressable',
  TouchableOpacity: 'TouchableOpacity',
  TextInput: 'TextInput',
  ScrollView: 'ScrollView',
  ActivityIndicator: 'ActivityIndicator',
  Alert: { alert: jest.fn() },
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

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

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

    expect(getByText('E-Reçete Hızlı İçe Aktarma')).toBeTruthy();
    expect(getByPlaceholderText(/Sn. Hasta, 9AB87C/i)).toBeTruthy();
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

    const parseBtn = getByText('Reçeteyi Çözümle');
    fireEvent.press(parseBtn);

    await waitFor(() => {
      expect(getByText(/20W0T04/)).toBeTruthy();
      expect(getByText(/BETMIGA 50 MG/)).toBeTruthy();
    });

    const addBtn = getByText('Forma Ekle');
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

    const pasteBtn = getByText('Panodan Yapıştır');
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

    const parseBtn = getByText('Reçeteyi Çözümle');
    fireEvent.press(parseBtn);

    await waitFor(() => {
      expect(getByText(/2QJQRFP/)).toBeTruthy();
      expect(getByText(/PREPAGEL/)).toBeTruthy();
      expect(getByText(/NIMES COMBO/)).toBeTruthy();
      expect(getByText(/LANSOR/)).toBeTruthy();
      expect(getByText(/NAPROSYN CR/)).toBeTruthy();
      expect(getByText(/Reçetedeki Tüm İlaçları Toplu Ekle/)).toBeTruthy();
    });

    const batchAddBtn = getByText(/Reçetedeki Tüm İlaçları Toplu Ekle/);
    fireEvent.press(batchAddBtn);

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalled();
    });

    const alertCalls = (Alert.alert as jest.Mock).mock.calls;
    // If interaction alert was shown, click the confirm button (index 1), then click OK on the success alert
    for (const call of alertCalls) {
      const buttons = call[2];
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
    fireEvent.press(getByText('Reçeteyi Çözümle'));
    await waitFor(() => {
      expect(getByText(/Reçetedeki Tüm İlaçları Toplu Ekle/)).toBeTruthy();
    });
    fireEvent.press(getByText(/Reçetedeki Tüm İlaçları Toplu Ekle/));

    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalled();
    });
    for (const call of (Alert.alert as jest.Mock).mock.calls) {
      const buttons = call[2];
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
});
