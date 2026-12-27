/**
 * Barkod tarayıcı ve giriş başlığı — "Dolu Göz" menü dili: düğmeler ortak ClinicalButton,
 * sonuç sayfası ortak ModalSheet, geri/kapat ortak HeaderIconButton. Ortak bileşenlerin kendi
 * testleri var; burada bu yüzeylerin bağlantısı ve davranışı doğrulanır.
 */
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  ScrollView: 'ScrollView',
  ActivityIndicator: 'ActivityIndicator',
  TouchableOpacity: 'TouchableOpacity',
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s, hairlineWidth: 1 },
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      background: '#F8FAFC',
      card: '#FFFFFF',
      text: '#0F172A',
      textSecondary: '#475569',
      surfaceContainerLow: '#F8FAFC',
      warningText: '#8E5B06',
    },
    isDark: false,
  }),
}));
jest.mock('../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr' }),
}));
jest.mock('../../components/common/ClinicalButton', () => ({
  ClinicalButton: (p: { title: string; onPress: () => void; variant?: string }) =>
    require('react').createElement(
      'TouchableOpacity',
      {
        accessibilityRole: 'button',
        accessibilityLabel: p.title,
        onPress: p.onPress,
        variant: p.variant ?? 'primary',
      },
      require('react').createElement('Text', null, p.title)
    ),
}));
jest.mock('../../components/common/HeaderIconButton', () => ({
  HeaderIconButton: (p: { accessibilityLabel: string; onPress: () => void }) =>
    require('react').createElement('TouchableOpacity', {
      accessibilityRole: 'button',
      accessibilityLabel: p.accessibilityLabel,
      onPress: p.onPress,
    }),
}));
jest.mock('../../components/common/ModalSheet', () => ({
  ModalSheet: (p: {
    visible: boolean;
    title?: string;
    onClose: () => void;
    children?: React.ReactNode;
    actions?: React.ReactNode;
  }) =>
    p.visible
      ? require('react').createElement(
          'ModalSheet',
          { title: p.title, onClose: p.onClose },
          p.children,
          p.actions
        )
      : null,
}));
jest.mock('../../services/medicineSearchOrchestrator', () => ({
  getSourceInfo: () => ({ name: 'TİTCK', color: '#2196F3', description: 'Resmi veri tabanı' }),
}));

import { ScannerBottomButtons } from '../../components/barcodeScanner/ScannerBottomButtons';
import { PermissionRequest } from '../../components/barcodeScanner/PermissionRequest';
import { MedicineResultModal } from '../../components/barcodeScanner/MedicineResultModal';
import { AuthHeader } from '../../components/auth/AuthHeader';
import type { ThemeColors } from '../../contexts/ThemeContext';

describe('ScannerBottomButtons', () => {
  it('taranmadıysa yalnız "Ana sayfaya git" (ikincil) görünür', () => {
    const onGoHome = jest.fn();
    const { getByText, queryByText, getByLabelText } = render(
      <ScannerBottomButtons scanned={false} onRescan={jest.fn()} onGoHome={onGoHome} />
    );
    expect(queryByText('Tekrar tara')).toBeNull();
    expect(getByLabelText('Ana sayfaya git').props.variant).toBe('secondary');
    fireEvent.press(getByText('Ana sayfaya git'));
    expect(onGoHome).toHaveBeenCalledTimes(1);
  });

  it('tarandıysa "Tekrar tara" birincil düğmedir ve yeniden taramayı başlatır', () => {
    const onRescan = jest.fn();
    const { getByLabelText } = render(
      <ScannerBottomButtons scanned onRescan={onRescan} onGoHome={jest.fn()} />
    );
    const rescan = getByLabelText('Tekrar tara');
    expect(rescan.props.variant).toBe('primary');
    fireEvent.press(rescan);
    expect(onRescan).toHaveBeenCalledTimes(1);
  });
});

describe('PermissionRequest', () => {
  it('"İzin ver" düğmesi izin isteğini çağırır', () => {
    const onRequestPermission = jest.fn();
    const { getByText } = render(
      <PermissionRequest
        onRequestPermission={onRequestPermission}
        permissionText="Kamera izni gerekli"
      />
    );
    fireEvent.press(getByText('İzin ver'));
    expect(onRequestPermission).toHaveBeenCalledTimes(1);
  });
});

describe('MedicineResultModal', () => {
  const renderModal = (confidence = 90) => {
    const handlers = {
      onConfirm: jest.fn(),
      onEdit: jest.fn(),
      onRescan: jest.fn(),
      onClose: jest.fn(),
    };
    const r = render(
      <MedicineResultModal
        visible
        foundMedicine={{ name: 'Parol', dosage: '500 mg' }}
        scannedBarcode="8699000000001"
        searchSource={'titck' as never}
        confidence={confidence}
        {...handlers}
      />
    );
    return { ...r, handlers };
  };

  it('ortak alt sayfada açılır; başlık cümle düzeninde, "!" yok', () => {
    const { UNSAFE_getByType } = renderModal();
    expect(UNSAFE_getByType('ModalSheet' as never).props.title).toBe('İlaç bulundu');
  });

  it('Düzenle, Onayla ve Tekrar tara aynı işleyicileri çağırır', () => {
    const { getByText, handlers } = renderModal();
    fireEvent.press(getByText('Düzenle'));
    fireEvent.press(getByText('Onayla'));
    fireEvent.press(getByText('Tekrar tara'));
    expect(handlers.onEdit).toHaveBeenCalledTimes(1);
    expect(handlers.onConfirm).toHaveBeenCalledTimes(1);
    expect(handlers.onRescan).toHaveBeenCalledTimes(1);
  });

  it('düşük güvende uyarı görünür, yüksekte görünmez', () => {
    const low = renderModal(50);
    expect(low.getByText(/Güven skoru düşük/)).toBeTruthy();
    low.unmount();
    const high = renderModal(90);
    expect(high.queryByText(/Güven skoru düşük/)).toBeNull();
  });
});

describe('AuthHeader', () => {
  it('geri düğmesi ortak başlık düğmesidir: etiketli ve geri çağırır', () => {
    const onBack = jest.fn();
    const { getByLabelText } = render(
      <AuthHeader
        title="Giriş yap"
        subtitle="Alt başlık"
        colors={{ text: '#000', textSecondary: '#444' } as unknown as ThemeColors}
        showBack
        onBack={onBack}
      />
    );
    fireEvent.press(getByLabelText('Geri'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
