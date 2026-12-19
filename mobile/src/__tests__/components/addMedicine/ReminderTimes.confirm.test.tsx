/**
 * Saat tekerleginde "Tamam" — secilen saat TEK kez kaydedilir.
 *
 * Regresyon: Android'de `onTimeChange` saati kaydedip pencereyi kapatiyor,
 * hemen ardindan cagrilan `onConfirmTime` ise bayat `tempTime` ile ikinci kez
 * kaydediyordu. Sonuc: duzenlenen saat ESKI degerine donuyor, eklenen saatin
 * yanina fazladan "su anki saat" giriyordu (cihazda dogrulandi, 2026-11-12).
 */

import React from 'react';
import { render } from '@testing-library/react-native';

const mockPlatform = { OS: 'android' };
jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  StyleSheet: { create: (styles: unknown) => styles },
  // Getter: fabrika, `mockPlatform` atanmadan once calisir (import hoisting).
  get Platform() {
    return mockPlatform;
  },
}));

let mockCapturedOnConfirm: ((timeStr: string, hour: number, minute: number) => void) | undefined;
jest.mock('../../../components/common/WheelTimePickerModal', () => ({
  WheelTimePickerModal: (props: {
    onConfirm: (timeStr: string, hour: number, minute: number) => void;
  }) => {
    mockCapturedOnConfirm = props.onConfirm;
    return null;
  },
}));

import { ReminderTimes } from '../../../components/addMedicine/ReminderTimes';
import type { ThemeColors } from '../../../contexts/ThemeContext';

const colors = new Proxy({}, { get: () => '#000000' }) as unknown as ThemeColors;

function renderTimes(handlers: { onTimeChange: jest.Mock; onConfirmTime: jest.Mock }) {
  render(
    <ReminderTimes
      previewTimes={[]}
      customTimes={['08:00']}
      useCustomTimes
      selectedColor="#0D9488"
      wakeUpTime="07:00"
      sleepTime="23:00"
      timePickerState={{ showTimePicker: true, editingTimeIndex: 0, tempTime: new Date() }}
      onEditTime={jest.fn()}
      onDeleteTime={jest.fn()}
      onAddTime={jest.fn()}
      onTimeChange={handlers.onTimeChange}
      onConfirmTime={handlers.onConfirmTime}
      onCloseTimePicker={jest.fn()}
      onSwitchToManual={jest.fn()}
      label="Hatırlatma Zamanları"
      colors={colors}
      language="tr"
    />
  );
}

describe('ReminderTimes — saat onayi', () => {
  beforeEach(() => {
    mockCapturedOnConfirm = undefined;
    mockPlatform.OS = 'android';
  });

  it("Android'de secilen saati onTimeChange ile bir kez iletir, onConfirmTime CAGIRMAZ", () => {
    const handlers = { onTimeChange: jest.fn(), onConfirmTime: jest.fn() };
    renderTimes(handlers);

    mockCapturedOnConfirm?.('21:52', 21, 52);

    expect(handlers.onTimeChange).toHaveBeenCalledTimes(1);
    const selected = handlers.onTimeChange.mock.calls[0][1] as Date;
    expect(selected.getHours()).toBe(21);
    expect(selected.getMinutes()).toBe(52);
    expect(handlers.onConfirmTime).not.toHaveBeenCalled();
  });

  it("Android disinda (onTimeChange yalniz gecici degeri tutar) onConfirmTime'i cagirir", () => {
    mockPlatform.OS = 'ios';
    const handlers = { onTimeChange: jest.fn(), onConfirmTime: jest.fn() };
    renderTimes(handlers);

    mockCapturedOnConfirm?.('21:52', 21, 52);

    expect(handlers.onTimeChange).toHaveBeenCalledTimes(1);
    expect(handlers.onConfirmTime).toHaveBeenCalledTimes(1);
  });
});
