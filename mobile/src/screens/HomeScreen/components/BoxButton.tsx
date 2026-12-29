import { StyleSheet, Text, TouchableOpacity, type StyleProp, type ViewStyle } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { MENU } from '../../../theme/menu';
import { usePillboxColors } from '../../../theme/pillbox';
import { pillboxType } from '../../../theme/pillboxType';

interface BoxButtonProps {
  title: string;
  /**
   * `take`: dozu alındı yapan tek parlak düğme. `takeLate`: aynı eylem, ama erken ya da geç alım
   * dikkat istediği için soluk dolgulu; "Dozu atla" ile karışmaz. `outline`: diğer eylemler.
   * `text`: bilgi açan, çerçevesiz düğme.
   */
  variant: 'take' | 'takeLate' | 'outline' | 'text';
  icon?: string;
  senior: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Koyu kutu yüzeyinin düğmesi. */
export function BoxButton({ title, variant, icon, senior, onPress, style }: BoxButtonProps) {
  const box = usePillboxColors();
  const isTake = variant === 'take' || variant === 'takeLate';
  const ink = variant === 'take' ? box.onTake : box.ink;

  return (
    <TouchableOpacity
      style={[
        styles.button,
        isTake ? styles.take : styles.outline,
        senior && (isTake ? styles.takeSenior : styles.outlineSenior),
        variant === 'take' && { backgroundColor: box.take, borderColor: box.take },
        variant === 'takeLate' && { backgroundColor: box.takeSoft, borderColor: box.take },
        !isTake && { borderColor: variant === 'outline' ? box.outline : 'transparent' },
        style,
      ]}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      {icon && <Ionicons name={icon} size={isTake ? 28 : 20} color={ink} />}
      <Text
        style={[
          pillboxType(isTake ? 22 : 17, senior),
          isTake ? styles.takeText : styles.outlineText,
          { color: ink },
        ]}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  take: {
    minHeight: 68,
    gap: 12,
    borderRadius: 14,
    borderWidth: 2,
  },
  takeSenior: {
    minHeight: 80,
  },
  outline: {
    minHeight: 52,
    gap: 8,
    borderRadius: MENU.radius.action,
    borderWidth: 1.5,
  },
  outlineSenior: {
    minHeight: 60,
  },
  takeText: {
    flexShrink: 1,
    textAlign: 'center',
    fontWeight: '800',
  },
  outlineText: {
    flexShrink: 1,
    textAlign: 'center',
    fontWeight: '700',
  },
});
