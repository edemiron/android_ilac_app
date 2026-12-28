import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { AppModal } from './AppModal';
import { useTheme, type ThemeColors } from '../../contexts/ThemeContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSeniorMode } from '../../hooks/useSeniorMode';
import {
  MIN_TOUCH_TARGET,
  SENIOR_TOUCH_TARGET,
  seniorFontSize,
  seniorLineHeight,
} from '../../theme/a11y';
import { pickOnColor } from '../../theme/contrast';
import { getMenuColors, MENU } from '../../theme/menu';
import { layout } from '../../theme/tokens';

export type AlertType = 'info' | 'success' | 'warning' | 'error' | 'confirm';

export interface AlertButton {
  text: string;
  onPress?: () => void;
  style?: 'default' | 'cancel' | 'destructive';
}

export interface AlertItem {
  icon?: string;
  iconColor?: string;
  title: string;
  subtitle?: string;
}

interface CustomAlertProps {
  visible: boolean;
  type?: AlertType;
  title: string;
  message?: string;
  items?: AlertItem[];
  buttons?: AlertButton[];
  /** `false`: geri tuşu kapatmaz; düğmesi iş yapan kutu yanıtsız kapanmasın. */
  cancelable?: boolean;
  onClose: () => void;
}

const ALERT_ICONS: Record<AlertType, string> = {
  info: 'information-circle',
  success: 'checkmark-circle',
  warning: 'warning',
  error: 'alert-circle',
  confirm: 'help-circle',
};

/** Durum rengi temadan gelir; ikon ve alt başlık metni kart üstünde AA kontrast taşır. */
function getAlertInk(type: AlertType, colors: ThemeColors): string {
  switch (type) {
    case 'success':
      return colors.successText;
    case 'warning':
      return colors.warningText;
    case 'error':
      return colors.error;
    default:
      return colors.primaryText;
  }
}

function CustomAlert({
  visible,
  type = 'info',
  title,
  message,
  items,
  buttons,
  cancelable = true,
  onClose,
}: CustomAlertProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const { t } = useLanguage();
  // Kolay Mod: yalnız bayrak açıkken başlık/mesaj/düğme büyür (hook koşulsuz).
  const senior = useSeniorMode();
  const insets = useSafeAreaInsets();

  const ink = getAlertInk(type, colors);

  const defaultButtons: AlertButton[] = buttons || [{ text: t('ok') || 'Tamam', onPress: onClose }];

  const seniorTitleStyle = senior && {
    fontSize: seniorFontSize(styles.title.fontSize, true),
  };
  const seniorMessageSize = seniorFontSize(styles.message.fontSize, true);
  const seniorMessageStyle = senior && {
    fontSize: seniorMessageSize,
    lineHeight: seniorLineHeight(
      styles.message.lineHeight,
      styles.message.fontSize,
      seniorMessageSize
    ),
  };
  const seniorButtonStyle = senior && { minHeight: SENIOR_TOUCH_TARGET };
  const seniorButtonTextStyle = senior && {
    fontSize: seniorFontSize(styles.buttonText.fontSize, true),
  };

  const handleButtonPress = (button: AlertButton) => {
    // Önce kapat: düğmenin işi yeni bir uyarı açarsa o uyarı ekranda kalmalı.
    onClose();
    button.onPress?.();
  };

  return (
    <AppModal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={() => cancelable && onClose()}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.container,
            { backgroundColor: colors.card, paddingBottom: Math.max(insets.bottom, 12) + 12 },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <Ionicons name={ALERT_ICONS[type]} size={28} color={ink} />
            <Text
              style={[styles.title, { color: colors.text }, seniorTitleStyle]}
              accessibilityRole="header"
            >
              {title}
            </Text>
          </View>

          <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
            {message && (
              <Text style={[styles.message, { color: colors.textSecondary }, seniorMessageStyle]}>
                {message}
              </Text>
            )}
            {items?.map((item, index) => (
              <View key={index} style={styles.item}>
                <Ionicons
                  name={item.icon || 'medical'}
                  size={MENU.icon.row}
                  color={item.iconColor || menu.icon}
                />
                <View style={styles.itemContent}>
                  <Text style={[styles.itemTitle, { color: colors.text }]} numberOfLines={1}>
                    {item.title}
                  </Text>
                  {item.subtitle && (
                    <Text style={[styles.itemSubtitle, { color: ink }]}>{item.subtitle}</Text>
                  )}
                </View>
              </View>
            ))}
          </ScrollView>

          {/* Buttons */}
          <View style={styles.buttonsContainer}>
            {defaultButtons.map((button, index) => {
              const isDestructive = button.style === 'destructive';
              const isCancel = button.style === 'cancel';
              const isPrimary = !isCancel && index === defaultButtons.length - 1;
              const isNormal = !isDestructive && !isCancel && !isPrimary;

              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.button,
                    seniorButtonStyle,
                    isPrimary && !isDestructive && { backgroundColor: colors.primary },
                    isDestructive && { backgroundColor: colors.error },
                    (isCancel || isNormal) && {
                      borderWidth: 1,
                      borderColor: menu.outline,
                    },
                  ]}
                  onPress={() => handleButtonPress(button)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                >
                  <Text
                    style={[
                      styles.buttonText,
                      seniorButtonTextStyle,
                      { color: colors.text },
                      isPrimary && { color: colors.textOnPrimary },
                      isDestructive && { color: pickOnColor(colors.error) },
                    ]}
                  >
                    {button.text}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: layout.readableContentMaxWidth,
    maxHeight: '88%',
    borderTopLeftRadius: MENU.radius.sheet,
    borderTopRightRadius: MENU.radius.sheet,
    paddingHorizontal: 20,
    paddingTop: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    flex: 1,
  },
  message: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 16,
  },
  body: {
    flexGrow: 0,
    flexShrink: 1,
    marginBottom: 8,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    gap: 10,
  },
  itemContent: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  itemSubtitle: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 2,
  },
  buttonsContainer: {
    gap: 10,
  },
  button: {
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: MENU.radius.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default CustomAlert;
