/**
 * PillGlyph — ilacı kendi biçimi ve rengiyle çizer ("Kutu" tasarımının renk kaynağı).
 *
 * Süstür: ilacın adı her zaman yanında ya da erişilebilirlik etiketinde yazar, bu yüzden ekran
 * okuyucudan gizlidir.
 */
import type { ReactElement } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { resolveMedicineForm } from '../../domain/medicineForm';
import { shiftLightness } from '../../theme/contrast';
import type { Medicine, MedicineForm } from '../../types';

/** Gölgeli kenar: ilacın renginin koyusu. */
const EDGE_STEP = -0.16;
const SHINE = '#FFFFFF';
/** Kapsülün ikinci yarısı, etiket ve kapak gibi nötr parçalar. */
const NEUTRAL = '#EDF1F1';

const SHAPES: Record<MedicineForm, (color: string, edge: string) => ReactElement> = {
  tablet: (color, edge) => (
    <>
      <Circle cx={24} cy={25.5} r={14.5} fill={edge} />
      <Circle cx={24} cy={23} r={14.5} fill={color} />
      <Path d="M14 23h20" stroke={edge} strokeWidth={2} />
      <Path
        d="M13.5 18a12 12 0 0 1 9-6.5"
        stroke={SHINE}
        strokeWidth={2.4}
        strokeLinecap="round"
        fill="none"
        opacity={0.8}
      />
    </>
  ),
  capsule: color => (
    <G transform="rotate(-32 24 24)">
      <Rect x={5} y={15.5} width={38} height={17} rx={8.5} fill={color} />
      <Path d="M24 15.5h10.5a8.5 8.5 0 0 1 0 17H24z" fill={NEUTRAL} />
      <Path d="M12 19.3h23" stroke={SHINE} strokeWidth={2.6} strokeLinecap="round" opacity={0.55} />
    </G>
  ),
  drops: color => (
    <>
      <Path d="M24 8c6 8 11 13.5 11 20a11 11 0 0 1-22 0c0-6.5 5-12 11-20z" fill={color} />
      <Path
        d="M18 27a6.5 6.5 0 0 0 4.5 7"
        stroke={SHINE}
        strokeWidth={2.6}
        strokeLinecap="round"
        fill="none"
        opacity={0.75}
      />
    </>
  ),
  syrup: (color, edge) => (
    <>
      <Rect x={18} y={5} width={12} height={7} rx={2} fill={edge} />
      <Path d="M17 12h14l3 7v18a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V19z" fill={color} />
      <Rect x={14} y={23} width={20} height={10} fill={SHINE} opacity={0.85} />
    </>
  ),
  injection: (color, edge) => (
    <G transform="rotate(-40 24 24)">
      <Rect x={12} y={19} width={22} height={10} rx={2} fill={color} />
      <Path d="M34 24h10M8 18v12M8 24h4" stroke={NEUTRAL} strokeWidth={2.6} />
      <Path d="M18 19v5M23 19v5M28 19v5" stroke={edge} strokeWidth={1.6} />
    </G>
  ),
  cream: (color, edge) => (
    <>
      <Path d="M15 8h18l-2.5 26h-13z" fill={color} />
      <Rect x={18.5} y={34} width={11} height={7} rx={1.5} fill={edge} />
      <Path d="M19 17h10" stroke={edge} strokeWidth={3} />
    </>
  ),
  spray: (color, edge) => (
    <>
      <Path d="M18 8h9v6h-9zM12 9h6" stroke={edge} strokeWidth={3} fill={edge} />
      <Rect x={14} y={15} width={19} height={26} rx={5} fill={color} />
      <Rect x={14} y={23} width={19} height={8} fill={SHINE} opacity={0.7} />
    </>
  ),
  inhaler: (color, edge) => (
    <>
      <Path d="M17 6h13v16h6v16a3 3 0 0 1-3 3H20a3 3 0 0 1-3-3z" fill={color} />
      <Path d="M36 26h6v11h-6z" fill={NEUTRAL} />
      <Rect x={19} y={6} width={9} height={9} rx={1} fill={edge} />
    </>
  ),
  powder: (color, edge) => (
    <>
      <Path d="M12 7h24v34H12z" fill={color} />
      <Path d="M12 12h24" stroke={edge} strokeWidth={2.6} strokeDasharray="3 2" />
      <Circle cx={24} cy={26} r={6} fill={edge} />
    </>
  ),
  patch: (color, edge) => (
    <G transform="rotate(-28 24 24)">
      <Rect x={7} y={15} width={34} height={18} rx={9} fill={color} />
      <Rect x={18.5} y={18.5} width={11} height={11} rx={2} fill={edge} />
    </G>
  ),
  suppository: color => (
    <>
      <Path
        d="M24 6c6 6 8 13 8 22v9a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4v-9c0-9 2-16 8-22z"
        fill={color}
      />
      <Path d="M20 20v16" stroke={SHINE} strokeWidth={2.4} strokeLinecap="round" opacity={0.7} />
    </>
  ),
  other: (color, edge) => (
    <>
      <Rect x={9} y={13} width={30} height={26} rx={5} fill={color} />
      <Path d="M24 20v12M18 26h12" stroke={edge} strokeWidth={3.5} strokeLinecap="round" />
    </>
  ),
};

interface PillGlyphProps {
  medicine: Pick<Medicine, 'color' | 'form' | 'dosage' | 'stockUnit'>;
  size: number;
}

export function PillGlyph({ medicine, size }: PillGlyphProps) {
  const { color } = medicine;
  // Biçim bilinmiyorsa yuvarlak tablet: "ilaç" için genel işaret.
  const shape = SHAPES[resolveMedicineForm(medicine) ?? 'tablet'];
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
    >
      <Svg width={size} height={size} viewBox="0 0 48 48">
        <Ellipse cx={24} cy={42} rx={13} ry={2.2} fill="#000000" opacity={0.18} />
        {shape(color, shiftLightness(color, EDGE_STEP))}
      </Svg>
    </View>
  );
}
