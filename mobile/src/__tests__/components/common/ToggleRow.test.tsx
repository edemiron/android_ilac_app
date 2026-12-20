import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

// Bu depoda bilesen testleri react-native'i dize bilesenlerle mock'lar.
jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  Switch: 'Switch',
  StyleSheet: { create: <T,>(styles: T): T => styles, flatten: <T,>(style: T): T => style },
}));

import { Text, Switch } from 'react-native';
import { ToggleRow, TogglePressable, InertControl } from '../../../components/common/ToggleRow';

type Host = { type: unknown; props: Record<string, unknown> };

// TouchableOpacity dize mock'u erisilebilir sayilmaz: satiri tip ile bul.
function findRow(getAll: (label: string, o: { includeHiddenElements: boolean }) => Host[]) {
  return getAll('Gizlilik', { includeHiddenElements: true }).find(
    el => el.type === 'TouchableOpacity'
  ) as Host;
}

describe('ToggleRow', () => {
  it('satira dokunmak onValueChange(!value) cagirir (kapaliyken acar)', () => {
    const onValueChange = jest.fn();
    const { getAllByLabelText } = render(
      <ToggleRow value={false} onValueChange={onValueChange} label="Gizlilik">
        <Text>Gizlilik</Text>
      </ToggleRow>
    );
    fireEvent.press(findRow(getAllByLabelText) as never);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith(true);
  });

  it('aciken dokunmak kapatir', () => {
    const onValueChange = jest.fn();
    const { getAllByLabelText } = render(
      <ToggleRow value onValueChange={onValueChange} label="Gizlilik">
        <Text>Gizlilik</Text>
      </ToggleRow>
    );
    fireEvent.press(findRow(getAllByLabelText) as never);
    expect(onValueChange).toHaveBeenCalledWith(false);
  });

  it('etikete dokunmak da toggle eder (basma satira yayilir)', () => {
    const onValueChange = jest.fn();
    const { getByText } = render(
      <ToggleRow value={false} onValueChange={onValueChange} label="Gizlilik">
        <Text>Gizlilik</Text>
      </ToggleRow>
    );
    fireEvent.press(getByText('Gizlilik'));
    expect(onValueChange).toHaveBeenCalledWith(true);
  });

  it('switch rolu, etiket, ipucu ve checked/disabled durumunu verir', () => {
    const { getAllByLabelText } = render(
      <ToggleRow value label="Gizlilik" hint="Ad gizlenir" onValueChange={jest.fn()}>
        <Text>Gizlilik</Text>
      </ToggleRow>
    );
    const row = findRow(getAllByLabelText);
    expect(row.props.accessibilityRole).toBe('switch');
    expect(row.props.accessibilityHint).toBe('Ad gizlenir');
    expect(row.props.accessibilityState).toEqual({ checked: true, disabled: false });
  });

  it('ic Switch tek odak kalmasi icin gizli ve dokunusa kapali', () => {
    const { UNSAFE_getByType } = render(
      <ToggleRow value={false} onValueChange={jest.fn()} label="Gizlilik">
        <Text>Gizlilik</Text>
      </ToggleRow>
    );
    const wrapper = UNSAFE_getByType(Switch).parent;
    expect(wrapper?.props.pointerEvents).toBe('none');
    expect(wrapper?.props.importantForAccessibility).toBe('no-hide-descendants');
    expect(wrapper?.props.accessibilityElementsHidden).toBe(true);
  });

  it('Switch degeri ve renkleri value/props ile eslesir', () => {
    const { UNSAFE_getByType } = render(
      <ToggleRow
        value
        onValueChange={jest.fn()}
        label="Gizlilik"
        trackColor={{ false: '#ccc', true: '#0a0' }}
        thumbColor="#fff"
      >
        <Text>Gizlilik</Text>
      </ToggleRow>
    );
    const sw = UNSAFE_getByType(Switch);
    expect(sw.props.value).toBe(true);
    expect(sw.props.trackColor).toEqual({ false: '#ccc', true: '#0a0' });
    expect(sw.props.thumbColor).toBe('#fff');
  });

  it('disabled iken satir pasif ve durumu disabled', () => {
    const { getAllByLabelText } = render(
      <ToggleRow value={false} disabled onValueChange={jest.fn()} label="Gizlilik">
        <Text>Gizlilik</Text>
      </ToggleRow>
    );
    const row = findRow(getAllByLabelText);
    expect(row.props.disabled).toBe(true);
    expect((row.props.accessibilityState as { disabled: boolean }).disabled).toBe(true);
  });
});

describe('TogglePressable + InertControl', () => {
  it('kendi Switch iceren duzenlerde tek dokunusta tek cagri yapar', () => {
    const onValueChange = jest.fn();
    const { getAllByLabelText, UNSAFE_getByType } = render(
      <TogglePressable value={false} onValueChange={onValueChange} label="Gizlilik">
        <Text>Gizlilik</Text>
        <InertControl>
          <Switch value={false} />
        </InertControl>
      </TogglePressable>
    );
    fireEvent.press(findRow(getAllByLabelText) as never);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(UNSAFE_getByType(Switch).parent?.props.pointerEvents).toBe('none');
  });
});
