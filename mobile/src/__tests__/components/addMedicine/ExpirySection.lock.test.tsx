/**
 * Son kullanma tarihinin takvimi sistemin kendi penceresidir; PIN ekranı onu örtemez. Uygulama
 * kilitlenince kapanmalı.
 */
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  __esModule: true,
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  Platform: { OS: 'android' },
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s, hairlineWidth: 1 },
}));
jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');
jest.mock('@react-native-community/datetimepicker', () => ({
  __esModule: true,
  default: 'DateTimePicker',
}));
jest.mock('../../../components/common/Chip', () => ({ Chip: 'Chip' }));

import { ExpirySection } from '../../../components/addMedicine/ExpirySection';
import { lightColors } from '../../../contexts/ThemeContext';
import { clearAppLockState, setAppLockState } from '../../../stores/appLockStore';

afterEach(() => act(() => clearAppLockState()));

it('açık takvim uygulama kilitlenince kapanır', () => {
  render(
    <ExpirySection
      expiryDate={null}
      expiryReminderDays={7}
      onExpiryDateChange={jest.fn()}
      onReminderDaysChange={jest.fn()}
      label="Son kullanma tarihi"
      colors={lightColors}
      language="tr"
    />
  );
  fireEvent.press(screen.getByLabelText('Son kullanma tarihi: tarih seçin'));
  expect(screen.queryByTestId('expiryDatePicker')).toBeTruthy();

  act(() => setAppLockState({ isLocked: true, isCovering: true }));

  expect(screen.queryByTestId('expiryDatePicker')).toBeNull();
});
