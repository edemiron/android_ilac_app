/**
 * Saat çipi: düzenle ve sil AYRI kardeş dokunmatikler, silme düğmesi etiketli
 * ve 48dp'ye tamamlanan dokunma alanlı (cihaz incelemesi 2026-12-19, P1-9).
 */
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  StyleSheet: { create: (styles: unknown) => styles, flatten: (s: unknown) => s, hairlineWidth: 1 },
  Platform: { OS: 'android' },
}));
jest.mock('../../../components/common/WheelTimePickerModal', () => ({
  WheelTimePickerModal: () => null,
}));

import { ReminderTimes } from '../../../components/addMedicine/ReminderTimes';
import type { ThemeColors } from '../../../contexts/ThemeContext';

const colors = new Proxy({}, { get: () => '#000000' }) as unknown as ThemeColors;

function setup(useCustomTimes = true) {
  const onEditTime = jest.fn();
  const onDeleteTime = jest.fn();
  const utils = render(
    <ReminderTimes
      previewTimes={useCustomTimes ? [] : [{ time: '08:00' }]}
      customTimes={['08:00']}
      useCustomTimes={useCustomTimes}
      label="Saatler"
      selectedColor="#0D9488"
      wakeUpTime="07:00"
      sleepTime="23:00"
      timePickerState={{ showTimePicker: false, editingTimeIndex: null, tempTime: new Date() }}
      onEditTime={onEditTime}
      onDeleteTime={onDeleteTime}
      onAddTime={jest.fn()}
      onSwitchToManual={jest.fn()}
      onTimeChange={jest.fn()}
      onConfirmTime={jest.fn()}
      onCloseTimePicker={jest.fn()}
      colors={colors}
      language="tr"
    />
  );
  return { ...utils, onEditTime, onDeleteTime };
}

describe('ReminderTimes erişilebilirlik', () => {
  it('düzenle ve sil ayrı, etiketli düğmeler', () => {
    const { getByLabelText } = setup();
    expect(getByLabelText(/Saati düzenle/).props.accessibilityRole).toBe('button');
    expect(getByLabelText(/Saati sil/).props.accessibilityRole).toBe('button');
  });

  it('silme düğmesi çipin içindeki düzenleme düğmesinin ÇOCUĞU değil, kardeşi', () => {
    const { getByLabelText } = setup();
    const edit = getByLabelText(/Saati düzenle/);
    const del = getByLabelText(/Saati sil/);
    expect(edit.parent).toBe(del.parent);
  });

  it('silme dokunma hedefi GERÇEK kap olarak en az 48x48dp (hitSlop değil)', () => {
    // Emülatörde görünür çap 30x30dp ölçülüyordu: hitSlop ölçümde sayılmaz.
    const { getByLabelText } = setup();
    const { hitSlop, style } = getByLabelText(/Saati sil/).props;
    const flat = Array.isArray(style) ? Object.assign({}, ...style) : style;
    expect(hitSlop).toBeUndefined();
    expect(flat.minWidth).toBeGreaterThanOrEqual(48);
    expect(flat.minHeight).toBeGreaterThanOrEqual(48);
  });

  it('düzenleme düğmesi de en az 48x48dp (sol iç boşluk hedefin içinde)', () => {
    const { getByLabelText } = setup();
    const { style } = getByLabelText(/Saati düzenle/).props;
    const flat = Array.isArray(style) ? Object.assign({}, ...style) : style;
    expect(flat.minHeight).toBeGreaterThanOrEqual(48);
    expect(flat.minWidth).toBeGreaterThanOrEqual(48);
  });

  it('sil yalnız onDeleteTime, düzenle yalnız onEditTime çağırır', () => {
    const { getByLabelText, onEditTime, onDeleteTime } = setup();
    fireEvent.press(getByLabelText(/Saati sil/));
    expect(onDeleteTime).toHaveBeenCalledWith(0);
    expect(onEditTime).not.toHaveBeenCalled();
    fireEvent.press(getByLabelText(/Saati düzenle/));
    expect(onEditTime).toHaveBeenCalledTimes(1);
  });

  it('otomatik saatlerde çip düzenlenemez: düğme olarak duyurulmaz, silme yok', () => {
    const { getByLabelText, queryByLabelText } = setup(false);
    const chip = getByLabelText(/8:00|08:00/);
    expect(chip.props.accessibilityRole).toBeUndefined();
    expect(queryByLabelText(/Saati sil/)).toBeNull();
  });
});
