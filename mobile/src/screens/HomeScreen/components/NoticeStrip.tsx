import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../../contexts/ThemeContext';
import { MIN_TOUCH_TARGET, SENIOR_TOUCH_TARGET } from '../../../theme/a11y';
import { MENU } from '../../../theme/menu';
import { pillboxType } from '../../../theme/pillboxType';

interface NoticeStripProps {
  tone: 'warning' | 'danger';
  title: string;
  text?: string;
  actionLabel: string;
  onAction: () => void;
  /** Verilirse kapatma düğmesi çizilir. */
  dismiss?: { label: string; onPress: () => void };
  senior: boolean;
  testID?: string;
}

/** Kutunun altında duran, tek eylemli uyarı şeridi. */
export function NoticeStrip({
  tone,
  title,
  text,
  actionLabel,
  onAction,
  dismiss,
  senior,
  testID,
}: NoticeStripProps) {
  const { colors } = useTheme();
  const surface = tone === 'danger' ? colors.errorContainer : colors.warningContainer;
  const ink = tone === 'danger' ? colors.onErrorContainer : colors.onWarningContainer;

  return (
    <View style={[styles.strip, { backgroundColor: surface }]} testID={testID}>
      <View style={styles.top}>
        <Ionicons name="warning-outline" size={MENU.icon.row} color={ink} />
        {/* Ekran açıkken beliren uyarı, araya girmeden ekran okuyucuya söylenir. */}
        <View
          style={styles.texts}
          accessible
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
        >
          <Text style={[pillboxType(16, senior), styles.title, { color: ink }]}>{title}</Text>
          {text && <Text style={[pillboxType(15, senior), { color: ink }]}>{text}</Text>}
        </View>
        {dismiss && (
          <TouchableOpacity
            style={styles.dismiss}
            onPress={dismiss.onPress}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={dismiss.label}
          >
            <Ionicons name="close" size={MENU.icon.header} color={ink} />
          </TouchableOpacity>
        )}
      </View>
      <TouchableOpacity
        style={[styles.action, senior && styles.actionSenior, { borderColor: ink }]}
        onPress={onAction}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={actionLabel}
      >
        <Text style={[pillboxType(16, senior), styles.title, { color: ink }]}>{actionLabel}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    padding: 14,
    gap: 10,
    borderRadius: 16,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  texts: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  title: {
    fontWeight: '700',
  },
  dismiss: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    marginTop: -12,
    marginRight: -12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  action: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: MENU.radius.action,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionSenior: {
    minHeight: SENIOR_TOUCH_TARGET,
  },
});
