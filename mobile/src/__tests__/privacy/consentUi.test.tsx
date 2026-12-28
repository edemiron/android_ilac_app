/* global setImmediate */
/**
 * Rıza arayüzü: soru doğru anda çıkar, ret de kabul kadar kolaydır, geri alma çalışır.
 */
import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { Linking, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  Modal: 'Modal',
  ScrollView: 'ScrollView',
  Pressable: 'Pressable',
  TouchableOpacity: 'TouchableOpacity',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  ActivityIndicator: 'ActivityIndicator',
  Switch: 'Switch',
  StyleSheet: {
    create: <T,>(styles: T): T => styles,
    flatten: (style: unknown) => Object.assign({}, ...[style].flat(3).filter(Boolean)),
    absoluteFill: {},
    hairlineWidth: 1,
  },
  Platform: { OS: 'android', select: (options: Record<string, unknown>) => options.android },
  Linking: { openURL: jest.fn() },
  useWindowDimensions: () => ({ width: 360, height: 800, fontScale: 1, scale: 2 }),
}));
jest.mock('../../config/legal', () => {
  const actual = jest.requireActual('../../config/legal');
  const mockLegal = { url: '', approved: false };
  // `{ ...actual, get X() }` yazılamaz: Babel yayma işleminde getter'ı bir kez okuyup sabitler.
  return Object.defineProperties(
    { __esModule: true, __mock: mockLegal },
    {
      CONSENT_TEXT_VERSION: { get: () => actual.CONSENT_TEXT_VERSION },
      PRIVACY_POLICY_URL: { get: () => mockLegal.url },
      CONSENT_TEXT_APPROVED: { get: () => mockLegal.approved },
      isPrivacyPolicyAvailable: {
        get: () => () => actual.isPrivacyPolicyAvailable(mockLegal.url),
      },
    }
  );
});
const mockLanguage = { language: 'tr' };
jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: mockLanguage.language, t: (key: string) => key }),
}));
const mockSyncFromCloud = jest.fn();
const mockMedicines = { list: [{ id: 'm1' }] as unknown[] };
jest.mock('../../stores/medicineStore', () => {
  const state = () => ({
    medicines: mockMedicines.list,
    syncFromCloud: mockSyncFromCloud,
    syncToCloud: jest.fn().mockResolvedValue(undefined),
  });
  return {
    useMedicineStore: Object.assign((select: (s: unknown) => unknown) => select(state()), {
      getState: state,
      setState: jest.fn(),
    }),
  };
});
const mockHasCloudCopy = jest.fn();
const mockDeleteAllUserData = jest.fn();
jest.mock('../../services/firestoreSync', () => ({
  hasCloudCopy: (...a: unknown[]) => mockHasCloudCopy(...a),
  deleteAllUserData: (...a: unknown[]) => mockDeleteAllUserData(...a),
}));
const mockShowConfirm = jest.fn();
const mockShowError = jest.fn();
const mockShowInfo = jest.fn();
jest.mock('../../contexts/AlertContext', () => ({
  useAlert: () => ({
    showConfirm: mockShowConfirm,
    showError: mockShowError,
    showInfo: mockShowInfo,
  }),
}));
jest.mock('../../contexts/ThemeContext', () => {
  const { mockUseTheme } = require('../helpers/themeMock');
  return {
    ...(jest.requireActual('../../contexts/ThemeContext') as object),
    useTheme: () => mockUseTheme(),
  };
});

import { CloudConsentGate } from '../../components/privacy/CloudConsentGate';
import { ConsentPromptHost } from '../../components/privacy/ConsentPromptHost';
import { getConsentCopy } from '../../components/privacy/consentCopy';
import { isPrivacyPolicyAvailable } from '../../config/legal';
import { lightColors } from '../../contexts/ThemeContext';
import { logoutMessage } from '../../hooks/useSettingsHelpers';
import { CloudSyncOffNotice } from '../../screens/CaregiverScreen/components/CloudSyncOffNotice';
import { PrivacySection } from '../../screens/SettingsScreen/components/PrivacySection';
import { closeConsentPrompt, requestConsent } from '../../services/consentPrompt';
import {
  __reloadConsentsForTests,
  getConsentStatus,
  loadConsents,
  setActiveConsentUser,
} from '../../stores/consentStore';
import { grantConsent, revokeConsent } from '../helpers/consent';

const mockLegal = jest.requireMock('../../config/legal').__mock as {
  url: string;
  approved: boolean;
};
const USER = 'test-user';
const gate = () => (
  <CloudConsentGate>
    <Text>Ana ekran</Text>
  </CloudConsentGate>
);
/** Sayıyla denetlenir: `toBeNull` ve `toHaveLength` düşerken bütün React ağacını yazdırır ve süreyi doldurur. */
const gateCloses = () =>
  waitFor(() => expect(screen.queryAllByTestId('cloud-consent-gate').length).toBe(0));

beforeEach(async () => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
  mockSyncFromCloud.mockResolvedValue(undefined);
  mockMedicines.list = [{ id: 'm1' }];
  mockHasCloudCopy.mockResolvedValue(false);
  mockDeleteAllUserData.mockResolvedValue(undefined);
  mockLegal.url = '';
  mockLegal.approved = false;
  mockLanguage.language = 'tr';
  await AsyncStorage.clear();
  __reloadConsentsForTests();
  setActiveConsentUser(USER);
  await loadConsents();
});
afterEach(() => act(() => closeConsentPrompt(false)));

describe('CloudConsentGate — girişte sorulan eşitleme rızası', () => {
  it('karar yokken sorar; ret kaydedilir, eşitleme başlamaz, ana ekran açılır', async () => {
    render(gate());
    expect(screen.getByText('Verileriniz hesabınıza kopyalansın mı?')).toBeTruthy();
    fireEvent.press(screen.getByText('İzin vermiyorum'));
    await gateCloses();
    expect(getConsentStatus('cloudSync', USER)).toBe('denied');
    expect(mockSyncFromCloud).not.toHaveBeenCalled();
    expect(screen.getByText('Ana ekran')).toBeTruthy();
  });

  it('kabul edilince eşitleme hemen başlar', async () => {
    render(gate());
    fireEvent.press(screen.getByText('İzin veriyorum'));
    await waitFor(() => expect(mockSyncFromCloud).toHaveBeenCalledTimes(1));
    expect(getConsentStatus('cloudSync', USER)).toBe('granted');
  });

  describe('bulutta eski kopya varken izin verilmezse', () => {
    const question = 'Buluttaki eski kopya da silinsin mi?';
    const deny = async () => {
      render(gate());
      fireEvent.press(screen.getByText('İzin vermiyorum'));
      return screen.findByText(question);
    };
    beforeEach(() => mockHasCloudCopy.mockResolvedValue(true));

    it('silinsin mi diye sorar; "Kalsın" hiçbir şey silmez', async () => {
      await deny();
      expect(getConsentStatus('cloudSync', USER)).toBe('denied');
      fireEvent.press(screen.getByText('Kalsın'));
      await gateCloses();
      expect(mockDeleteAllUserData).not.toHaveBeenCalled();
    });

    it('"Kopyayı sil" buluttakini siler ve ana ekrana döner', async () => {
      await deny();
      mockHasCloudCopy.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
      fireEvent.press(screen.getByText('Kopyayı sil'));
      await gateCloses();
      expect(mockDeleteAllUserData).toHaveBeenCalledWith(USER);
    });

    it('silinemezse söyler, soru açık kalır', async () => {
      await deny();
      mockHasCloudCopy.mockRejectedValue(new Error('unavailable'));
      fireEvent.press(screen.getByText('Kopyayı sil'));
      expect(await screen.findByText(/Kopya silinemedi/)).toBeTruthy();
      expect(screen.getByText(question)).toBeTruthy();
    });

    it('telefonda ilaç yoksa kaydın tamamen kaybolacağını söyler', async () => {
      mockMedicines.list = [];
      await deny();
      expect(screen.getByText(/tamamen kaybolur ve geri getirilemez/)).toBeTruthy();
    });

    it('bu arada hesap değişirse yeni hesaba eski soru sorulmaz', async () => {
      await deny();
      act(() => setActiveConsentUser('guest_local_user'));
      expect(screen.queryByText(question)).toBeNull();
    });
  });

  it('bulut denetlenemezse kişi soruda takılı kalmaz', async () => {
    mockHasCloudCopy.mockRejectedValue(new Error('unavailable'));
    render(gate());
    fireEvent.press(screen.getByText('İzin vermiyorum'));
    await gateCloses();
  });

  it('SOS çağrısının izinden bağımsız gittiğini söyler', () => {
    render(gate());
    expect(screen.getByText(/SOS.*çağrınız yine bakıcınıza gider/)).toBeTruthy();
  });

  it('kararı verilmiş kişiye yeniden sorulmaz', () => {
    revokeConsent('cloudSync');
    render(gate());
    expect(screen.queryByTestId('cloud-consent-gate')).toBeNull();
  });

  it('misafire sorulmaz: verisi zaten buluta gitmiyor', () => {
    setActiveConsentUser('guest_local_user');
    render(gate());
    expect(screen.queryByTestId('cloud-consent-gate')).toBeNull();
  });

  it('kayıt başarısızsa soru açık kalır ve söylenir', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk'));
    render(gate());
    fireEvent.press(screen.getByText('İzin veriyorum'));
    expect(await screen.findByText(/kaydedilemedi/)).toBeTruthy();
    expect(screen.getByTestId('cloud-consent-gate')).toBeTruthy();
    expect(mockSyncFromCloud).not.toHaveBeenCalled();
  });
});

describe('ConsentPromptHost — ilk kullanımda sorulan rıza', () => {
  /** Kutu içinde döner: `async` fonksiyondan çıplak Promise döndürmek onu bekletirdi. */
  const ask = async () => {
    render(<ConsentPromptHost />);
    const result = {} as { answer: Promise<boolean> };
    await act(async () => {
      result.answer = requestConsent('ai');
      await new Promise(resolve => setImmediate(resolve));
    });
    return result;
  };

  it('kabul → iş devam eder ve karar kaydedilir', async () => {
    const { answer } = await ask();
    fireEvent.press(screen.getByText('İzin veriyorum'));
    expect(await answer).toBe(true);
    expect(getConsentStatus('ai', USER)).toBe('granted');
    expect(mockSyncFromCloud).not.toHaveBeenCalled();
  });

  it('ret → iş durur ve karar kaydedilir', async () => {
    const { answer } = await ask();
    fireEvent.press(screen.getByText('İzin vermiyorum'));
    expect(await answer).toBe(false);
    expect(getConsentStatus('ai', USER)).toBe('denied');
  });

  it('karar vermeden kapatmak kaydedilmez', async () => {
    const { answer } = await ask();
    // İlki arka plandır ve bilerek işlemsizdir; sonuncusu kapat düğmesi.
    fireEvent.press(screen.getAllByLabelText('Karar vermeden kapat').pop()!);
    expect(await answer).toBe(false);
    expect(getConsentStatus('ai', USER)).toBe('undecided');
  });
});

describe('Ayarlar → Gizlilik', () => {
  const toggle = (label: string) => screen.getByLabelText(label);

  it('yapay zekâ rızası onay istemeden geri alınır', async () => {
    grantConsent(['ai', 'cloudSync']);
    render(<PrivacySection language="tr" />);
    expect(screen.getAllByText('27.12.2026 tarihinde izin verdiniz')).toHaveLength(2);
    fireEvent.press(toggle('Yapay zekâ özellikleri'));
    await waitFor(() => expect(getConsentStatus('ai', USER)).toBe('denied'));
    expect(mockShowConfirm).not.toHaveBeenCalled();
    expect(getConsentStatus('cloudSync', USER)).toBe('granted');
    expect(screen.getByText(/fotoğraf ve ilaç listesi yapay zekâya gitmez/)).toBeTruthy();
  });

  it('eşitlemeyi kapatırken bakıcı sonucu söylenir, onaydan sonra kapanır', async () => {
    grantConsent('cloudSync');
    render(<PrivacySection language="tr" />);
    fireEvent.press(toggle('Bulut eşitlemesi'));
    expect(getConsentStatus('cloudSync', USER)).toBe('granted');
    const [, message, onConfirm] = mockShowConfirm.mock.calls[0];
    expect(message).toContain('bakıcınız bunları göremez');
    expect(message).toContain('Alarmlarınız çalışmaya devam eder');
    act(() => onConfirm());
    await waitFor(() => expect(mockShowConfirm).toHaveBeenCalledTimes(2));
    expect(getConsentStatus('cloudSync', USER)).toBe('denied');
    expect(mockShowConfirm.mock.calls[1][0]).toBe('Buluttaki eski kopya da silinsin mi?');
    expect(mockDeleteAllUserData).not.toHaveBeenCalled();
  });

  it('buluttaki kopya sonradan da silinebilir; sonucu söylenir', async () => {
    revokeConsent('cloudSync');
    render(<PrivacySection language="tr" />);
    fireEvent.press(screen.getByText('Buluttaki kopyayı sil'));
    const [, , onConfirm] = mockShowConfirm.mock.calls[0];
    act(() => onConfirm());
    await waitFor(() => expect(mockShowInfo).toHaveBeenCalled());
    expect(mockDeleteAllUserData).toHaveBeenCalledWith(USER);

    mockHasCloudCopy.mockRejectedValue(new Error('unavailable'));
    act(() => onConfirm());
    await waitFor(() => expect(mockShowError).toHaveBeenCalled());
    expect(mockShowInfo).toHaveBeenCalledTimes(1);
  });

  it('eşitleme açıkken kopyayı silme satırı görünmez', () => {
    grantConsent('cloudSync');
    render(<PrivacySection language="tr" />);
    expect(screen.queryByText('Buluttaki kopyayı sil')).toBeNull();
  });

  it('açmak metni göstermeden rıza VERMEZ', async () => {
    revokeConsent('ai');
    render(
      <>
        <PrivacySection language="tr" />
        <ConsentPromptHost />
      </>
    );
    fireEvent.press(toggle('Yapay zekâ özellikleri'));
    expect(await screen.findByText('Yapay zekâ özelliklerine izin veriyor musunuz?')).toBeTruthy();
    expect(getConsentStatus('ai', USER)).toBe('denied');
  });

  it('misafirde eşitleme satırı yoktur', () => {
    setActiveConsentUser('guest_local_user');
    render(<PrivacySection language="tr" />);
    expect(screen.queryByText('Bulut eşitlemesi')).toBeNull();
    expect(screen.getByText('Yapay zekâ özellikleri')).toBeTruthy();
  });

  it('politika adresi boşken bağlantı görünmez, doluyken o adresi açar', () => {
    const { unmount } = render(<PrivacySection language="tr" />);
    expect(screen.queryByText('Gizlilik politikası')).toBeNull();
    unmount();

    mockLegal.url = 'https://ornek.com/gizlilik';
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
    render(<PrivacySection language="tr" />);
    fireEvent.press(screen.getByText('Gizlilik politikası'));
    expect(open).toHaveBeenCalledWith('https://ornek.com/gizlilik');
  });
});

describe('metinler', () => {
  it.each(['ai', 'cloudSync'] as const)('%s: TR ve EN aynı bölümleri taşır', kind => {
    const tr = getConsentCopy(kind, 'tr');
    const en = getConsentCopy(kind, 'en');
    expect(tr.sections).toHaveLength(en.sections.length);
    expect(tr.title).not.toBe(en.title);
    for (const copy of [tr, en]) {
      expect(copy.sections.every(s => s.heading && s.body)).toBe(true);
    }
  });

  it('hukukçu onayına kadar "taslak" notu görünür, sonra kalkar', () => {
    const { unmount } = render(gate());
    expect(screen.getByText(/Taslak metin/)).toBeTruthy();
    unmount();
    mockLegal.approved = true;
    render(gate());
    expect(screen.queryByText(/Taslak metin/)).toBeNull();
  });

  it('İngilizce arayüzde İngilizce sorulur', () => {
    mockLanguage.language = 'en';
    render(gate());
    expect(screen.getByText('Copy your data to your account?')).toBeTruthy();
    expect(screen.getByText('I do not allow it')).toBeTruthy();
  });

  it('eşitleme kapalıyken bakıcı kartı durumu söyler ve rızayı sorar', async () => {
    revokeConsent('cloudSync');
    render(
      <>
        <CloudSyncOffNotice colors={lightColors} language="tr" />
        <ConsentPromptHost />
      </>
    );
    expect(screen.getByText(/Bakıcınız yeni dozlarınızı göremez/)).toBeTruthy();
    fireEvent.press(screen.getByText('Eşitlemeyi aç'));
    expect(await screen.findByText('Verileriniz hesabınıza kopyalansın mı?')).toBeTruthy();
  });

  it('bulutta kopya yokken çıkış, verinin kalıcı silineceğini söyler', () => {
    expect(logoutMessage(false, true)).toContain('KALICI olarak silinir');
    expect(logoutMessage(false, false)).toContain('PERMANENTLY');
    expect(logoutMessage(true, true)).not.toContain('silinir');
  });

  it.each([
    ['', false],
    ['http://ornek.com', false],
    ['REPLACE_WITH_ENV_PRIVACY_POLICY_URL', false],
    ['https://ornek.com/gizlilik', true],
  ])('politika adresi "%s" → %s', (url, ok) => {
    const { isPrivacyPolicyAvailable: real } = jest.requireActual('../../config/legal');
    expect(real(url)).toBe(ok);
    mockLegal.url = url;
    expect(isPrivacyPolicyAvailable()).toBe(ok);
  });
});
