import React from 'react';

// Gercek ikon kutuphanesi native modul ister; sinif bilesen taklitleri kullanilir.
jest.mock('react-native-vector-icons/Ionicons', () => {
  const ReactLib = require('react');
  class Ionicons extends ReactLib.PureComponent {
    static defaultProps = { size: 12, allowFontScaling: false };
    render() {
      return null;
    }
  }
  return { __esModule: true, default: Ionicons };
});
jest.mock('react-native-vector-icons/MaterialCommunityIcons', () => {
  const ReactLib = require('react');
  class MaterialCommunityIcons extends ReactLib.PureComponent {
    static defaultProps = { size: 12, allowFontScaling: false };
    render() {
      return null;
    }
  }
  return { __esModule: true, default: MaterialCommunityIcons };
});

import { applyIconA11yDefaults, ICON_A11Y_DEFAULTS } from '../../utils/iconA11y';

describe('iconA11y', () => {
  class Fake extends React.PureComponent {
    static defaultProps: Record<string, unknown> = { size: 12, allowFontScaling: false };
    override render() {
      return null;
    }
  }

  it("sinif bilesenin defaultProps'unu korur ve a11y gizleme props'larini ekler", () => {
    expect(applyIconA11yDefaults([Fake])).toBe(1);
    expect(Fake.defaultProps).toMatchObject({
      size: 12,
      allowFontScaling: false,
      accessible: false,
      importantForAccessibility: 'no-hide-descendants',
      accessibilityElementsHidden: true,
    });
  });

  it('string (jest mock) ve undefined girdilerini atlar', () => {
    expect(applyIconA11yDefaults(['Ionicons', undefined, null])).toBe(0);
  });

  it('idempotenttir', () => {
    applyIconA11yDefaults([Fake]);
    const first = { ...Fake.defaultProps };
    applyIconA11yDefaults([Fake]);
    expect(Fake.defaultProps).toEqual(first);
  });

  it('defaultProps tanimsiz sinifta da calisir', () => {
    class Bare extends React.Component {
      static defaultProps?: Record<string, unknown>;
      override render() {
        return null;
      }
    }
    expect(applyIconA11yDefaults([Bare])).toBe(1);
    expect(Bare.defaultProps).toEqual(ICON_A11Y_DEFAULTS);
  });

  it('modul yuklenince Ionicons ve MaterialCommunityIcons yamalanir', () => {
    const Ionicons = require('react-native-vector-icons/Ionicons').default;
    const Mci = require('react-native-vector-icons/MaterialCommunityIcons').default;
    for (const Icon of [Ionicons, Mci]) {
      expect(Icon.defaultProps).toMatchObject({ size: 12, ...ICON_A11Y_DEFAULTS });
    }
  });
});
