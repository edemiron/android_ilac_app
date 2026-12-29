/**
 * BlisterStrip — stoğun son şeridi: 10 gözlü blister, kalan hap kadar dolu.
 *
 * Kutunun kaç adet olduğu kayıtta yoktur; bu yüzden oran değil, son 10 hap tek tek çizilir.
 * Süstür: kalan sayı her zaman yanında yazar, ekran okuyucudan gizlidir.
 */
import { StyleSheet, View } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { useTheme } from '../../contexts/ThemeContext';
import { shiftLightness } from '../../theme/contrast';

const POCKETS = 10;
const RADIUS = 7;
const PITCH = 18;
const WIDTH = 190;
const HEIGHT = 26;
const FIRST_X = 14;

const FOIL = {
  light: { base: '#CFD8DB', empty: '#A3AFB3' },
  dark: { base: '#354245', empty: '#1A2325' },
} as const;
/** Hapın gölgeli kenarı ve parlaması. */
const EDGE_STEP = -0.16;
const SHINE = '#FFFFFF';

const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

/** `from`-`to` arası gözler tek yol olarak çizilir: uzun listede öge sayısı artmaz. */
const pockets = (from: number, to: number, r: number, dx = 0, dy = 0) =>
  Array.from({ length: Math.max(0, to - from) }, (_, index) =>
    circle(FIRST_X + (from + index) * PITCH + dx, HEIGHT / 2 + dy, r)
  ).join('');

interface BlisterStripProps {
  count: number;
  color: string;
}

export function BlisterStrip({ count, color }: BlisterStripProps) {
  const { isDark } = useTheme();
  const foil = isDark ? FOIL.dark : FOIL.light;
  const filled = Math.min(POCKETS, Math.max(0, Math.ceil(count)));

  return (
    <View
      style={styles.strip}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${WIDTH} ${HEIGHT}`}>
        <Rect width={WIDTH} height={HEIGHT} rx={9} fill={foil.base} />
        {filled < POCKETS && <Path d={pockets(filled, POCKETS, RADIUS)} fill={foil.empty} />}
        {filled > 0 && (
          <>
            <Path d={pockets(0, filled, RADIUS)} fill={shiftLightness(color, EDGE_STEP)} />
            <Path d={pockets(0, filled, RADIUS - 0.8, 0, -0.8)} fill={color} />
            <Path d={pockets(0, filled, 1.6, -2.2, -3)} fill={SHINE} opacity={0.75} />
          </>
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    width: '100%',
    maxWidth: WIDTH,
    aspectRatio: WIDTH / HEIGHT,
  },
});
