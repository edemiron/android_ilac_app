import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  ScrollView: 'ScrollView',
  AccessibilityInfo: { setAccessibilityFocus: jest.fn() },
  findNodeHandle: () => 1,
  StyleSheet: {
    create: <T,>(s: T): T => s,
    flatten: <T,>(s: T): T => s,
    hairlineWidth: 1,
  },
  Modal: 'Modal',
  TouchableOpacity: 'TouchableOpacity',
  ActivityIndicator: 'ActivityIndicator',
  Linking: {
    canOpenURL: jest.fn().mockResolvedValue(true),
    openURL: jest.fn().mockResolvedValue(true),
  },
  Vibration: {
    vibrate: jest.fn(),
    cancel: jest.fn(),
  },
  Platform: {
    OS: 'android',
    select: (objs: any) => objs.android || objs.default,
  },
}));
const mockShowAlert = jest.fn();
jest.mock('../../../contexts/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert, hideAlert: jest.fn() }),
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

// Kapat düğmesi ortak ClinicalButton; o da temayı okur.
jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: { text: '#FFFFFF', outline: '#475569', error: '#FCA5A5', primary: '#10B981' },
    isDark: true,
  }),
}));

jest.mock('../../../services/caregiverService', () => ({
  sendEmergencySosToCaregivers: jest.fn().mockResolvedValue({
    success: true,
    sentCount: 2,
    alertId: 'sos_123',
  }),
}));

jest.mock('../../../utils/alarmSoundManager', () => ({
  playAlarmSound: jest.fn().mockResolvedValue(undefined),
  stopAlarmSound: jest.fn().mockResolvedValue(undefined),
}));

import { EmergencySosModal } from '../../../components/common/EmergencySosModal';
import { Linking, Vibration } from 'react-native';
import { sendEmergencySosToCaregivers } from '../../../services/caregiverService';
import { playAlarmSound, stopAlarmSound } from '../../../utils/alarmSoundManager';

describe('EmergencySosModal', () => {
  const mockColors = {
    primary: '#10B981',
    background: '#0F172A',
    card: '#1E293B',
    text: '#FFFFFF',
    textSecondary: '#94A3B8',
    border: '#334155',
    error: '#FCA5A5',
    outline: '#475569',
  } as any;

  const mockOnClose = jest.fn();
  const mockOnNavigateToPharmacy = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders modal with emergency action buttons', () => {
    const { getByText } = render(
      <EmergencySosModal
        visible={true}
        onClose={mockOnClose}
        userId="patient_123"
        userName="Enes"
        caregiverPhone="05551234567"
        onNavigateToPharmacy={mockOnNavigateToPharmacy}
        colors={mockColors}
        language="tr"
      />
    );

    expect(getByText('Acil durum ve SOS merkezi')).toBeTruthy();
    expect(getByText('112 Acil Çağrı Merkezi')).toBeTruthy();
    expect(getByText('Yakınlarıma acil bildirim gönder')).toBeTruthy();
    expect(getByText('Kayıtlı yakınını ya da bakıcıyı ara')).toBeTruthy();
    expect(getByText('Nöbetçi eczane')).toBeTruthy();
    expect(getByText('Sesli siren çal')).toBeTruthy();
  });

  it('dials 112 directly on tap', async () => {
    const { getByText } = render(
      <EmergencySosModal
        visible={true}
        onClose={mockOnClose}
        userId="patient_123"
        userName="Enes"
        caregiverPhone="05551234567"
        colors={mockColors}
        language="tr"
      />
    );

    const call112Btn = getByText('112 Acil Çağrı Merkezi');
    fireEvent.press(call112Btn);

    await waitFor(() => {
      expect(Linking.openURL).toHaveBeenCalledWith('tel:112');
    });
  });

  it('calls registered caregiver directly on tap', async () => {
    const { getByText } = render(
      <EmergencySosModal
        visible={true}
        onClose={mockOnClose}
        userId="patient_123"
        userName="Enes"
        caregiverPhone="05551234567"
        colors={mockColors}
        language="tr"
      />
    );

    const callCaregiverBtn = getByText('Kayıtlı yakınını ya da bakıcıyı ara');
    fireEvent.press(callCaregiverBtn);

    await waitFor(() => {
      expect(Linking.openURL).toHaveBeenCalledWith('tel:+905551234567');
    });
  });

  it('sends emergency SOS to active caregivers with haptic feedback', async () => {
    const { getByText } = render(
      <EmergencySosModal
        visible={true}
        onClose={mockOnClose}
        userId="patient_123"
        userName="Enes"
        caregiverPhone="05551234567"
        colors={mockColors}
        language="tr"
      />
    );

    const sendSosBtn = getByText('Yakınlarıma acil bildirim gönder');
    fireEvent.press(sendSosBtn);

    await waitFor(() => {
      expect(sendEmergencySosToCaregivers).toHaveBeenCalledWith(
        'patient_123',
        'Enes',
        expect.stringContaining('Acil Durum')
      );
      expect(Vibration.vibrate).toHaveBeenCalled();
      expect(mockShowAlert).toHaveBeenCalledWith(
        expect.objectContaining({
          title: expect.stringContaining('SOS Bildirimi İletildi'),
          message: expect.stringContaining('2 bağlı bakıcınıza'),
        })
      );
      expect(getByText('Yakınlarınıza acil bildirim iletildi')).toBeTruthy();
    });
  });

  it("ulaştığı doğrulanamayan SOS'ta 'iletildi' demez, 112'yi aramayı önerir", async () => {
    (sendEmergencySosToCaregivers as jest.Mock).mockResolvedValueOnce({
      success: false,
      sentCount: 0,
      reason: 'unconfirmed',
    });
    (Linking.canOpenURL as jest.Mock).mockResolvedValue(true);
    const { getByText, queryByText } = render(
      <EmergencySosModal
        visible={true}
        onClose={mockOnClose}
        userId="patient_123"
        userName="Enes"
        colors={mockColors}
        language="tr"
      />
    );

    fireEvent.press(getByText('Yakınlarıma acil bildirim gönder'));

    await waitFor(() => expect(mockShowAlert).toHaveBeenCalled());
    const { title, message, buttons } = mockShowAlert.mock.calls[0][0];
    expect(title).toBe('SOS Ulaşmamış Olabilir');
    expect(message).toContain('112');
    expect(queryByText('Yakınlarınıza acil bildirim iletildi')).toBeNull();

    buttons.find((b: { text: string }) => b.text === "112'yi Ara").onPress();
    await waitFor(() => expect(Linking.openURL).toHaveBeenCalledWith('tel:112'));
  });

  it('ikinci deneme başarısız olursa önceki "iletildi" durumu ekranda kalmaz', async () => {
    const { getByText, findByText, queryByText } = render(
      <EmergencySosModal
        visible={true}
        onClose={mockOnClose}
        userId="patient_123"
        userName="Enes"
        colors={mockColors}
        language="tr"
      />
    );
    fireEvent.press(getByText('Yakınlarıma acil bildirim gönder'));
    const sent = await findByText('Yakınlarınıza acil bildirim iletildi');

    (sendEmergencySosToCaregivers as jest.Mock).mockResolvedValueOnce({
      success: false,
      sentCount: 0,
      reason: 'unconfirmed',
    });
    fireEvent.press(sent);

    await findByText('Yakınlarıma acil bildirim gönder');
    expect(queryByText('Yakınlarınıza acil bildirim iletildi')).toBeNull();
  });

  it('toggles panic siren with loud audio and vibration pattern', () => {
    const { getByText } = render(
      <EmergencySosModal
        visible={true}
        onClose={mockOnClose}
        userId="patient_123"
        userName="Enes"
        colors={mockColors}
        language="tr"
      />
    );

    const sirenBtn = getByText('Sesli siren çal');
    fireEvent.press(sirenBtn);

    expect(playAlarmSound).toHaveBeenCalledWith(100, 'urgent_alert', true);
    expect(Vibration.vibrate).toHaveBeenCalled();

    // Toggle off
    fireEvent.press(sirenBtn);
    expect(stopAlarmSound).toHaveBeenCalled();
    expect(Vibration.cancel).toHaveBeenCalled();
  });

  it('stops siren sound when modal is closed', () => {
    const { getByText } = render(
      <EmergencySosModal
        visible={true}
        onClose={mockOnClose}
        userId="patient_123"
        userName="Enes"
        colors={mockColors}
        language="tr"
      />
    );

    // Start siren
    const sirenBtn = getByText('Sesli siren çal');
    fireEvent.press(sirenBtn);
    expect(playAlarmSound).toHaveBeenCalledWith(100, 'urgent_alert', true);

    // Close modal
    const closeBtn = getByText('Kapat, yanlışlıkla bastım');
    fireEvent.press(closeBtn);

    expect(stopAlarmSound).toHaveBeenCalled();
    expect(Vibration.cancel).toHaveBeenCalled();
    expect(mockOnClose).toHaveBeenCalled();
  });

  describe('erişilebilirlik ve hata yolları (cihaz incelemesi P1-6)', () => {
    const renderModal = () =>
      render(
        <EmergencySosModal
          visible={true}
          onClose={mockOnClose}
          userId="patient_123"
          userName="Enes"
          caregiverPhone="05551234567"
          onNavigateToPharmacy={mockOnNavigateToPharmacy}
          colors={mockColors}
          language="tr"
        />
      );

    it('başlık header rolü taşır, ana eylemler button rolü ve Türkçe ad taşır', () => {
      const { getByRole, getByLabelText } = renderModal();
      expect(getByRole('header')).toBeTruthy();
      expect(getByLabelText('112 Acil Çağrı Merkezini ara').props.accessibilityRole).toBe('button');
      expect(getByLabelText('Yakınlarıma acil bildirim gönder').props.accessibilityRole).toBe(
        'button'
      );
      expect(getByLabelText('Sesli siren çal').props.accessibilityRole).toBe('button');
    });

    it('112: canOpenURL false ise kullanıcıya numarayı elle çevirmesi söylenir', async () => {
      (Linking.canOpenURL as jest.Mock).mockResolvedValueOnce(false);
      const { getByLabelText } = renderModal();
      fireEvent.press(getByLabelText('112 Acil Çağrı Merkezini ara'));
      await waitFor(() =>
        expect(mockShowAlert).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'Arama Başlatılamadı',
            message: expect.stringContaining('112'),
          })
        )
      );
    });

    it('112: ilk deneme istisna verir ve yeniden deneme de başarısızsa hata SESSİZ KALMAZ', async () => {
      (Linking.canOpenURL as jest.Mock).mockRejectedValueOnce(new Error('boom'));
      (Linking.openURL as jest.Mock).mockRejectedValueOnce(new Error('no dialer'));
      const { getByLabelText } = renderModal();
      fireEvent.press(getByLabelText('112 Acil Çağrı Merkezini ara'));
      await waitFor(() =>
        expect(mockShowAlert).toHaveBeenCalledWith(
          expect.objectContaining({ title: 'Arama Başlatılamadı' })
        )
      );
    });

    it('112: ilk deneme istisna verir ama yeniden deneme çalışırsa uyarı gösterilmez', async () => {
      (Linking.canOpenURL as jest.Mock).mockRejectedValueOnce(new Error('boom'));
      (Linking.openURL as jest.Mock).mockResolvedValueOnce(true);
      const { getByLabelText } = renderModal();
      fireEvent.press(getByLabelText('112 Acil Çağrı Merkezini ara'));
      await waitFor(() => expect(Linking.openURL).toHaveBeenCalledWith('tel:112'));
      expect(mockShowAlert).not.toHaveBeenCalled();
    });

    const flat = (style: unknown): Record<string, any> =>
      Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

    it('küçük yükseklikte kaydırılabilir: kaydırma çubuğu görünür, kart yüksekliği sınırlı', () => {
      const { UNSAFE_root } = renderModal();
      const scroll = UNSAFE_root.findByType('ScrollView');
      expect(scroll.props.showsVerticalScrollIndicator).toBe(true);
      expect(scroll.props.persistentScrollbar).toBe(true);
      const card = flat(scroll.props.style);
      expect(card.flexGrow).toBe(0);
      expect(card.maxHeight).toBe('92%');
    });

    it('güvenli alan: kaplama üstte, sheet içeriği altta boşluk bırakır', () => {
      const { UNSAFE_root } = renderModal();
      const modal = UNSAFE_root.findByType('Modal');
      const overlay = modal.children[0] as any;
      // jest.setup safe-area mock'u insets = 0 -> 20 + 0
      expect(flat(overlay.props.style).paddingTop).toBe(20);
      // Alttan açılan sheet: alt boşluk içerikte, max(inset, 12) + 12.
      const scroll = UNSAFE_root.findByType('ScrollView');
      expect(flat(scroll.props.contentContainerStyle).paddingBottom).toBe(24);
    });

    it('112 pencerenin tek dolgulu kırmızı düğmesidir; diğer eylemler dolgusuz satırdır', () => {
      const { getByLabelText } = renderModal();
      expect(flat(getByLabelText('112 Acil Çağrı Merkezini ara').props.style).backgroundColor).toBe(
        mockColors.error
      );
      for (const label of ['Yakınlarıma acil bildirim gönder', 'Sesli siren çal']) {
        const row = flat(getByLabelText(label).props.style);
        expect(row.backgroundColor).toBeUndefined();
        expect(row.minHeight).toBeGreaterThanOrEqual(48);
      }
    });

    it('Kapat düğmesi >= 48dp ve tüm metinler >= 14sp', () => {
      const { getByLabelText, UNSAFE_root } = renderModal();
      const close = getByLabelText('Kapat, yanlışlıkla bastım');
      expect(flat(close.props.style).minHeight).toBeGreaterThanOrEqual(48);
      for (const t of UNSAFE_root.findAllByType('Text')) {
        const s = flat(t.props.style);
        if (typeof s.fontSize === 'number') {
          expect(s.fontSize).toBeGreaterThanOrEqual(14);
          if (typeof s.lineHeight === 'number')
            expect(s.lineHeight).toBeGreaterThanOrEqual(s.fontSize);
        }
      }
    });

    it('SOS gönderilirken düğme busy+disabled bildirir', async () => {
      let resolveSend: (v: unknown) => void = () => {};
      (sendEmergencySosToCaregivers as jest.Mock).mockImplementationOnce(
        () =>
          new Promise(r => {
            resolveSend = r;
          })
      );
      const { getByLabelText } = renderModal();
      fireEvent.press(getByLabelText('Yakınlarıma acil bildirim gönder'));
      await waitFor(() => {
        const btn = getByLabelText('Yakınlarıma acil bildirim gönderiliyor');
        expect(btn.props.accessibilityState).toEqual({ busy: true, disabled: true });
      });
      resolveSend({ success: true, sentCount: 1 });
    });
  });
});
