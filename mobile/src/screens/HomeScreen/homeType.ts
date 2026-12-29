import type { TextStyle } from 'react-native';
import { seniorFontSize } from '../../theme/a11y';

/**
 * Bugün ekranının yazı ölçüsü: Kolay Mod'da büyür, satır yüksekliği boyutla birlikte gelir.
 * Büyük başlıklar daha sıkı, gövde daha açık dizilir.
 */
export function homeType(
  size: number,
  senior: boolean
): Pick<TextStyle, 'fontSize' | 'lineHeight'> {
  const fontSize = seniorFontSize(size, senior);
  return { fontSize, lineHeight: Math.round(fontSize * (size >= 20 ? 1.2 : 1.35)) };
}
