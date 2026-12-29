/** Şerit son 10 hapı tek tek gösterir: dolu göz sayısı kalan hap sayısıdır, en fazla 10. */
import { render } from '@testing-library/react-native';

jest.mock('react-native', () => require('../../helpers/kutuTestKit').reactNativeMock());
jest.mock('../../../contexts/ThemeContext', () => ({ useTheme: () => ({ isDark: false }) }));

import { BlisterStrip } from '../../../components/common/BlisterStrip';

const COLOR = '#EF4444';

const filledPockets = (count: number) => {
  const { UNSAFE_root } = render(<BlisterStrip count={count} color={COLOR} />);
  const [pill] = UNSAFE_root.findAll(
    (node: { type: unknown; props: { fill?: string } }) =>
      typeof node.type === 'string' && node.props.fill === COLOR
  );
  return pill ? (pill.props.d.match(/M/g) ?? []).length : 0;
};

describe('BlisterStrip', () => {
  it.each([
    [0, 0],
    [1, 1],
    [4, 4],
    [10, 10],
    [24, 10],
    [-2, 0],
  ])('%i hap kaldıysa %i göz dolu', (count, expected) => {
    expect(filledPockets(count)).toBe(expected);
  });

  it('ekran okuyucudan gizlidir; sayı yanında yazar', () => {
    const { toJSON } = render(<BlisterStrip count={3} color={COLOR} />);
    expect(toJSON()).toMatchObject({
      props: {
        importantForAccessibility: 'no-hide-descendants',
        accessibilityElementsHidden: true,
      },
    });
  });
});
