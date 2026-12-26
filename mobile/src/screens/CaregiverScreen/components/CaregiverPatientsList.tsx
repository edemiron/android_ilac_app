/**
 * CaregiverPatientsList — Takip Edilen Hastalar ve Yakınlar Listesi
 *
 * 2026 Modern Bakıcı Sağlık Takip Paneli:
 * - Bağlı hasta kartları, izin rozetleri ve canlı durum
 * - Takipten ayrılma / kaldırma aksiyonları
 * - Zengin boş durum (Empty State) tasarımı
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type { PatientInfo } from '../../../types';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { AVATAR_INITIALS_TEXT_PROPS, MIN_FONT_SIZE } from '../../../theme/a11y';
import { CaregiverPatientDetailModal } from './CaregiverPatientDetailModal';
import { primaryTintInk } from '../../../theme/primaryTint';
import { getMenuColors, MENU } from '../../../theme/menu';
import { HeaderIconButton } from '../../../components/common/HeaderIconButton';

// Sayaç rozeti (kısa sayı) için en küçük yazı boyutu.
const BADGE_FONT_SIZE = 12;

interface CaregiverPatientsListProps {
  patients: PatientInfo[];
  isLoading: boolean;
  onRemovePatient: (relationshipId: string, name: string) => void;
  colors: ThemeColors;
  language: string;
}

export function CaregiverPatientsList({
  patients,
  isLoading,
  onRemovePatient,
  colors,
  language,
}: CaregiverPatientsListProps) {
  const menu = getMenuColors(colors);
  const isTr = language === 'tr';
  const [selectedPatient, setSelectedPatient] = useState<PatientInfo | null>(null);

  // İzin etiketleri salt bilgidir: tek ton, yalnız ikon ve ad (renk kodlaması yok).
  const renderPermissions = (patient: PatientInfo) => {
    const perms = [];
    if (patient.canReceiveAlerts) {
      perms.push({
        label: isTr ? 'Doz uyarıları' : 'Dose alerts',
        icon: 'notifications-outline',
      });
    }
    if (patient.canViewSchedule) {
      perms.push({ label: isTr ? 'Takvim' : 'Schedule', icon: 'calendar-outline' });
    }
    if (patient.canViewHistory) {
      perms.push({ label: isTr ? 'Geçmiş' : 'History', icon: 'analytics-outline' });
    }

    if (perms.length === 0) {
      perms.push({
        label: isTr ? 'Tam yetki' : 'Full access',
        icon: 'checkmark-circle-outline',
      });
    }

    return (
      <View style={styles.permissionBadgeContainer}>
        {perms.map(p => (
          <View key={p.label} style={[styles.permissionTag, { backgroundColor: menu.tray }]}>
            <Ionicons name={p.icon as never} size={14} color={menu.icon} />
            <Text style={[styles.permissionText, { color: menu.label }]}>{p.label}</Text>
          </View>
        ))}
      </View>
    );
  };

  const getInitials = (name: string) => {
    if (!name) return 'H';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeaderRow}>
        <View style={styles.titleWithBadge}>
          <Text style={[styles.sectionTitle, { color: colors.text }]} accessibilityRole="header">
            {isTr ? 'Takip ettiğim kişiler' : 'People I care for'}
          </Text>
          {patients.length > 0 && (
            <View style={[styles.countBadge, { backgroundColor: colors.primary }]}>
              <Text style={[styles.countBadgeText, { color: colors.textOnPrimary }]}>
                {patients.length}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Yükleniyor Durumu */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            {isTr ? 'Hasta kayıtları getiriliyor...' : 'Loading patient records...'}
          </Text>
        </View>
      ) : patients.length === 0 ? (
        /* Boş Durum */
        <View
          style={[
            styles.emptyCard,
            {
              backgroundColor: menu.groupSurface,
              borderColor: menu.hairline,
            },
          ]}
        >
          <View style={[styles.emptyIconCircle, { backgroundColor: `${colors.primary}18` }]}>
            <Ionicons name="people-outline" size={32} color={colors.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            {isTr ? 'Henüz takip ettiğiniz bir yakınınız yok' : 'No people connected yet'}
          </Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            {isTr
              ? 'Yukarıdaki alana yakınınızın verdiği 6 haneli davet kodunu girerek veya QR kodunu okutarak hastanızı anında koruma çemberinize ekleyebilirsiniz.'
              : 'Enter the 6-character code or scan QR above to start monitoring your loved one.'}
          </Text>
        </View>
      ) : (
        /* Hasta Listesi */
        <View style={styles.list}>
          {patients.map(patient => {
            const patientName = patient.name || (isTr ? 'Kayıtlı hasta' : 'Patient');
            const initials = getInitials(patientName);

            return (
              <TouchableOpacity
                key={patient.relationshipId}
                style={[
                  styles.patientCard,
                  {
                    backgroundColor: menu.groupSurface,
                    borderColor: menu.hairline,
                  },
                ]}
                onPress={() => setSelectedPatient(patient)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={`${patientName} ilaç takibi detayları`}
              >
                {/* Sol Yeşil Sağlık Çubuğu */}
                <View style={[styles.statusAccentBar, { backgroundColor: colors.success }]} />

                <View style={styles.cardContent}>
                  {/* Üst Kısım: Avatar + İsim + Ayrıl Butonu */}
                  <View style={styles.cardHeader}>
                    <View style={[styles.avatar, { backgroundColor: `${colors.primary}20` }]}>
                      <Text
                        {...AVATAR_INITIALS_TEXT_PROPS}
                        style={[styles.avatarText, { color: primaryTintInk(colors) }]}
                      >
                        {initials}
                      </Text>
                    </View>

                    <View style={styles.patientInfo}>
                      <View style={styles.nameRow}>
                        <Text
                          style={[styles.patientName, { color: colors.text }]}
                          numberOfLines={1}
                        >
                          {patientName}
                        </Text>
                        <View style={[styles.liveBadge, { backgroundColor: menu.tray }]}>
                          <View style={[styles.liveDot, { backgroundColor: colors.success }]} />
                          <Text style={[styles.liveBadgeText, { color: menu.label }]}>
                            {isTr ? 'Canlı takip' : 'Live'}
                          </Text>
                        </View>
                      </View>
                      {patient.email && (
                        <Text
                          style={[styles.patientEmail, { color: colors.textSecondary }]}
                          numberOfLines={1}
                        >
                          {patient.email}
                        </Text>
                      )}
                    </View>

                    {/* Takipten ayrıl: onay iletişimi controller'daki showAlert'te */}
                    <HeaderIconButton
                      icon="log-out-outline"
                      tone="danger"
                      onPress={() => onRemovePatient(patient.relationshipId, patientName)}
                      accessibilityLabel={isTr ? 'Takipten ayrıl' : 'Stop tracking'}
                    />
                  </View>

                  {/* İzinler Satırı */}
                  {renderPermissions(patient)}

                  {/* Güvence Açıklaması & İlaç Programı Köprüsü */}
                  <View style={[styles.patientFooter, { borderTopColor: menu.hairline }]}>
                    <View style={styles.footerLeft}>
                      <Ionicons name="notifications-outline" size={16} color={menu.icon} />
                      <Text style={[styles.footerText, { color: colors.textSecondary }]}>
                        {isTr
                          ? 'Kritik saatler ve canlı uyarılar bu cihaza iletilir.'
                          : 'Live updates delivered to this device.'}
                      </Text>
                    </View>
                    <View style={styles.viewDetailBadge}>
                      <Text style={[styles.viewDetailText, { color: colors.primaryText }]}>
                        {isTr ? 'İlaçları gör' : 'View medicines'}
                      </Text>
                      <Ionicons name="chevron-forward" size={16} color={colors.primaryText} />
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Hasta Detay & Canlı İlaç Takip Modalı */}
      <CaregiverPatientDetailModal
        visible={!!selectedPatient}
        patient={selectedPatient}
        onClose={() => setSelectedPatient(null)}
        colors={colors}
        language={language}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  titleWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  countBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeText: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '700',
  },
  loadingContainer: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: MIN_FONT_SIZE,
  },
  emptyCard: {
    borderRadius: MENU.radius.group,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    textAlign: 'center',
  },
  list: {
    gap: 12,
  },
  patientCard: {
    borderRadius: MENU.radius.group,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  statusAccentBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4.5,
  },
  cardContent: {
    padding: 14,
    paddingLeft: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '700',
  },
  patientInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  patientName: {
    fontSize: 15,
    fontWeight: '700',
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: MENU.radius.round,
    gap: 4,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  liveBadgeText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
  },
  patientEmail: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 2,
  },
  permissionBadgeContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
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
  patientFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    paddingTop: 8,
    borderTopWidth: 1,
    gap: 8,
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 160,
  },
  footerText: {
    flex: 1,
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  viewDetailBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewDetailText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
  },
});
