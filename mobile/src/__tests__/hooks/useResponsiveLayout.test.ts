import { renderHook } from '@testing-library/react-native';
import { useWindowDimensions } from 'react-native';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';

jest.mock('react-native', () => ({
  useWindowDimensions: jest.fn(),
}));

describe('useResponsiveLayout', () => {
  it('detects phone form factor (< 600dp)', () => {
    (useWindowDimensions as jest.Mock).mockReturnValue({
      width: 390,
      height: 844,
    });

    const { result } = renderHook(() => useResponsiveLayout());
    expect(result.current.isTablet).toBe(false);
    expect(result.current.numColumns).toBe(1);
    expect(result.current.horizontalPadding).toBe(16);
    expect(result.current.fontSizeMultiplier).toBe(1.0);
  });

  it('detects tablet form factor (>= 600dp / 768dp)', () => {
    (useWindowDimensions as jest.Mock).mockReturnValue({
      width: 800,
      height: 1280,
    });

    const { result } = renderHook(() => useResponsiveLayout());
    expect(result.current.isTablet).toBe(true);
    expect(result.current.numColumns).toBe(2);
    expect(result.current.contentMaxWidth).toBe(980);
    expect(result.current.horizontalPadding).toBe(24);
    expect(result.current.fontSizeMultiplier).toBe(1.15);
  });

  describe('tablet tespiti yalniz KISA kenara bakar', () => {
    const layoutFor = (width: number, height: number) => {
      (useWindowDimensions as jest.Mock).mockReturnValue({ width, height });
      return renderHook(() => useResponsiveLayout()).result.current;
    };

    it('844x390 (yatay telefon) tablet degil: 1 sutun, 640 okunur genislik', () => {
      const l = layoutFor(844, 390);
      expect(l.isTablet).toBe(false);
      expect(l.numColumns).toBe(1);
      expect(l.isLandscape).toBe(true);
      expect(l.contentMaxWidth).toBe(640);
      expect(l.fontSizeMultiplier).toBe(1.0);
    });

    it('900x500 (kisa/freeform pencere) tablet degil', () => {
      const l = layoutFor(900, 500);
      expect(l.isTablet).toBe(false);
      expect(l.numColumns).toBe(1);
      expect(l.contentMaxWidth).toBe(640);
    });

    it('1280x800 (yatay tablet) tablet: 980 tavan', () => {
      const l = layoutFor(1280, 800);
      expect(l.isTablet).toBe(true);
      expect(l.isLandscape).toBe(true);
      expect(l.contentMaxWidth).toBe(980);
    });

    it('690x841 (acik katlanabilir) tablet', () => {
      expect(layoutFor(690, 841).isTablet).toBe(true);
    });

    it('esik: 600x960 tablet, 599x960 degil', () => {
      expect(layoutFor(600, 960).isTablet).toBe(true);
      expect(layoutFor(599, 960).isTablet).toBe(false);
    });

    it('390x844 telefon: icerik genisligi pencere genisligi (degismez)', () => {
      const l = layoutFor(390, 844);
      expect(l.isTablet).toBe(false);
      expect(l.contentMaxWidth).toBe(390);
    });
  });
});
