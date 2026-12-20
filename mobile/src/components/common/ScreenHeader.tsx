import React from 'react';
import { View, TouchableOpacity, StyleSheet, type ViewStyle, type StyleProp } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme, lightColors } from '../../contexts/ThemeContext';
import { ThemedText } from './ThemedText';
import { spacing, radius } from '../../theme/tokens';

/** Alt başlık ikincil metindir: %200 yazıda başlığı 3. satıra itmesin diye 1.3x ile sınırlı. */
const SUBTITLE_MAX_FONT_SIZE_MULTIPLIER = 1.3;

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightAction?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function ScreenHeader({
  title,
  subtitle,
  showBack = false,
  onBack,
  rightAction,
  style,
}: ScreenHeaderProps) {
  let colors = lightColors;
  let isDark = false;
  try {
    const theme = useTheme();
    colors = theme.colors;
    isDark = theme.isDark;
  } catch {
    // fallback for isolated unit tests without ThemeProvider
  }

  return (
    <View style={[styles.container, style]}>
      <View style={styles.leftRow}>
        {showBack && onBack && (
          // 48x48 seffaf dokunma kabi; gorsel 38x38 kare ic View'de (hitSlop olculmuyor)
          <TouchableOpacity
            onPress={onBack}
            style={styles.backTouch}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Geri"
          >
            <View
              style={[
                styles.backButton,
                {
                  backgroundColor: isDark ? colors.surfaceContainer : '#F1F5F9',
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons name="chevron-back" size={20} color={colors.text} />
            </View>
          </TouchableOpacity>
        )}
        <View style={[styles.titleContainer, showBack && onBack && styles.titleContainerWithBack]}>
          <ThemedText variant="headlineLg" numberOfLines={2}>
            {title}
          </ThemedText>
          {subtitle ? (
            <ThemedText
              variant="bodyMd"
              color={colors.textSecondary}
              style={styles.subtitle}
              numberOfLines={2}
              maxFontSizeMultiplier={SUBTITLE_MAX_FONT_SIZE_MULTIPLIER}
            >
              {subtitle}
            </ThemedText>
          ) : null}
        </View>
      </View>

      {rightAction && <View style={styles.rightActionContainer}>{rightAction}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    minHeight: 56,
  },
  // Üste hizalı: büyük yazıda başlık 3 satıra uzayınca geri düğmesi alta kaymaz, ilk satırla kalır.
  leftRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  // Gorsel konum eskisiyle ayni kalsin diye negatif margin: (48 - 38) / 2 = 5dp
  backTouch: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -5,
    marginRight: spacing.md - 5,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  // Geri düğmesi varken tek satırlık başlık düğmenin (48dp) hizasında ortalı kalır;
  // çok satırlıda kutu büyür ve metin üstten akar.
  titleContainerWithBack: {
    minHeight: 48,
  },
  subtitle: {
    marginTop: 2,
  },
  rightActionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: spacing.md,
  },
});
