import { ImageStyle, TextStyle, ViewStyle } from 'react-native';

import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

type StyleDefinition = Record<string, ViewStyle | TextStyle | ImageStyle>;

let mockFontScale = 1;

// Mock React Native
jest.mock('react-native', () => ({
  useWindowDimensions: () => ({ width: 390, height: 844, scale: 1, fontScale: mockFontScale }),
  StyleSheet: {
    create: <T extends StyleDefinition>(styles: T): T => styles,
    hairlineWidth: 1,
    flatten: <T,>(style: T): T => style,
  },
  Platform: {
    OS: 'ios',
  },
  View: 'View',
  Text: 'Text',
  TouchableOpacity: 'TouchableOpacity',
  Switch: 'Switch',
  LayoutAnimation: {
    configureNext: jest.fn(),
    Presets: {
      easeInEaseOut: {},
    },
  },
  ActivityIndicator: 'ActivityIndicator',
  Linking: {
    openURL: jest.fn(),
  },
}));

// Mock dependencies
jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      primary: '#4ECDC4',
      text: '#1A1A2E',
      textMuted: '#999999',
      border: '#E0E0E0',
      divider: '#F0F0F0',
      card: '#FFFFFF',
      background: '#F8F9FA',
      textSecondary: '#666666',
      error: '#F44336',
    },
    isDark: false,
    theme: 'light',
    setTheme: jest.fn(),
  }),
}));

jest.mock('../../../contexts/LanguageContext', () => ({
  useLanguage: () => ({
    language: 'tr',
    setLanguage: jest.fn(),
    t: (key: string) => key,
  }),
}));

// v1.8.1: '@expo/vector-icons' mock'u buradaydi ama uygulamada o paket hic
// kullanilmiyordu — ikonlar 'react-native-vector-icons' uzerinden geliyor ve o
// da jest.setup.js'te mock'lu. Var olmayan bir modulu mock'lamak, paketin
// bagimlilik listesinde tutulmasini hakli gosteren tek referanstiydi (~ikon
// fontlari + JS ile APK'da olu yuk). Paket kaldirildi, mock da kaldirildi.
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');
jest.mock('../../../hooks/useHaptics', () => ({
  useHaptics: () => ({ light: jest.fn() }),
}));

describe('SettingRow Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFontScale = 1;
  });

  it('should export SettingRow component', () => {
    const { SettingRow } = require('../../../components/settings/SettingRow');
    expect(SettingRow).toBeDefined();
    expect(typeof SettingRow).toBe('function');
  });

  it('should export SettingIcon component', () => {
    const { SettingIcon } = require('../../../components/settings/SettingIcon');
    expect(SettingIcon).toBeDefined();
    expect(typeof SettingIcon).toBe('function');
  });

  it('should export SettingsSection component', () => {
    const { SettingsSection } = require('../../../components/settings/SettingsSection');
    expect(SettingsSection).toBeDefined();
    expect(typeof SettingsSection).toBe('function');
  });

  it('should create styles function', () => {
    const { createSettingsStyles } = require('../../../components/settings/styles');
    const mockColors = {
      primary: '#4ECDC4',
      text: '#1A1A2E',
      textMuted: '#999999',
      border: '#E0E0E0',
      divider: '#F0F0F0',
      card: '#FFFFFF',
      background: '#F8F9FA',
      textSecondary: '#666666',
    };

    const styles = createSettingsStyles(mockColors, false);

    expect(styles.container).toBeDefined();
    expect(styles.section).toBeDefined();
    expect(styles.settingRow).toBeDefined();
    expect(styles.pickerContainer).toBeDefined();
  });

  it('should export types', () => {
    const types = require('../../../components/settings/types');
    expect(types).toBeDefined();
  });

  describe('erisilebilirlik', () => {
    const icon = { name: 'notifications', color: '#000' };

    it('etiketsiz Switch a satir etiketini ve aciklamasini verir', () => {
      const { SettingRow } = require('../../../components/settings/SettingRow');
      const { Switch } = require('react-native');
      const { getAllByLabelText } = render(
        <SettingRow
          icon={icon}
          label="Bildirimler"
          description="Hatirlatma bildirimlerini ac"
          rightElement={<Switch value={false} onValueChange={jest.fn()} />}
        />
      );
      // Switch artik ekran okuyucudan gizli (satir tek odak); gizli ogeler dahil aranir.
      const sw = getAllByLabelText('Bildirimler', { includeHiddenElements: true }).find(
        el => el.type === 'Switch'
      );
      expect(sw).toBeDefined();
      expect(sw?.props.accessibilityHint).toBe('Hatirlatma bildirimlerini ac');
    });

    it('acik accessibilityLabel verilmis Switch in etiketini ezmez', () => {
      const { SettingRow } = require('../../../components/settings/SettingRow');
      const { Switch } = require('react-native');
      const { getByLabelText, getAllByLabelText } = render(
        <SettingRow
          icon={icon}
          label="Bildirimler"
          rightElement={
            <Switch value={false} onValueChange={jest.fn()} accessibilityLabel="Ozel etiket" />
          }
        />
      );
      const opts = { includeHiddenElements: true };
      expect(getByLabelText('Ozel etiket', opts).type).toBe('Switch');
      expect(getAllByLabelText('Bildirimler', opts).some(el => el.type === 'Switch')).toBe(false);
    });

    describe('Switch satiri: tum satir dokunulabilir', () => {
      // Test ortaminda TouchableOpacity dize olarak mock'lu (erisilebilir sayilmaz):
      // satiri etiket + tip ile bul (gercek RN'de rol 'switch').
      type Host = { type: unknown; props: Record<string, unknown> };
      const findRow = (
        getAll: (label: string, opts: { includeHiddenElements: boolean }) => Host[],
        label: string
      ) =>
        getAll(label, { includeHiddenElements: true }).find(
          el => el.type === 'TouchableOpacity'
        ) as Host;

      it('satira dokunmak onValueChange(!value) cagirir', () => {
        const { SettingRow } = require('../../../components/settings/SettingRow');
        const { Switch } = require('react-native');
        const onValueChange = jest.fn();
        const { getAllByLabelText } = render(
          <SettingRow
            icon={icon}
            label="Bildirimler"
            rightElement={<Switch value={false} onValueChange={onValueChange} />}
          />
        );
        fireEvent.press(findRow(getAllByLabelText, 'Bildirimler') as never);
        expect(onValueChange).toHaveBeenCalledTimes(1);
        expect(onValueChange).toHaveBeenCalledWith(true);
      });

      it('acik Switch satiri kapatir', () => {
        const { SettingRow } = require('../../../components/settings/SettingRow');
        const { Switch } = require('react-native');
        const onValueChange = jest.fn();
        const { getAllByLabelText } = render(
          <SettingRow
            icon={icon}
            label="Bildirimler"
            rightElement={<Switch value onValueChange={onValueChange} />}
          />
        );
        fireEvent.press(findRow(getAllByLabelText, 'Bildirimler') as never);
        expect(onValueChange).toHaveBeenCalledWith(false);
      });

      it('satir switch rolu, checked durumu ve etiketiyle tek odak noktasidir', () => {
        const { SettingRow } = require('../../../components/settings/SettingRow');
        const { Switch } = require('react-native');
        const { getAllByLabelText } = render(
          <SettingRow
            icon={icon}
            label="Bildirimler"
            description="Hatirlatma"
            rightElement={<Switch value onValueChange={jest.fn()} />}
          />
        );
        const row = findRow(getAllByLabelText, 'Bildirimler');
        expect(row.props.accessibilityRole).toBe('switch');
        expect(row.props.accessibilityLabel).toBe('Bildirimler');
        expect(row.props.accessibilityHint).toBe('Hatirlatma');
        expect(row.props.accessibilityState).toMatchObject({ checked: true });
        // Ic Switch gizli: varsayilan sorgularda (gizliler haric) yalniz satir bulunur.
        expect(getAllByLabelText('Bildirimler')).toHaveLength(1);
      });

      it('ic Switch dokunusa ve ekran okuyucuya kapali (cift tetikleme yok)', () => {
        const { SettingRow } = require('../../../components/settings/SettingRow');
        const { Switch } = require('react-native');
        const { getAllByLabelText, UNSAFE_getByType } = render(
          <SettingRow
            icon={icon}
            label="Bildirimler"
            rightElement={<Switch value={false} onValueChange={jest.fn()} />}
          />
        );
        const wrapper = UNSAFE_getByType(Switch).parent;
        expect(wrapper?.props.pointerEvents).toBe('none');
        expect(wrapper?.props.importantForAccessibility).toBe('no-hide-descendants');
        expect(findRow(getAllByLabelText, 'Bildirimler')).toBeDefined();
      });

      it('disabled Switch satiri toggle etmez', () => {
        const { SettingRow } = require('../../../components/settings/SettingRow');
        const { Switch } = require('react-native');
        const onValueChange = jest.fn();
        const { queryAllByLabelText } = render(
          <SettingRow
            icon={icon}
            label="Bildirimler"
            rightElement={<Switch value={false} disabled onValueChange={onValueChange} />}
          />
        );
        // Dokunulabilir satir yok: satir duz metin satiri olarak kalir.
        const rows = queryAllByLabelText('Bildirimler', { includeHiddenElements: true });
        expect(rows.some(el => el.type === 'TouchableOpacity')).toBe(false);
        expect(onValueChange).not.toHaveBeenCalled();
      });

      it('onPress olan satir kendi eylemini korur; Switch ayri calisir', () => {
        const { SettingRow } = require('../../../components/settings/SettingRow');
        const { Switch } = require('react-native');
        const onPress = jest.fn();
        const onValueChange = jest.fn();
        const { getAllByLabelText } = render(
          <SettingRow
            icon={icon}
            label="Alarm"
            onPress={onPress}
            rightElement={<Switch value={false} onValueChange={onValueChange} />}
          />
        );
        const row = findRow(getAllByLabelText, 'Alarm');
        expect(row.props.accessibilityRole).toBe('button');
        fireEvent.press(row as never);
        expect(onPress).toHaveBeenCalledTimes(1);
        expect(onValueChange).not.toHaveBeenCalled();
      });
    });

    it('Switch olmayan rightElement e dokunmaz', () => {
      const { SettingRow } = require('../../../components/settings/SettingRow');
      const { Text } = require('react-native');
      const { getByText } = render(
        <SettingRow icon={icon} label="Satir" rightElement={<Text>sag</Text>} />
      );
      expect(getByText('sag').props.accessibilityLabel).toBeUndefined();
    });

    it.each([
      ['forward', undefined],
      ['up', true],
      ['down', false],
    ] as const)('chevronDirection=%s icin expanded=%s', (dir, expected) => {
      const { SettingRow } = require('../../../components/settings/SettingRow');
      const { getByLabelText } = render(
        <SettingRow
          icon={icon}
          label="Gelismis"
          onPress={jest.fn()}
          chevronDirection={dir}
          showChevron
        />
      );
      const state = getByLabelText('Gelismis').props.accessibilityState;
      expect(state?.expanded).toBe(expected);
    });
  });

  describe('buyuk yazi yerlesimi', () => {
    const icon = { name: 'musical-notes', color: '#000' };
    const flat = (style: unknown): Record<string, unknown> =>
      ([] as unknown[]).concat(style).reduce<Record<string, unknown>>((acc, st) => {
        return st && typeof st === 'object' ? { ...acc, ...(st as object) } : acc;
      }, {});

    // Kok: erisilebilirlik sarmalayicisi View; ilk cocugu satirin kendisi.
    const rowStyle = (tree: unknown): unknown =>
      ((tree as { children?: { props?: { style?: unknown } }[] }).children ?? [])[0]?.props?.style;

    it('varsayilan olcekte satir yatay kalir', () => {
      const { SettingRow } = require('../../../components/settings/SettingRow');
      const { toJSON } = render(<SettingRow icon={icon} label="Alarm Melodisi" value="Zil" />);
      expect(flat(rowStyle(toJSON())).flexDirection).toBe('row');
    });

    it('fontScale >= 1.3 iken deger basligin altina yigilir', () => {
      mockFontScale = 1.3;
      const { SettingRow } = require('../../../components/settings/SettingRow');
      const { toJSON } = render(<SettingRow icon={icon} label="Alarm Melodisi" value="Zil" />);
      expect(flat(rowStyle(toJSON())).flexDirection).toBe('column');
    });

    it('buyuk yazida Switch satirda kalir', () => {
      mockFontScale = 2;
      const { SettingRow } = require('../../../components/settings/SettingRow');
      const { Switch } = require('react-native');
      const { toJSON } = render(
        <SettingRow
          icon={icon}
          label="Bildirimler"
          rightElement={<Switch value={false} onValueChange={jest.fn()} />}
        />
      );
      expect(flat(rowStyle(toJSON())).flexDirection).toBe('row');
    });

    it('buyuk yazida kucuk Ionicons rightElement satirda kalir', () => {
      mockFontScale = 2;
      const { SettingRow } = require('../../../components/settings/SettingRow');
      // jest.setup.js Ionicons'u 'Ionicons' dizesi olarak mock'lar.
      const Ionicons = 'Ionicons' as unknown as React.ElementType;
      const { toJSON } = render(
        <SettingRow
          icon={icon}
          label="Hakkinda"
          rightElement={<Ionicons name="open-outline" size={18} color="#000" />}
        />
      );
      expect(flat(rowStyle(toJSON())).flexDirection).toBe('row');
    });
  });
});
