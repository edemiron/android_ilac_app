import React, { useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { MotiView } from 'moti';
import { useTheme, type ThemeColors } from '../../../contexts/ThemeContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { motiTransitions } from '../../../theme/moti-config';
import { MIN_TOUCH_TARGET } from '../../../theme/a11y';
import { CircularProgress } from '../../../components/common/CircularProgress';
import { UserAvatar } from './UserAvatar';

export interface HeaderProps {
  /** Selamlama metni ("Merhaba, Ahmet" veya sadece "Günaydın"). */
  greeting: string;
  /** Tarih metni ("Bugün", "12 Ağustos Pazartesi"). */
  dynamicDate?: string;
  /** Bugünkü toplam doz sayısı. */
  totalDoses: number;
  /** Alınan doz sayısı (progress hesabı için). */
  completedCount: number;
  /** Üst üste tamamlanan gün sayısı. 0 ise streak chip gösterilmez. */
  currentStreak?: number;
  /** Kullanıcı adı (Sarah, Ahmet vs.). */
  displayName?: string;
  /** Avatar / Profil tıklandığında çalışacak callback (Ayarlar). */
  onAvatarPress?: () => void;
  /** Bildirim ikonuna tıklandığında çalışacak callback. */
  onNotificationPress?: () => void;
  /** Ayarlar ikonuna tıklandığında çalışacak callback. */
  onSettingsPress?: () => void;
  /** Bakıcı / Caregiver ikonuna tıklandığında çalışacak callback. */
  onCaregiverPress?: () => void;
  /** Acil Durum / SOS butonuna tıklandığında çalışacak callback. */
  onSosPress?: () => void;
  /** Dış container stili (margin vb.). */
  style?: StyleProp<ViewStyle>;
}

/** Selamlamanın (ör. "İyi akşamlar,") 1.0 ölçekte en az gereken genişliği (dp). */
const GREETING_MIN_TEXT_WIDTH = 105;
/** Yan dolgu (2 x 16) + aralık (8) + avatar (42) + avatar boşluğu (10). */
const HEADER_FIXED_WIDTH = 16 * 2 + 8 + 42 + 10;

/**
 * Üst bardaki eylem düğmeleri (her biri 48dp) selamlamayla aynı satırda yeterli
 * metin alanı bırakmazsa (büyük yazı ya da dar pencere) alt satıra inmeli; yoksa
 * kullanıcı adı kesilir ve avatar düğmelerin üstüne biner. Eşik, gerçekten kalan
 * metin alanına bağlıdır (360dp telefonda 1.0 ölçekte bile 76dp kalır).
 */
export function shouldStackHeaderActions(
  fontScale: number,
  windowWidth: number,
  actionCount = 4
): boolean {
  const textSpace = windowWidth - HEADER_FIXED_WIDTH - actionCount * MIN_TOUCH_TARGET;
  return textSpace < GREETING_MIN_TEXT_WIDTH * fontScale;
}

export function Header({
  greeting,
  dynamicDate,
  totalDoses,
  completedCount,
  currentStreak = 0,
  displayName,
  onAvatarPress,
  onNotificationPress,
  onSettingsPress,
  onCaregiverPress,
  onSosPress,
  style,
}: HeaderProps) {
  const { colors, isDark } = useTheme();
  const { language } = useLanguage();
  const { fontScale, width } = useWindowDimensions();
  const stackActions = shouldStackHeaderActions(fontScale, width, onSosPress ? 4 : 3);

  const progressPercent =
    totalDoses > 0 ? Math.min(100, Math.round((completedCount / totalDoses) * 100)) : 0;

  const styles = useMemo(() => makeStyles(colors, isDark), [colors, isDark]);

  // Clean greeting line: e.g. "Günaydın, Sarah 👋" or "İyi akşamlar, Misafir 👋"
  const greetingText = useMemo(() => {
    const rawGreeting = greeting.trim();
    if (rawGreeting.endsWith('👋')) {
      return rawGreeting;
    }
    if (rawGreeting.includes(',')) {
      return `${rawGreeting} 👋`;
    }
    const name = displayName?.trim();
    if (!name || name.toLowerCase().includes('guest') || name.toLowerCase().includes('misafir')) {
      return `${rawGreeting} 👋`;
    }
    return `${rawGreeting}, ${name.split(' ')[0]} 👋`;
  }, [greeting, displayName]);

  return (
    <MotiView
      from={{ opacity: 0, translateY: -8 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={motiTransitions.standard}
      style={[styles.container, style]}
    >
      {/* 1. Top Bar: Avatar + Greeting + Action Buttons (SOS + Caregiver + Bell + Settings) */}
      <View style={[styles.topBar, stackActions && styles.topBarStacked]}>
        <TouchableOpacity
          style={[styles.topLeft, stackActions && styles.topLeftStacked]}
          onPress={onAvatarPress || onSettingsPress}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel={language === 'tr' ? 'Profil' : 'Profile'}
        >
          <UserAvatar displayName={displayName || 'Sarah'} size={42} />
          <Text style={styles.greetingTitle} numberOfLines={2}>
            {greetingText}
          </Text>
        </TouchableOpacity>

        <View style={[styles.topRightActions, stackActions && styles.topRightActionsStacked]}>
          {onSosPress && (
            <TouchableOpacity
              style={styles.actionTouch}
              onPress={onSosPress}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={language === 'tr' ? 'Acil Durum SOS' : 'Emergency SOS'}
            >
              <View
                style={[
                  styles.actionButton,
                  { backgroundColor: isDark ? 'rgba(239, 68, 68, 0.2)' : '#FEE2E2' },
                ]}
              >
                <Ionicons name="alert-circle" size={21} color={colors.error} />
              </View>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.actionTouch}
            onPress={onCaregiverPress}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={language === 'tr' ? 'Bakıcı Takibi' : 'Caregiver'}
          >
            <View style={styles.actionButton}>
              <Ionicons name="people-outline" size={21} color={colors.primary} />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionTouch}
            onPress={onNotificationPress}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={language === 'tr' ? 'Bildirimler' : 'Notifications'}
          >
            <View style={styles.actionButton}>
              <Ionicons
                name="notifications-outline"
                size={22}
                color={isDark ? '#F8FAFC' : '#1E293B'}
              />
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionTouch}
            onPress={onSettingsPress || onAvatarPress}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={language === 'tr' ? 'Ayarlar' : 'Settings'}
          >
            <View style={styles.actionButton}>
              <Ionicons name="settings-outline" size={22} color={isDark ? '#F8FAFC' : '#1E293B'} />
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. Compact Daily Progress Bar / Card */}
      <View style={styles.progressCard}>
        <View style={styles.progressCardLeft}>
          <View style={styles.progressTitleRow}>
            <Text style={styles.progressTitle}>
              {language === 'tr' ? 'Günlük İlerleme' : 'Daily Progress'}
            </Text>
            {currentStreak > 0 && (
              <View style={styles.streakBadge}>
                <Ionicons name="flame" size={12} color="#F59E0B" />
                <Text style={styles.streakText}>
                  {currentStreak} {language === 'tr' ? 'gün seri' : 'streak'}
                </Text>
              </View>
            )}
          </View>
          <Text style={styles.progressSubtitle}>
            {completedCount} / {totalDoses} {language === 'tr' ? 'Doz Alındı' : 'Doses Taken'}
          </Text>
        </View>

        <View style={styles.progressCardRight}>
          <CircularProgress
            size={52}
            strokeWidth={5.5}
            progress={progressPercent}
            color={colors.primary}
            trackColor={isDark ? 'rgba(255, 255, 255, 0.12)' : '#E2E8F0'}
            textColor={colors.primary}
          />
        </View>
      </View>
    </MotiView>
  );
}

const makeStyles = (colors: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    container: {
      paddingHorizontal: 16,
      paddingTop: 6,
      paddingBottom: 2,
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 10,
    },
    // Büyük yazı / dar pencere: eylem düğmeleri ikinci satıra iner.
    topBarStacked: {
      flexWrap: 'wrap',
      rowGap: 4,
    },
    topLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
      marginRight: 8,
      // Avatar (42dp) dokunma hedefini 48dp'ye tamamlar.
      minHeight: MIN_TOUCH_TARGET,
    },
    topLeftStacked: {
      flexGrow: 0,
      flexShrink: 1,
      flexBasis: '100%',
      marginRight: 0,
    },
    greetingTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: colors.primary,
      letterSpacing: -0.3,
      flexShrink: 1,
    },
    topRightActions: {
      flexDirection: 'row',
      alignItems: 'center',
      // Her dugme 48dp dokunma kabi tasir (36dp gorsel + 6dp pay); gorsel aralik 12dp
      gap: 0,
      zIndex: 10,
      elevation: 5,
    },
    topRightActionsStacked: {
      marginLeft: 'auto',
    },
    actionTouch: {
      width: 48,
      height: 48,
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionButton: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
    },
    progressCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
      borderRadius: 16,
      overflow: 'hidden',
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderWidth: 1,
      borderColor: isDark ? '#334155' : '#E2E8F0',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: isDark ? 0.25 : 0.05,
      shadowRadius: 6,
      elevation: 2,
    },
    progressCardLeft: {
      flex: 1,
      justifyContent: 'center',
    },
    progressTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 2,
    },
    progressTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: isDark ? '#F8FAFC' : '#0F172A',
      letterSpacing: -0.2,
    },
    streakBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
      backgroundColor: 'rgba(245, 158, 11, 0.15)',
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 6,
    },
    streakText: {
      fontSize: 14,
      fontWeight: '700',
      color: colors.warningText,
    },
    progressSubtitle: {
      fontSize: 14,
      fontWeight: '500',
      color: isDark ? '#94A3B8' : '#64748B',
    },
    progressCardRight: {
      alignItems: 'center',
      justifyContent: 'center',
      marginLeft: 10,
    },
  });
