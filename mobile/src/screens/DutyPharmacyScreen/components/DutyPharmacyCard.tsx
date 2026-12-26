/**
 * DutyPharmacyCard — Eczane kartı, mesafe rozeti, nöbetçi durumu, ara & yol tarifi
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { formatDistance, type DutyPharmacy } from '../../../services/pharmacyService';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../../theme/a11y';

interface DutyPharmacyCardProps {
  item: DutyPharmacy;
  onCall: (phone: string) => void;
  onOpenMap: (pharmacy: DutyPharmacy) => void;
  colors: ThemeColors;
  isDark: boolean;
  isTr: boolean;
}

export function DutyPharmacyCard({
  item,
  onCall,
  onOpenMap,
  colors,
  isDark,
  isTr,
}: DutyPharmacyCardProps) {
  const formattedDist = formatDistance(item.distanceKm);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
          borderColor: isDark ? '#334155' : '#E2E8F0',
        },
      ]}
    >
      {/* Card Header: Pharmacy Name & Duty Badge */}
      <View style={styles.cardHeader}>
        <View style={styles.nameContainer}>
          <Text style={[styles.pharmacyName, { color: colors.text }]}>{item.name}</Text>
          <View style={styles.districtRow}>
            <Text style={[styles.districtBadge, { color: isDark ? '#38BDF8' : '#0284C7' }]}>
              📍 {item.district}, {item.city}
            </Text>
            {formattedDist ? (
              <View
                style={[
                  styles.distanceBadge,
                  {
                    backgroundColor: isDark ? 'rgba(45, 212, 191, 0.15)' : '#CCFBF1',
                  },
                ]}
              >
                <Ionicons
                  name="navigate"
                  size={11}
                  color={isDark ? '#2DD4BF' : '#0F766E'}
                  style={{ marginRight: 3 }}
                />
                <Text style={[styles.distanceBadgeText, { color: isDark ? '#2DD4BF' : '#0F766E' }]}>
                  {formattedDist} {isTr ? 'uzakta' : 'away'}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <View
          style={[
            styles.dutyBadge,
            {
              backgroundColor: isDark ? '#064E3B' : '#DCFCE7',
            },
          ]}
        >
          <Text style={[styles.dutyBadgeText, { color: isDark ? '#34D399' : '#15803D' }]}>
            {isTr ? '🟢 NÖBETÇİ' : '🟢 ON DUTY'}
          </Text>
        </View>
      </View>

      {/* Address */}
      <Text style={[styles.addressText, { color: colors.textSecondary }]}>{item.address}</Text>

      {/* Working Hours */}
      <View style={styles.hoursRow}>
        <Ionicons name="time-outline" size={14} color={colors.textMuted} />
        <Text style={[styles.hoursText, { color: colors.textMuted }]}>{item.dutyHours}</Text>
      </View>

      {/* Eylemler: Hemen ara (birincil) ve yol tarifi (ikincil) */}
      <View style={styles.actionRow}>
        <ClinicalButton
          title={isTr ? 'Hemen ara' : 'Call'}
          onPress={() => onCall(item.phone)}
          icon="call"
          style={styles.actionBtn}
        />
        <ClinicalButton
          title={isTr ? 'Yol tarifi' : 'Directions'}
          onPress={() => onOpenMap(item)}
          icon="navigate"
          variant="secondary"
          style={styles.actionBtn}
        />
      </View>
    </View>
  );
}

/** Rozet/çip/overline metinleri için taban: 12sp (gövde metni MIN_FONT_SIZE = 14). */
const BADGE_FONT_SIZE = 12;

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  nameContainer: {
    flex: 1,
  },
  pharmacyName: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  districtRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  districtBadge: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '600',
  },
  distanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  distanceBadgeText: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '700',
  },
  dutyBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
    marginLeft: 8,
  },
  dutyBadgeText: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  addressText: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 19,
    marginTop: 4,
    marginBottom: 8,
  },
  hoursRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 14,
  },
  hoursText: {
    flexShrink: 1,
    fontSize: MIN_FONT_SIZE,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
  },
});
