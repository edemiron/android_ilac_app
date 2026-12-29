/**
 * SegmentTabs tests — Sprint 107.3 (Radikal UI Mimarisi).
 */

import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';

let mockFontScale = 1;
jest.mock('react-native', () => ({
  StyleSheet: {
    create: <T,>(styles: T): T => styles,
    flatten: <T,>(styles: T): T => styles,
  },
  Platform: { OS: 'android' },
  View: 'View',
  Text: 'Text',
  ScrollView: ({ children }: { children: React.ReactNode }) => children,
  TouchableOpacity: 'TouchableOpacity',
  useWindowDimensions: () => ({ fontScale: mockFontScale }),
}));

jest.mock('react-native-vector-icons/Ionicons', () => 'Ionicons');

jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      surfaceContainerHigh: '#f5f5f5',
      card: '#fff',
      primary: '#4ECDC4',
      textOnPrimary: '#fff',
      textSecondary: '#666',
      textMuted: '#9CA3AF',
    },
    isDark: false,
  }),
}));

import { SegmentTabs } from '../../../components/common/SegmentTabs';

describe('SegmentTabs', () => {
  const items = [
    { key: 'all', label: 'Tümü' },
    { key: 'pending', label: 'Bekleyen' },
    { key: 'done', label: 'Tamamlanan' },
  ];

  it('renders all items', () => {
    const { getByText } = render(<SegmentTabs items={items} value="all" onChange={jest.fn()} />);
    expect(getByText('Tümü')).toBeTruthy();
    expect(getByText('Bekleyen')).toBeTruthy();
    expect(getByText('Tamamlanan')).toBeTruthy();
  });

  it('calls onChange with correct key on press', () => {
    const onChange = jest.fn();
    const { UNSAFE_root } = render(<SegmentTabs items={items} value="all" onChange={onChange} />);
    const tab = UNSAFE_root.findByProps({ accessibilityLabel: 'Bekleyen' });
    fireEvent.press(tab);
    expect(onChange).toHaveBeenCalledWith('pending');
  });

  it('sayıyı ekran okuyucu etiketine de koyar', () => {
    const { UNSAFE_root } = render(
      <SegmentTabs
        items={[
          { key: 'a', label: 'Uyarılar', count: 3 },
          { key: 'b', label: 'İlaçlar', count: 5, accessibilityLabel: 'Beş ilaç' },
        ]}
        value="a"
        onChange={jest.fn()}
      />
    );
    const etiketler = UNSAFE_root.findAllByProps({ accessibilityRole: 'tab' }).map(
      (tab: { props: { accessibilityLabel?: string } }) => tab.props.accessibilityLabel
    );
    expect(etiketler).toEqual(['Uyarılar, 3', 'Beş ilaç']);
  });

  it('shows count when item has count prop', () => {
    const itemsWithCount = [
      { key: 'all', label: 'Tümü', count: 12 },
      { key: 'pending', label: 'Bekleyen', count: 3 },
    ];
    const { getByText } = render(
      <SegmentTabs items={itemsWithCount} value="all" onChange={jest.fn()} />
    );
    expect(getByText(/12/)).toBeTruthy();
    expect(getByText(/3/)).toBeTruthy();
  });

  it('marks active tab with selected state', () => {
    const { UNSAFE_root } = render(
      <SegmentTabs items={items} value="pending" onChange={jest.fn()} />
    );
    const activeTab = UNSAFE_root.findByProps({ accessibilityLabel: 'Bekleyen' });
    expect(activeTab.props.accessibilityState.selected).toBe(true);
  });

  it('marks inactive tab with selected=false', () => {
    const { UNSAFE_root } = render(<SegmentTabs items={items} value="all" onChange={jest.fn()} />);
    const inactiveTab = UNSAFE_root.findByProps({ accessibilityLabel: 'Bekleyen' });
    expect(inactiveTab.props.accessibilityState.selected).toBe(false);
  });

  it('renders icons when item has icon prop', () => {
    const itemsWithIcons = [
      { key: 'list', label: 'Liste', icon: 'list' },
      { key: 'grid', label: 'Izgara', icon: 'grid' },
    ];
    const { UNSAFE_root } = render(
      <SegmentTabs items={itemsWithIcons} value="list" onChange={jest.fn()} />
    );
    expect(UNSAFE_root).toBeTruthy();
  });

  describe('tipografi ve dokunma hedefi', () => {
    const flat = (style: unknown): Record<string, any> =>
      Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

    it('sekme minHeight 48, etiket >= 14sp ve sarilabilir', () => {
      const { UNSAFE_root } = render(
        <SegmentTabs items={items} value="all" onChange={jest.fn()} />
      );
      const tab = UNSAFE_root.findByProps({ accessibilityLabel: 'Bekleyen' });
      expect(flat(tab.props.style).minHeight).toBe(48);
      const label = UNSAFE_root.findAllByType('Text').find(
        (t: { props: { children?: unknown } }) => {
          const c = t.props.children;
          return [c].flat(Infinity).join('').includes('Bekleyen');
        }
      )!;
      const style = flat(label.props.style);
      expect(style.fontSize).toBeGreaterThanOrEqual(14);
      expect(style.flexShrink).toBe(1);
      expect(style.textAlign).toBe('center');
    });

    it('buyuk yazida dilimler esit degil, yazisi kadar genis ("Rapor" harfinden bolunmez)', () => {
      const slice = () => {
        const { UNSAFE_root, unmount } = render(
          <SegmentTabs items={items} value="all" onChange={jest.fn()} />
        );
        const style = flat(UNSAFE_root.findByProps({ accessibilityLabel: 'Bekleyen' }).props.style);
        unmount();
        return style;
      };
      expect(slice().flex).toBe(1);
      mockFontScale = 1.3;
      expect(slice()).toMatchObject({ flexGrow: 1, flexShrink: 1 });
      expect(slice().flex).toBeUndefined();
      mockFontScale = 1;
    });

    it('kaydirmasiz: etiket 2 satira izin verir; kaydirmali: tek satir', () => {
      const labelLines = (scrollable: boolean) => {
        const { UNSAFE_root } = render(
          <SegmentTabs items={items} value="all" onChange={jest.fn()} scrollable={scrollable} />
        );
        return UNSAFE_root.findAllByType('Text')[0].props.numberOfLines;
      };
      expect(labelLines(false)).toBe(2);
      expect(labelLines(true)).toBe(1);
    });
  });

  it('scrollable variant uses ScrollView wrapper', () => {
    const { UNSAFE_root } = render(
      <SegmentTabs items={items} value="all" onChange={jest.fn()} scrollable />
    );
    expect(UNSAFE_root).toBeTruthy();
  });
});
