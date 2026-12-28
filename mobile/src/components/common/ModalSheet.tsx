/**
 * ModalSheet — tüm geçici pencerelerin ortak kabuğu ("Dolu Göz" menü dili).
 *
 * Alttan açılır; başlık, kaydırılabilir gövde ve sabit alt eylem alanından oluşur. Ekranın
 * en çok %88'ini kaplar: büyük yazıda içerik uzarsa gövde kayar, düğmeler ekranda kalır.
 */

import React from 'react';
import { AppModal } from './AppModal';
import { MIN_TOUCH_TARGET } from '../../theme/a11y';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TouchableOpacity,
  ScrollView,
  type StyleProp,
  type ViewStyle,
  KeyboardAvoidingView,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';
import { layout } from '../../theme/tokens';
import { getMenuColors, MENU } from '../../theme/menu';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ModalSheetProps {
  visible: boolean;
  title?: string;
  showHandle?: boolean;
  showCloseButton?: boolean;
  scrollable?: boolean;
  /** Kapat düğmesinin ve arka planın ekran okuyucu etiketi. */
  closeLabel?: string;
  /**
   * Arka plana dokunmak kapatır mı? Geri dönüşü olmayan işlem ya da yarım kalmış form
   * taşıyan pencerede `false` verilir; kapatma yalnız düğmeler ve geri tuşuyla olur.
   */
  dismissOnBackdrop?: boolean;
  onClose: () => void;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function ModalSheet({
  visible,
  title,
  showHandle = true,
  showCloseButton = true,
  scrollable = false,
  closeLabel = 'Kapat',
  dismissOnBackdrop = true,
  onClose,
  children,
  actions,
  style,
}: ModalSheetProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 12) + 12;

  return (
    <AppModal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      {/* statusBarTranslucent pencere klavyeyle küçülmez; boşluğu her iki platformda biz veririz. */}
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <Pressable
          style={[styles.overlay, { backgroundColor: 'rgba(0, 0, 0, 0.5)' }]}
          onPress={dismissOnBackdrop ? onClose : undefined}
          accessible={dismissOnBackdrop}
          accessibilityLabel={closeLabel}
        >
          {/*
           * Pressable inside Pressable: stops event propagation so taps on sheet
           * don't dismiss it. activityKey-only Pressable means the inner Pressable
           * still works for content; outer triggers onClose on backdrop tap.
           */}
          <Pressable
            style={[
              styles.sheet,
              {
                backgroundColor: colors.card,
                paddingBottom: bottomPadding,
              },
              style,
            ]}
            onPress={() => {
              /* no-op — prevents dismiss */
            }}
          >
            {showHandle && <View style={[styles.handle, { backgroundColor: menu.outline }]} />}

            {title && (
              <View style={styles.header}>
                <Text
                  style={[styles.title, { color: colors.text }]}
                  numberOfLines={2}
                  accessibilityRole="header"
                >
                  {title}
                </Text>
                {showCloseButton && (
                  <TouchableOpacity
                    onPress={onClose}
                    style={styles.closeButton}
                    accessibilityLabel={closeLabel}
                    accessibilityRole="button"
                  >
                    <Ionicons name="close" size={24} color={colors.textSecondary} />
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* Body slot */}
            {scrollable ? (
              <ScrollView
                style={styles.body}
                contentContainerStyle={styles.bodyContent}
                keyboardShouldPersistTaps="handled"
                persistentScrollbar
              >
                {children}
              </ScrollView>
            ) : (
              <View style={styles.body}>{children}</View>
            )}

            {/* Actions slot — sticky footer */}
            {actions && <View style={styles.actions}>{actions}</View>}
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  // Görsel ikon 24dp; gerçek dokunma kutusu 48dp (negatif kenar boşluğu başlık hizasını korur).
  closeButton: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    margin: -12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    width: '100%',
    maxWidth: layout.readableContentMaxWidth,
    maxHeight: '88%',
    alignSelf: 'center',
    borderTopLeftRadius: MENU.radius.sheet,
    borderTopRightRadius: MENU.radius.sheet,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    flex: 1,
  },
  body: {
    flexShrink: 1,
  },
  bodyContent: {
    flexGrow: 1,
  },
  actions: {
    marginTop: 16,
    gap: 8,
  },
});
