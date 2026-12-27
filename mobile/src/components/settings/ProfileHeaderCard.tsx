import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { getInitials } from './getInitials';
import { AVATAR_INITIALS_TEXT_PROPS, MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../theme/a11y';
import { getMenuColors, MENU } from '../../theme/menu';
import { spacing } from '../../theme/tokens';

const AVATAR_SIZE = 56;

interface ProfileHeaderCardProps {
  displayName?: string | null;
  email?: string | null;
  photoURL?: string | null;
  isPremium: boolean;
  /** Giriş yapılmış hesap buluta eşitlenir; misafirin verisi yalnız telefondadır. */
  isSynced: boolean;
  onPremiumPress: () => void;
  /** Verilmezse düzenleme rozeti çizilmez (dokununca bir şey yapmayan düğme kalmasın). */
  onEditPress?: () => void;
}

/** Ayarlar'ın üstündeki sakin profil satırı: avatar, ad, plan/durum ve Premium eylemi. */
export const ProfileHeaderCard: React.FC<ProfileHeaderCardProps> = ({
  displayName,
  email,
  photoURL,
  isPremium,
  isSynced,
  onPremiumPress,
  onEditPress,
}) => {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const { language } = useLanguage();
  const isTr = language === 'tr';

  const userName = displayName || (email ? email.split('@')[0] : isTr ? 'Kullanıcı' : 'User');
  const initials = getInitials(userName);

  const planStatus = isPremium ? 'Premium plan' : isTr ? 'Ücretsiz plan' : 'Free plan';
  const syncStatus = isSynced
    ? isTr
      ? 'bulut eşitlemesi açık'
      : 'cloud sync on'
    : isTr
      ? 'veriler yalnız bu telefonda'
      : 'data only on this phone';
  const planAction = isPremium
    ? isTr
      ? 'Planı gör'
      : 'View plan'
    : isTr
      ? "Premium'a geç"
      : 'Go Premium';

  return (
    <View style={[styles.card, { backgroundColor: menu.groupSurface, borderColor: menu.hairline }]}>
      <View style={styles.avatarWrapper}>
        {photoURL ? (
          <Image source={{ uri: photoURL }} style={styles.avatar} />
        ) : (
          <View style={[styles.avatar, styles.avatarPlaceholder, { backgroundColor: menu.tray }]}>
            <Text
              style={[styles.avatarInitials, { color: menu.label }]}
              {...AVATAR_INITIALS_TEXT_PROPS}
            >
              {initials}
            </Text>
          </View>
        )}

        {/* Dokunma kutusu 48dp; görünen rozet (editBadgeCircle) 26dp kalır. */}
        {onEditPress ? (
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
                { backgroundColor: menu.headerAction, borderColor: menu.groupSurface },
              ]}
            >
              <Ionicons name="pencil" size={13} color={menu.label} />
            </View>
          </TouchableOpacity>
        ) : null}
      </View>

      <View style={styles.texts}>
        <Text style={[styles.userName, { color: menu.label }]}>{userName}</Text>
        {email ? (
          <Text style={[styles.secondary, { color: menu.secondaryText }]}>{email}</Text>
        ) : null}
        <Text style={[styles.secondary, { color: menu.secondaryText }]}>
          {`${planStatus}, ${syncStatus}`}
        </Text>
      </View>

      {/* Köşeli = eylem: Premium ekranını açar. */}
      <TouchableOpacity
        style={styles.planBadgeTarget}
        onPress={onPremiumPress}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={planAction}
      >
        <View style={[styles.planBadge, { borderColor: menu.outline }]}>
          <Text style={[styles.planBadgeText, { color: menu.label }]}>{planAction}</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.md,
    marginHorizontal: spacing.lg,
    marginTop: spacing.xs,
    padding: spacing.lg,
    borderRadius: MENU.radius.group,
    borderWidth: 1,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
  },
  avatarPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontSize: 20,
    fontWeight: '700',
  },
  editBadge: {
    position: 'absolute',
    bottom: -6,
    right: -6,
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
  },
  // Büyük yazıda Premium eylemi alt satıra sarar; ad en az bu kadar yer tutar.
  texts: {
    flex: 1,
    minWidth: 140,
  },
  userName: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
  },
  secondary: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  planBadgeTarget: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
  },
  planBadge: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: MENU.radius.action,
    borderWidth: 1,
  },
  planBadgeText: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
  },
});

export default ProfileHeaderCard;
