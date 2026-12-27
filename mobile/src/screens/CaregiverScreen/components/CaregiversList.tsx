/**
 * CaregiversList — Mevcut bakıcılar listesi, izinler, yetki düzenleme ve silme aksiyonu
 */

import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { AvatarGroup } from '../../../components/common/AvatarGroup';
import { HeaderIconButton } from '../../../components/common/HeaderIconButton';
import type { CaregiverRelationship } from '../../../types';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { primaryTintInk } from '../../../theme/primaryTint';
import { getMenuColors, MENU } from '../../../theme/menu';
import { useLargeFontScale } from '../../../hooks/useLargeFontScale';

interface CaregiversListProps {
  caregivers: CaregiverRelationship[];
  isLoading: boolean;
  onRemoveCaregiver: (relationshipId: string, name: string) => void;
  onEditPermissions?: (caregiver: CaregiverRelationship) => void;
  colors: ThemeColors;
  t: {
    caregiversTitle: string;
    unnamedCaregiver: string;
    noCaregivers: string;
    noCaregiversSubtitle: string;
    viewSchedule: string;
    viewHistory: string;
    receiveAlerts: string;
  };
}

export function CaregiversList({
  caregivers,
  isLoading,
  onRemoveCaregiver,
  onEditPermissions,
  colors,
  t,
}: CaregiversListProps) {
  const menu = getMenuColors(colors);
  const largeFont = useLargeFontScale();

  // İzin etiketleri salt bilgidir: tek ton, yalnız ikon ve ad (renk kodlaması yok).
  const renderPermissions = (relationship: CaregiverRelationship) => {
    const perms = [];
    if (relationship.canReceiveAlerts) {
      perms.push({ label: t.receiveAlerts, icon: 'notifications-outline' });
    }
    if (relationship.canViewSchedule) {
      perms.push({ label: t.viewSchedule, icon: 'calendar-outline' });
    }
    if (relationship.canViewHistory) {
      perms.push({ label: t.viewHistory, icon: 'analytics-outline' });
    }

    return (
      <View style={styles.permissionBadge}>
        {perms.map(p => (
          <View key={p.label} style={[styles.permissionTag, { backgroundColor: menu.tray }]}>
            <Ionicons name={p.icon as never} size={14} color={menu.icon} />
            <Text style={[styles.permissionText, { color: menu.label }]}>{p.label}</Text>
          </View>
        ))}
      </View>
    );
  };

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.titleWithBadge}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>{t.caregiversTitle}</Text>
          {caregivers.length > 0 && (
            <View style={[styles.countBadge, { backgroundColor: colors.primary + '20' }]}>
              <Text style={[styles.countBadgeText, { color: primaryTintInk(colors) }]}>
                {caregivers.length}
              </Text>
            </View>
          )}
        </View>

        {caregivers.length > 0 && (
          <AvatarGroup
            items={caregivers.slice(0, 4).map(c => ({
              id: c.id,
              name: c.caregiverName || c.caregiverEmail || t.unnamedCaregiver,
            }))}
            maxVisible={4}
            size="sm"
            style={styles.caregiverAvatarGroup}
          />
        )}
      </View>

      {isLoading ? (
        <View style={styles.emptyState}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : caregivers.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              shadowColor: colors.shadow,
            },
          ]}
        >
          <View style={[styles.emptyIconWrapper, { backgroundColor: colors.primary + '15' }]}>
            <Ionicons name="people-outline" size={36} color={colors.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>{t.noCaregivers}</Text>
          <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
            {t.noCaregiversSubtitle}
          </Text>
        </View>
      ) : (
        caregivers.map(caregiver => {
          const displayName =
            caregiver.caregiverName || caregiver.caregiverEmail || t.unnamedCaregiver;

          return (
            <View
              key={caregiver.id}
              style={[
                styles.card,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  shadowColor: colors.shadow,
                },
              ]}
            >
              <View style={styles.caregiverItem}>
                <View style={[styles.avatarContainer, { backgroundColor: colors.primary + '20' }]}>
                  <Ionicons name="person" size={22} color={primaryTintInk(colors)} />
                  <View
                    style={[
                      styles.onlineDot,
                      { backgroundColor: colors.success, borderColor: colors.card },
                    ]}
                  />
                </View>

                <View style={styles.caregiverInfo}>
                  <View style={styles.nameRow}>
                    <Text style={[styles.caregiverName, { color: colors.text }]} numberOfLines={1}>
                      {displayName}
                    </Text>
                  </View>
                  {caregiver.caregiverEmail && caregiver.caregiverName && (
                    <Text
                      style={[styles.caregiverEmail, { color: colors.textSecondary }]}
                      numberOfLines={1}
                    >
                      {caregiver.caregiverEmail}
                    </Text>
                  )}
                  {renderPermissions(caregiver)}
                </View>

                <View style={[styles.actionsColumn, largeFont && styles.actionsColumnLarge]}>
                  {onEditPermissions && (
                    <HeaderIconButton
                      icon="settings-outline"
                      onPress={() => onEditPermissions(caregiver)}
                      accessibilityLabel="İzinleri düzenle"
                    />
                  )}
                  <HeaderIconButton
                    icon="trash-outline"
                    tone="danger"
                    onPress={() => onRemoveCaregiver(caregiver.id, displayName)}
                    accessibilityLabel="Bakıcıyı kaldır"
                  />
                </View>
              </View>
            </View>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  titleWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  caregiverAvatarGroup: {
    marginBottom: 0,
  },
  card: {
    borderRadius: MENU.radius.group,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  caregiverItem: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  avatarContainer: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  onlineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    position: 'absolute',
    bottom: -1,
    right: -1,
  },
  caregiverInfo: {
    flex: 1,
    marginLeft: 12,
    minWidth: 120,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  caregiverName: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  caregiverEmail: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 2,
  },
  actionsColumn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 4,
  },
  // Büyük yazıda bilgi sütunu daralmasın: eylemler kartın alt satırında sağa dayanır.
  actionsColumnLarge: {
    width: '100%',
    justifyContent: 'flex-end',
    marginLeft: 0,
    marginTop: 4,
  },
  permissionBadge: {
    flexDirection: 'row',
    gap: 5,
    marginTop: 6,
    flexWrap: 'wrap',
  },
  permissionTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: MENU.radius.round,
  },
  permissionText: {
    flexShrink: 1,
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
  },
  emptyCard: {
    borderRadius: MENU.radius.group,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  emptyIconWrapper: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  emptySub: {
    fontSize: MIN_FONT_SIZE,
    textAlign: 'center',
    lineHeight: 20,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 30,
  },
});
