import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

jest.mock('react-native', () => require('../../helpers/kutuTestKit').reactNativeMock());
jest.mock('../../../contexts/AccentContext', () => ({
  useAccent: () => ({
    accentId: 'mint',
    palette: jest.requireActual('../../../theme/palettes').ACCENT_PALETTES.mint,
  }),
}));

import { PillBox } from '../../../screens/HomeScreen/components/PillBox';
import { getHomeCopy } from '../../../screens/HomeScreen/copy';
import { buildDaySlots } from '../../../screens/HomeScreen/dayBox';
import { flatStyle, makeDoses, type DoseSpec } from '../../helpers/kutuTestKit';

const copy = getHomeCopy('tr');
// 9 Eylül 2026, 07:00: hiçbir doz henüz "şimdi" ya da "kaçtı" değil.
const NOW = new Date(2026, 8, 9, 7, 0);

const renderBox = (
  specs: DoseSpec[],
  extra: { focused?: 'evening'; onSlotPress?: jest.Mock } = {}
) =>
  render(
    <PillBox
      slots={buildDaySlots(makeDoses(specs, NOW))}
      focusedSlot={extra.focused ?? null}
      copy={copy}
      senior={false}
      onSlotPress={extra.onSlotPress ?? jest.fn()}
    />
  );

describe('PillBox', () => {
  it('her göz düğmedir ve etiketi adı, durumu ve alınan sayıyı söyler', () => {
    const { getByLabelText } = renderBox([
      { time: '08:00', name: 'A' },
      { time: '08:00', name: 'B', status: 'taken' },
      { time: '19:00', name: 'C' },
      { time: '22:00', name: 'D', status: 'taken' },
    ]);

    const morning = getByLabelText('Sabah, 08:00, 2 dozdan 1 tanesi alındı');
    expect(morning.props.accessibilityRole).toBe('button');
    expect(getByLabelText('Öğle, planlı doz yok')).toBeTruthy();
    expect(getByLabelText('Akşam, 19:00, 1 dozdan 0 tanesi alındı')).toBeTruthy();
    expect(getByLabelText('Gece, Alındı, 1 dozdan 1 tanesi alındı')).toBeTruthy();
  });

  it('seçili göz accessibilityState.selected bildirir, diğerleri bildirmez', () => {
    const { getByLabelText } = renderBox([{ time: '19:00' }], { focused: 'evening' });

    expect(getByLabelText(/^Akşam/).props.accessibilityState.selected).toBe(true);
    expect(getByLabelText(/^Sabah/).props.accessibilityState.selected).toBe(false);
    expect(getByLabelText(/^Gece/).props.accessibilityState.selected).toBe(false);
  });

  it('dokunuş yalnız dokunulan gözün anahtarını verir', () => {
    const onSlotPress = jest.fn();
    const { getByLabelText } = renderBox([{ time: '08:00' }], { onSlotPress });

    fireEvent.press(getByLabelText('Öğle, planlı doz yok'));

    expect(onSlotPress).toHaveBeenCalledTimes(1);
    expect(onSlotPress).toHaveBeenCalledWith('noon');
  });

  it('bütün dozları alınan gözün kapağı kapanır, bekleyen dozu olanınki açık kalır', () => {
    const { UNSAFE_getAllByProps } = renderBox([
      { time: '08:00', name: 'A', status: 'taken' },
      { time: '08:00', name: 'B', status: 'taken' },
      { time: '13:00', name: 'C', status: 'taken' },
      { time: '13:00', name: 'D' },
      { time: '19:00', name: 'E' },
    ]);

    // Kapak, dönen (transform) ve dokunuşu geçiren tek katmandır; opaklık 1 = kapalı, 0 = açık.
    const [morning, noon, evening, night] = UNSAFE_getAllByProps({ pointerEvents: 'none' })
      .map(layer => flatStyle(layer.props.style))
      .filter(style => style.transform)
      .map(style => style.opacity);
    expect([morning, noon, evening, night]).toEqual([1, 0, 0, 0]);
  });

  it('kısmen alınmış gözde alınan sayı rozeti görünür, tamamı alınmışta görünmez', () => {
    const partial = renderBox([{ time: '08:00' }, { time: '08:00', status: 'taken' }]);
    expect(partial.getByText('1/2')).toBeTruthy();

    const done = renderBox([
      { time: '08:00', status: 'taken' },
      { time: '08:00', status: 'taken' },
    ]);
    expect(done.queryByText('2/2')).toBeNull();
  });
});
