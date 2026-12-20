/**
 * UserAvatar — büyük yazı ölçeğinde baş harflerin kırpılmaması.
 * font_scale 2.0'da "MK" daire içinde "M"ye kırpılıp soldan taşıyordu.
 */

import React from 'react';
import { render } from '@testing-library/react-native';
import { AVATAR_INITIALS_TEXT_PROPS } from '../../../theme/a11y';

jest.mock('react-native', () => ({
  View: 'View',
  Text: 'Text',
  StyleSheet: { create: <T,>(s: T): T => s, flatten: <T,>(s: T): T => s },
}));

jest.mock('../../../contexts/ThemeContext', () => ({
  useTheme: () => ({ colors: { primary: '#0D9488' }, isDark: false }),
}));

import { UserAvatar } from '../../../screens/HomeScreen/components/UserAvatar';

describe('UserAvatar', () => {
  it('baş harfler ad ve soyadın ilk harfleridir', () => {
    const { getByText } = render(<UserAvatar displayName="Mehmet Kaya" />);
    expect(getByText('MK')).toBeTruthy();
  });

  it('baş harf metni ölçek tavanı, tek satır ve sığdırma ile çizilir', () => {
    const { getByText } = render(<UserAvatar displayName="Mehmet Kaya" size={36} />);
    const text = getByText('MK');
    expect(text.props.maxFontSizeMultiplier).toBe(AVATAR_INITIALS_TEXT_PROPS.maxFontSizeMultiplier);
    expect(text.props.numberOfLines).toBe(1);
    expect(text.props.adjustsFontSizeToFit).toBe(true);
    expect(text.props.minimumFontScale).toBe(AVATAR_INITIALS_TEXT_PROPS.minimumFontScale);
  });

  it('ad yoksa ? yer tutucusu gösterir', () => {
    const { getByText } = render(<UserAvatar />);
    expect(getByText('?')).toBeTruthy();
  });
});
