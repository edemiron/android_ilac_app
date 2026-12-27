/**
 * Boş durum ayrımı (cihaz incelemesi 2026-12-19, P1-7): ilaç olmayan kullanıcıya
 * "tüm dozlarınızı tamamladınız" denmemeli.
 */
import React from 'react';
import { render } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s, hairlineWidth: 1 },
  Modal: 'Modal',
  Pressable: 'Pressable',
  TouchableOpacity: 'TouchableOpacity',
  ScrollView: 'ScrollView',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  Platform: { OS: 'android' },
  useWindowDimensions: () => ({ width: 390, height: 844, scale: 1, fontScale: 1 }),
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('../../../hooks/useHaptics', () => ({
  useHaptics: () => ({
    success: jest.fn(),
    selection: jest.fn(),
    warning: jest.fn(),
    error: jest.fn(),
  }),
}));

import { CurrentDoseCard } from '../../../screens/HomeScreen/components/CurrentDoseCard';
import type { ThemeColors } from '../../../contexts/ThemeContext';

const colors = new Proxy({}, { get: () => '#000000' }) as unknown as ThemeColors;

const renderEmpty = (extra: { scheduledCount?: number; takenCount?: number }, language = 'tr') =>
  render(
    <CurrentDoseCard
      reminder={null}
      colors={colors}
      isDark={false}
      language={language}
      {...extra}
    />
  );

describe('CurrentDoseCard boş durumları', () => {
  it('hiç planlı doz yok: kutlama YOK, yönlendirici metin var', () => {
    const { getByText, queryByText } = renderEmpty({ scheduledCount: 0, takenCount: 0 });
    expect(getByText('Bugün planlı doz yok')).toBeTruthy();
    expect(queryByText(/tamamladınız/)).toBeNull();
    expect(queryByText('🎉')).toBeNull();
  });

  it('doz var ama hiçbiri alınmadı (atlandı): kutlama YOK', () => {
    const { getByText, queryByText } = renderEmpty({ scheduledCount: 3, takenCount: 0 });
    expect(getByText('Bekleyen doz kalmadı')).toBeTruthy();
    expect(queryByText(/tamamladınız/)).toBeNull();
  });

  it("kısmen alındı (3 dozdan 1'i): kutlama YOK, sayılar doğru", () => {
    const { getByText, queryByText } = renderEmpty({ scheduledCount: 3, takenCount: 1 });
    expect(getByText('Bekleyen doz kalmadı')).toBeTruthy();
    expect(getByText('3 dozdan 1 tanesi alındı; kalanlar atlandı.')).toBeTruthy();
    expect(queryByText(/tamamladınız/)).toBeNull();
  });

  it('hepsi alındı: kutlama korunur', () => {
    const { getByText } = renderEmpty({ scheduledCount: 3, takenCount: 3 });
    expect(getByText('Harika! Bekleyen İlaç Yok')).toBeTruthy();
    expect(getByText('Bugünkü tüm dozlarınızı tamamladınız.')).toBeTruthy();
  });

  it('sayaç verilmezse eski davranış (geriye dönük uyum)', () => {
    const { getByText } = renderEmpty({});
    expect(getByText('Harika! Bekleyen İlaç Yok')).toBeTruthy();
  });

  it('İngilizce metinler', () => {
    const { getByText } = renderEmpty({ scheduledCount: 0 }, 'en');
    expect(getByText('No doses scheduled today')).toBeTruthy();
  });
});
