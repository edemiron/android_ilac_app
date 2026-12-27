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

jest.mock('../../../contexts/ThemeContext', () => {
  const actual = jest.requireActual('../../../contexts/ThemeContext');
  return { ...actual, useTheme: () => ({ colors: actual.lightColors, isDark: false }) };
});
jest.mock('../../../contexts/LanguageContext', () => ({
  useLanguage: () => ({ language: 'tr' }),
}));

import { Text, Switch } from 'react-native';
import { lightColors } from '../../../contexts/ThemeContext';
import { getSwitchColors } from '../../../theme/menu';
import { ToggleRow, TogglePressable, InertControl } from '../../../components/common/ToggleRow';

type Host = { type: unknown; props: Record<string, unknown> };

// TouchableOpacity dize mock'u erisilebilir sayilmaz: satiri tip ile bul.
function findRow(getAll: (label: string, o: { includeHiddenElements: boolean }) => Host[]) {
  return getAll('Gizlilik', { includeHiddenElements: true }).find(
    el => el.type === 'TouchableOpacity'
  ) as Host;
}

/** Switch, MenuSwitch içinde durur; gizleme kabı (InertControl) üst atalardan biridir. */
type TreeNode = { parent: TreeNode | null; props: Record<string, unknown> };
function inertAncestor(node: TreeNode): TreeNode | null {
  let current = node.parent;
  while (current && current.props.pointerEvents !== 'none') current = current.parent;
  return current;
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
    const wrapper = inertAncestor(UNSAFE_getByType(Switch));
    expect(wrapper?.props.pointerEvents).toBe('none');
    expect(wrapper?.props.importantForAccessibility).toBe('no-hide-descendants');
    expect(wrapper?.props.accessibilityElementsHidden).toBe(true);
  });

  it.each([
    [true, 'Açık'],
    [false, 'Kapalı'],
  ])('deger %s: tek renk kumesi ve "%s" yazisi (durum yalniz renkle anlatilmaz)', (value, word) => {
    const { UNSAFE_getByType, getByText } = render(
      <ToggleRow value={value} onValueChange={jest.fn()} label="Gizlilik">
        <Text>Gizlilik</Text>
      </ToggleRow>
    );
    const sw = UNSAFE_getByType(Switch);
    expect(sw.props.value).toBe(value);
    const { trackColor, thumbColor } = getSwitchColors(lightColors, value);
    expect(sw.props.trackColor).toEqual(trackColor);
    expect(sw.props.thumbColor).toBe(thumbColor);
    expect(getByText(word, { includeHiddenElements: true })).toBeTruthy();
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
