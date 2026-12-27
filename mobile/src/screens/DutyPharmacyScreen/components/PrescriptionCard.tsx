/**
 * PrescriptionCard — Reçete Kartı Bileşeni
 *
 * E-Reçete kodu, doktor & hastane bilgisi, kalan gün rozeti,
 * bağlı ilaçlar ve en yakın nöbetçi eczaneye hızlı erişim sağlar.
 */

import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { HeaderIconButton } from '../../../components/common/HeaderIconButton';
import { getPrescriptionStatus } from '../../../services/prescriptionService';
import type { Prescription } from '../../../types/prescription';
import type { Medicine } from '../../../types';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';

interface PrescriptionCardProps {
  item: Prescription;
  allMedicines: Medicine[];
  onFindPharmacy: () => void;
  onEdit: (item: Prescription) => void;
  onDelete: (id: string) => void;
  colors: ThemeColors;
  isTr: boolean;
}

export function PrescriptionCard({
  item,
  allMedicines,
  onFindPharmacy,
  onEdit,
  onDelete,
  colors,
  isTr,
}: PrescriptionCardProps) {
  const menu = getMenuColors(colors);
  const [deleteVisible, setDeleteVisible] = useState(false);
  const statusInfo = getPrescriptionStatus(item.expiryDate);

  const linkedMedicines = (item.medicineIds || [])
    .map(id => allMedicines.find(m => m.id === id))
    .filter((m): m is Medicine => !!m);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: menu.groupSurface,
          borderColor: menu.hairline,
        },
      ]}
    >
      {/* Header: Title & Expiry Badge */}
      <View style={styles.cardHeader}>
        <View style={styles.titleContainer}>
          <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
          {item.prescriptionCode ? (
            <View style={styles.codeRow}>
              <Ionicons name="barcode-outline" size={14} color={menu.icon} />
              <Text style={[styles.codeText, { color: menu.secondaryText }]}>
                {item.prescriptionCode}
              </Text>
            </View>
          ) : null}
        </View>

        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: `${statusInfo.color}20`,
              borderColor: `${statusInfo.color}40`,
            },
          ]}
        >
          <Text style={[styles.statusText, { color: statusInfo.color }]}>
            {isTr ? statusInfo.labelTr : statusInfo.labelEn}
          </Text>
        </View>
      </View>

      {/* Doctor & Hospital Details */}
      {(item.doctorName || item.hospitalName) && (
        <View style={styles.metaRow}>
          {item.doctorName ? (
            <View style={styles.metaItem}>
              <Ionicons name="person-outline" size={13} color={colors.textMuted} />
              <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                {item.doctorName}
              </Text>
            </View>
          ) : null}
          {item.hospitalName ? (
            <View style={styles.metaItem}>
              <Ionicons name="business-outline" size={13} color={colors.textMuted} />
              <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                {item.hospitalName}
              </Text>
            </View>
          ) : null}
        </View>
      )}

      {/* Dates Row */}
      <View style={[styles.datesContainer, { backgroundColor: menu.tray }]}>
        <View style={styles.dateBlock}>
          <Text style={[styles.dateLabel, { color: colors.textMuted }]}>
            {isTr ? 'Veriliş tarihi' : 'Prescribed'}
          </Text>
          <Text style={[styles.dateValue, { color: colors.text }]}>{item.prescribedDate}</Text>
        </View>
        <View style={styles.dateBlock}>
          <Text style={[styles.dateLabel, { color: colors.textMuted }]}>
            {isTr ? 'Bitiş tarihi' : 'Expires'}
          </Text>
          <Text style={[styles.dateValue, { color: colors.text }]}>{item.expiryDate}</Text>
        </View>
      </View>

      {/* Linked Medicines */}
      {linkedMedicines.length > 0 && (
        <View style={styles.medicinesSection}>
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
            {isTr ? 'Reçetedeki ilaçlar' : 'Prescribed medicines'}
          </Text>
          <View style={styles.medicinesWrap}>
            {linkedMedicines.map(med => (
              <View key={med.id} style={[styles.medicineChip, { backgroundColor: menu.tray }]}>
                <Text style={[styles.medicineChipText, { color: menu.label }]}>
                  {med.name} {med.dosage ? `(${med.dosage})` : ''}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Eylemler: birincil köşeli düğme + ikon eylemleri */}
      <View style={styles.actionsRow}>
        <ClinicalButton
          title={isTr ? 'Nöbetçi eczaneden al' : 'Find at pharmacy'}
          onPress={onFindPharmacy}
          icon="location"
          style={styles.findPharmacyBtn}
        />

        <View style={styles.secondaryActions}>
          <HeaderIconButton
            icon="create-outline"
            onPress={() => onEdit(item)}
            accessibilityLabel="Reçeteyi düzenle"
          />
          <HeaderIconButton
            icon="trash-outline"
            tone="danger"
            onPress={() => setDeleteVisible(true)}
            accessibilityLabel="Reçeteyi sil"
          />
        </View>
      </View>

      <ConfirmDialog
        visible={deleteVisible}
        title={isTr ? 'Reçeteyi sil' : 'Delete prescription'}
        message={
          isTr
            ? 'Bu reçeteyi ve hatırlatmalarını silmek istediğinize emin misiniz?'
            : 'Are you sure you want to delete this prescription?'
        }
        confirmLabel={isTr ? 'Sil' : 'Delete'}
        cancelLabel={isTr ? 'Vazgeç' : 'Cancel'}
        destructive
        onConfirm={() => onDelete(item.id)}
        onClose={() => setDeleteVisible(false)}
      />
    </View>
  );
}

/** Rozet/çip/overline metinleri için taban: 12sp (gövde metni MIN_FONT_SIZE = 14). */
const BADGE_FONT_SIZE = 12;

const styles = StyleSheet.create({
  card: {
    borderRadius: MENU.radius.group,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  titleContainer: {
    flex: 1,
    marginRight: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  codeText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
  },
  statusBadge: {
    flexShrink: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusText: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 10,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: MIN_FONT_SIZE,
  },
  datesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderRadius: MENU.radius.action,
    padding: 10,
    marginBottom: 10,
  },
  dateBlock: {
    flex: 1,
  },
  dateLabel: {
    fontSize: MIN_FONT_SIZE,
    marginBottom: 2,
  },
  dateValue: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
  },
  medicinesSection: {
    marginBottom: 12,
  },
  sectionLabel: {
    fontSize: MIN_FONT_SIZE,
    marginBottom: 6,
  },
  medicinesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  medicineChip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  medicineChipText: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
  },
  findPharmacyBtn: {
    flex: 1,
  },
  secondaryActions: {
    flexDirection: 'row',
    gap: 6,
  },
});
