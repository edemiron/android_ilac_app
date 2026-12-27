import React from 'react';
import { Animated, Share } from 'react-native';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { render, fireEvent, waitFor } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  Modal: ({ children, visible }: any) => (visible ? children : null),
  Pressable: 'Pressable',
  ScrollView: 'ScrollView',
  KeyboardAvoidingView: 'KeyboardAvoidingView',
  Platform: { OS: 'android' },
  Linking: { canOpenURL: jest.fn(() => Promise.resolve(false)), openURL: jest.fn() },
  Share: { share: jest.fn(() => Promise.resolve()) },
  Animated: {
    Value: jest.fn(() => ({ setValue: jest.fn() })),
    View: 'Animated.View',
    timing: jest.fn(() => ({ start: jest.fn((cb: any) => cb && cb()) })),
    spring: jest.fn(() => ({ start: jest.fn((cb: any) => cb && cb()) })),
    parallel: jest.fn(() => ({ start: jest.fn((cb: any) => cb && cb()) })),
    sequence: jest.fn(() => ({ start: jest.fn((cb: any) => cb && cb()) })),
    loop: jest.fn(() => ({ start: jest.fn(), stop: mockLoopStop })),
  },
  Easing: { out: jest.fn(), ease: jest.fn() },
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s, hairlineWidth: 1 },
}));

const mockLoopStop = jest.fn();
let mockReduceMotion = false;
jest.mock('../../../hooks/useReduceMotion', () => ({
  useReduceMotion: () => mockReduceMotion,
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('react-native-haptic-feedback', () => ({
  trigger: jest.fn(),
}));

// Sayfa kabuğu (ModalSheet) ve düğmeler (ClinicalButton) tema bağlamını okur.
jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: new Proxy({}, { get: () => '#000000' }),
    isDark: false,
  }),
}));

import { MedicineAddedCelebrationModal } from '../../../components/addMedicine/MedicineAddedCelebrationModal';
import type { ThemeColors } from '../../../contexts/ThemeContext';

const mockColors = {
  background: '#ffffff',
  surface: '#f8f9fa',
  text: '#1a1a1a',
  textSecondary: '#6c757d',
  primary: '#10b981',
  border: '#e9ecef',
  card: '#ffffff',
} as unknown as ThemeColors;

describe('MedicineAddedCelebrationModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockReduceMotion = false;
  });

  it('renders correctly when visible for added medicine', () => {
    const onDismiss = jest.fn();
    const { getByText } = render(
      <MedicineAddedCelebrationModal
        data={{
          visible: true,
          medicineName: 'Parol',
          dosageAmount: '500 mg',
          firstReminderTime: '08:00',
          isEditing: false,
        }}
        onDismiss={onDismiss}
        colors={mockColors}
        language="tr"
      />
    );

    expect(getByText('İlaç başarıyla eklendi')).toBeTruthy();
    expect(getByText('Parol (500 mg)')).toBeTruthy();
    expect(getByText("İlk doz bugün saat 08:00'de")).toBeTruthy();

    // Harika butonuna basınca onDismiss çağrılmalı
    const btn = getByText('Harika!');
    fireEvent.press(btn);
    expect(onDismiss).toHaveBeenCalled();
  });

  it('renders correctly when editing medicine', () => {
    const onDismiss = jest.fn();
    const { getByText } = render(
      <MedicineAddedCelebrationModal
        data={{
          visible: true,
          medicineName: 'Aspirin',
          dosageAmount: '100 mg',
          firstReminderTime: '09:00',
          isEditing: true,
        }}
        onDismiss={onDismiss}
        colors={mockColors}
        language="tr"
      />
    );

    expect(getByText('İlaç güncellendi')).toBeTruthy();
    expect(getByText('Aspirin (100 mg)')).toBeTruthy();
  });

  it('does not render when visible is false', () => {
    const onDismiss = jest.fn();
    const { queryByText } = render(
      <MedicineAddedCelebrationModal
        data={{
          visible: false,
          medicineName: 'Parol',
        }}
        onDismiss={onDismiss}
        colors={mockColors}
        language="tr"
      />
    );

    expect(queryByText('İlaç başarıyla eklendi')).toBeNull();
  });

  it('renders family share button and triggers sharing on press', async () => {
    const onDismiss = jest.fn();
    const { getByText } = render(
      <MedicineAddedCelebrationModal
        data={{
          visible: true,
          medicineName: 'Coraspin',
          dosageAmount: '100 mg',
          firstReminderTime: '10:00',
          isEditing: false,
        }}
        onDismiss={onDismiss}
        colors={mockColors}
        language="tr"
      />
    );

    const shareBtn = getByText('Aileye veya bakıcıya bildir');
    expect(shareBtn).toBeTruthy();
    fireEvent.press(shareBtn);
    // WhatsApp yoksa sistem paylaşımına düşer; paylaşım bitince pencere kapanır.
    await waitFor(() => expect(onDismiss).toHaveBeenCalled());
    expect(Share.share).toHaveBeenCalled();
  });

  it('renders English localization correctly', () => {
    const onDismiss = jest.fn();
    const { getByText } = render(
      <MedicineAddedCelebrationModal
        data={{
          visible: true,
          medicineName: 'Vitamin D',
          dosageAmount: '1000 IU',
          firstReminderTime: '09:00',
          isEditing: false,
        }}
        onDismiss={onDismiss}
        colors={mockColors}
        language="en"
      />
    );

    expect(getByText('Medicine added')).toBeTruthy();
    expect(getByText('Share with family or caregiver')).toBeTruthy();
    expect(getByText('Great!')).toBeTruthy();
  });

  describe('hareketi azalt', () => {
    const visibleData = { visible: true, medicineName: 'Parol' };

    it('acikken nabiz dongusu baslatilir ve unmount ta durdurulur (sizinti yok)', () => {
      const { unmount } = render(
        <MedicineAddedCelebrationModal
          data={visibleData}
          onDismiss={jest.fn()}
          colors={mockColors}
          language="tr"
        />
      );
      expect(Animated.loop).toHaveBeenCalledTimes(1);
      expect(mockLoopStop).not.toHaveBeenCalled();
      unmount();
      expect(mockLoopStop).toHaveBeenCalledTimes(1);
    });

    it('reduceMotion true iken animasyon ve dongu baslatilmaz, haptik kalir', () => {
      mockReduceMotion = true;
      render(
        <MedicineAddedCelebrationModal
          data={visibleData}
          onDismiss={jest.fn()}
          colors={mockColors}
          language="tr"
        />
      );
      expect(Animated.loop).not.toHaveBeenCalled();
      expect(Animated.spring).not.toHaveBeenCalled();
      expect(Animated.parallel).not.toHaveBeenCalled();
      expect(ReactNativeHapticFeedback.trigger).toHaveBeenCalledWith('notificationSuccess');
    });
  });
});
