import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MIN_TOUCH_TARGET, SENIOR_TOUCH_TARGET } from '../../../theme/a11y';
import { MENU } from '../../../theme/menu';
import { usePillboxColors } from '../../../theme/pillbox';
import { pillboxType } from '../../../theme/pillboxType';
import { layout } from '../../../theme/tokens';

interface UndoStripProps {
  text: string;
  actionLabel: string;
  /** Verilmezse yalnız bilgi yazılır. */
  onAction?: () => void;
  senior: boolean;
}

/** Ekranın altında, listenin üstünde duran kısa süreli şerit. */
export function UndoStrip({ text, actionLabel, onAction, senior }: UndoStripProps) {
  const box = usePillboxColors();
  return (
    <View style={styles.dock} pointerEvents="box-none">
      <View style={[styles.strip, { backgroundColor: box.tray, borderColor: box.outline }]}>
        <Text style={[pillboxType(16, senior), styles.text, { color: box.ink }]}>{text}</Text>
        {onAction && (
          <TouchableOpacity
            style={[styles.action, senior && styles.actionSenior, { backgroundColor: box.take }]}
            onPress={onAction}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
          >
            <Text style={[pillboxType(16, senior), styles.label, { color: box.onTake }]}>
              {actionLabel}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 12,
    alignItems: 'center',
  },
  // Büyük yazıda düğme metnin altına iner; metin asla kesilmez.
  strip: {
    width: '100%',
    maxWidth: layout.readableContentMaxWidth,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    elevation: 6,
  },
  text: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 180,
    fontWeight: '600',
  },
  action: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: MENU.radius.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionSenior: {
    minHeight: SENIOR_TOUCH_TARGET,
  },
  label: {
    fontWeight: '700',
  },
});
