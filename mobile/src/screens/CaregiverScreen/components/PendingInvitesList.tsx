/**
 * PendingInvitesList — Bekleyen bakıcı davetleri listesi
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { HeaderIconButton } from '../../../components/common/HeaderIconButton';
import type { CaregiverInvite } from '../../../types';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';

interface PendingInvitesListProps {
  pendingInvites: CaregiverInvite[];
  onOpenQR: (inviteCode: string) => void;
  onCancelInvite: (inviteCode: string) => void;
  onShareInvite?: (inviteCode: string) => void;
  colors: ThemeColors;
  language: string;
  title: string;
  expiresText: (date: string) => string;
}

export function PendingInvitesList({
  pendingInvites,
  onOpenQR,
  onCancelInvite,
  onShareInvite,
  colors,
  language,
  title,
  expiresText,
}: PendingInvitesListProps) {
  const menu = getMenuColors(colors);

  if (pendingInvites.length === 0) return null;

  const isTr = language === 'tr';

  return (
    <View style={styles.section}>
      <View style={styles.titleRow}>
        <Text style={[styles.sectionTitle, { color: colors.text }]} accessibilityRole="header">
          {title}
        </Text>
        <View style={[styles.badge, { backgroundColor: menu.tray }]}>
          <Text style={[styles.badgeText, { color: menu.label }]}>
            {pendingInvites.length} {isTr ? 'bekliyor' : 'pending'}
          </Text>
        </View>
      </View>

      {pendingInvites.map(invite => {
        const isExpired = new Date(invite.expiresAt) < new Date();

        return (
          <View
            key={invite.id}
            style={[
              styles.card,
              {
                backgroundColor: menu.groupSurface,
                borderColor: menu.hairline,
              },
            ]}
          >
            <View style={styles.inviteItem}>
              {/* Durum yalnız ikon biçimi ve metinle söylenir: bekliyor saat, süresi dolmuş uyarı */}
              <View style={styles.statusIcon}>
                <Ionicons
                  name={isExpired ? 'alert-circle-outline' : 'time-outline'}
                  size={MENU.icon.row}
                  color={isExpired ? colors.error : colors.warningText}
                />
              </View>

              <View style={styles.inviteInfo}>
                <Text style={[styles.inviteEmail, { color: colors.text }]} numberOfLines={1}>
                  {invite.caregiverEmail || (isTr ? 'Açık davet kodu' : 'Open invite code')}
                </Text>
                <View style={styles.codeRow}>
                  <View style={[styles.codePill, { backgroundColor: menu.tray }]}>
                    <Text
                      style={[
                        styles.codeText,
                        { color: isExpired ? colors.error : colors.primaryText },
                      ]}
                    >
                      {invite.id}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.expiresText,
                      { color: isExpired ? colors.error : colors.textSecondary },
                    ]}
                  >
                    {isExpired
                      ? isTr
                        ? 'Süresi doldu'
                        : 'Expired'
                      : expiresText(invite.expiresAt)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Eylemler: paylaş ve QR yalnız süresi dolmamış davette; iptal her zaman (onayı üstte) */}
            <View style={styles.inviteActions}>
              {!isExpired && onShareInvite && (
                <HeaderIconButton
                  icon="share-social-outline"
                  onPress={() => onShareInvite(invite.id)}
                  accessibilityLabel="Daveti paylaş"
                />
              )}

              {!isExpired && (
                <HeaderIconButton
                  icon="qr-code-outline"
                  onPress={() => onOpenQR(invite.id)}
                  accessibilityLabel="QR kodu göster"
                />
              )}

              <HeaderIconButton
                icon="close"
                tone="danger"
                onPress={() => onCancelInvite(invite.id)}
                accessibilityLabel="Daveti iptal et"
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: MENU.radius.round,
  },
  badgeText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
  },
  card: {
    borderRadius: MENU.radius.group,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
  },
  inviteItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIcon: {
    marginRight: 12,
  },
  inviteInfo: {
    flex: 1,
  },
  inviteEmail: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  codePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: MENU.radius.round,
  },
  codeText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  expiresText: {
    flexShrink: 1,
    fontSize: MIN_FONT_SIZE,
  },
  inviteActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 4,
  },
});
