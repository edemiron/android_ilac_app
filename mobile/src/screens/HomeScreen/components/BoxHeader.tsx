import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { MIN_TOUCH_TARGET, SENIOR_TOUCH_TARGET } from '../../../theme/a11y';
import { MENU } from '../../../theme/menu';
import { usePillboxColors } from '../../../theme/pillbox';
import type { HomeCopy } from '../copy';
import { pillboxType } from '../../../theme/pillboxType';

/** Başlık ve SOS yan yana kalsın diye üst satırın yazı ölçeği sınırlanır. */
const HEADER_MAX_FONT_SCALE = 1.5;

interface BoxHeaderProps {
  title: string;
  greeting: string;
  copy: HomeCopy;
  senior: boolean;
  onNotificationsPress: () => void;
  onSosPress: () => void;
}

/** Kutunun üstü: gün, selamlama, bildirimler ve acil durum. */
export function BoxHeader({
  title,
  greeting,
  copy,
  senior,
  onNotificationsPress,
  onSosPress,
}: BoxHeaderProps) {
  const box = usePillboxColors();
  const buttonSize = senior ? SENIOR_TOUCH_TARGET : MIN_TOUCH_TARGET;

  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <Text
          style={[pillboxType(22, senior), styles.title, { color: box.ink }]}
          maxFontSizeMultiplier={HEADER_MAX_FONT_SCALE}
          accessibilityRole="header"
        >
          {title}
        </Text>
        <Text
          style={[pillboxType(15, senior), { color: box.mutedInk }]}
          maxFontSizeMultiplier={HEADER_MAX_FONT_SCALE}
        >
          {greeting}
        </Text>
      </View>

      <TouchableOpacity
        style={[
          styles.button,
          { width: buttonSize, minHeight: buttonSize, backgroundColor: box.tray },
        ]}
        onPress={onNotificationsPress}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel={copy.notifications}
      >
        <Ionicons name="notifications-outline" size={MENU.icon.row} color={box.ink} />
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.button, styles.sos, { minHeight: buttonSize, backgroundColor: box.ink }]}
        onPress={onSosPress}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel={copy.sos}
        accessibilityHint={copy.sosHint}
      >
        <Text
          style={[pillboxType(17, senior), styles.sosText, { color: box.sosInk }]}
          maxFontSizeMultiplier={HEADER_MAX_FONT_SCALE}
        >
          SOS
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 4,
    paddingBottom: 14,
  },
  texts: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontWeight: '700',
  },
  button: {
    borderRadius: MENU.radius.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sos: {
    paddingHorizontal: 14,
  },
  sosText: {
    fontWeight: '800',
  },
});
