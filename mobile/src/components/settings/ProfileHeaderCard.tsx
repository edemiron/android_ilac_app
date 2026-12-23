import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { compositeOver, pickOnColor } from '../../theme/contrast';
import { getInitials } from './getInitials';
import { AVATAR_INITIALS_TEXT_PROPS, MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../theme/a11y';

/** Premium üyelik rozeti: Teal 700 zemin (beyaz yazıyla 5,47:1); palet/temadan bağımsız. */
const PREMIUM_BADGE_BG = '#0F766E';
const PREMIUM_BADGE_FG = pickOnColor(PREMIUM_BADGE_BG);

/** Plan rozeti (kısa etiket) için en küçük boyut. */
const BADGE_FONT_SIZE = 12;

interface ProfileHeaderCardProps {
  displayName?: string | null;
  email?: string | null;
  photoURL?: string | null;
  isPremium: boolean;
  remainingDays?: number | null;
  onPremiumPress: () => void;
  onEditPress?: () => void;
}

export const ProfileHeaderCard: React.FC<ProfileHeaderCardProps> = ({
  displayName,
  email,
  photoURL,
  isPremium,
  remainingDays: _remainingDays,
  onPremiumPress,
  onEditPress,
}) => {
  const { colors, isDark } = useTheme();
  const { language } = useLanguage();

  const userName =
    displayName || (email ? email.split('@')[0] : language === 'tr' ? 'Kullanıcı' : 'User');

  const initials = getInitials(userName);

  // Rozet dolgusu üstündeki yazı/ikon: koyu temada parlak primary üstünde beyaz AA'yı geçmez.
  const planBadgeBg = isPremium ? PREMIUM_BADGE_BG : colors.primary;
  const planBadgeFg = isPremium ? PREMIUM_BADGE_FG : colors.textOnPrimary;

  // Avatar yer tutucusu %25–50 primary tonlu bir gradyan; baş harfler görünen ortalama tona göre okunur seçilir.
  const avatarFill = compositeOver(colors.primary, 0.4, isDark ? '#1E293B' : '#FFFFFF');
  const avatarInitialsColor = pickOnColor(avatarFill);

  const gradientColors = isDark
    ? ([`${colors.primary}22`, `${colors.surfaceContainerHighest || '#1E293B'}90`] as const)
    : ([`${colors.primary}18`, `${colors.primary}05`] as const);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={gradientColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.card,
          {
            backgroundColor: isDark ? 'rgba(30, 41, 59, 0.7)' : 'rgba(255, 255, 255, 0.95)',
            borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : `${colors.primary}25`,
          },
        ]}
      >
        {/* Avatar Container with Edit Pen Badge */}
        <View style={styles.avatarWrapper}>
          {photoURL ? (
            <Image source={{ uri: photoURL }} style={styles.avatarImage} />
          ) : (
            <LinearGradient
              colors={[`${colors.primary}40`, `${colors.primary}80`]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.avatarPlaceholder}
            >
              <Text
                style={[styles.avatarInitials, { color: avatarInitialsColor }]}
                {...AVATAR_INITIALS_TEXT_PROPS}
              >
                {initials}
              </Text>
            </LinearGradient>
          )}

          {/* Dokunma kutusu 48dp; görünen rozet (editBadgeCircle) 26dp kalır. */}
          <TouchableOpacity
            style={styles.editBadge}
            onPress={onEditPress}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel={language === 'tr' ? 'Profili Düzenle' : 'Edit Profile'}
          >
            <View
              style={[
                styles.editBadgeCircle,
                {
                  backgroundColor: colors.primary,
                  borderColor: isDark ? '#1E293B' : '#FFFFFF',
                },
              ]}
            >
              <Ionicons name="camera-outline" size={13} color={colors.textOnPrimary} />
            </View>
          </TouchableOpacity>
        </View>

        {/* User Name & Email */}
        <Text style={[styles.userName, { color: colors.text }]}>{userName}</Text>
        {email && <Text style={[styles.userEmail, { color: colors.textMuted }]}>{email}</Text>}

        {/* Cloud Sync & Premium Row */}
        <View style={styles.badgeRow}>
          {/* Cloud Sync Status */}
          <View
            style={[
              styles.syncBadge,
              {
                backgroundColor: isDark ? 'rgba(16, 185, 129, 0.15)' : 'rgba(16, 185, 129, 0.10)',
                borderColor: 'rgba(16, 185, 129, 0.25)',
              },
            ]}
          >
            <View style={styles.syncDot} />
            <Text style={[styles.syncText, { color: colors.successText }]}>
              {language === 'tr' ? 'Bulut Eşitlemesi Aktif' : 'Cloud Synced'}
            </Text>
          </View>

          {/* Premium Plan Badge */}
          {/* Dokunma hedefi 48dp şeffaf kap; görsel hap (27dp) içinde küçük kalır. */}
          <TouchableOpacity
            style={styles.planBadgeTarget}
            onPress={onPremiumPress}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            <View style={[styles.planBadge, { backgroundColor: planBadgeBg }]}>
              <Ionicons name={isPremium ? 'star' : 'sparkles'} size={13} color={planBadgeFg} />
              <Text style={[styles.planBadgeText, { color: planBadgeFg }]}>
                {isPremium
                  ? language === 'tr'
                    ? 'Premium Plan'
                    : 'Premium Plan'
                  : language === 'tr'
                    ? 'Premium Plan'
                    : 'Go Premium'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 4,
    marginBottom: 12,
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    paddingVertical: 20,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: 10,
  },
  avatarImage: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  avatarPlaceholder: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  avatarInitials: {
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
  },
  editBadgeCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    elevation: 3,
  },
  userName: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  userEmail: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '500',
    marginBottom: 10,
    textAlign: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  syncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    gap: 5,
  },
  syncDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  syncText: {
    fontSize: MIN_FONT_SIZE,
    flexShrink: 1,
    fontWeight: '700',
  },
  planBadgeTarget: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
  },
  planBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 12,
    elevation: 1,
  },
  planBadgeText: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
});

export default ProfileHeaderCard;
