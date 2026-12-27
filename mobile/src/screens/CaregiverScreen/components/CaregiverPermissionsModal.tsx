/**
 * CaregiverPermissionsModal — Bakıcı İzin ve Yetki Yönetimi Modalı
 *
 * Granüler İzinler:
 * 1. Doz Uyarıları (alındı / atlandı / kaçırıldı bildirimi). Acil durum (SOS)
 *    çağrıları bu izinden BAĞIMSIZ olarak tüm aktif bakıcılara gider
 *    (ürün kararı 2026-12-20); SOS'u kapatmanın yolu ilişkiyi duraklatmak/kaldırmaktır.
 * 2. İlaç Takvimi Görüntüleme
 * 3. Tedavi & Doz Geçmişi İnceleme
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ToggleRow } from '../../../components/common/ToggleRow';
import { ModalSheet } from '../../../components/common/ModalSheet';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import type { CaregiverRelationship } from '../../../types';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';

interface CaregiverPermissionsModalProps {
  visible: boolean;
  caregiver: CaregiverRelationship | null;
  onClose: () => void;
  onSave: (
    relationshipId: string,
    permissions: {
      canViewSchedule: boolean;
      canViewHistory: boolean;
      canReceiveAlerts: boolean;
    }
  ) => Promise<void>;
  colors: ThemeColors;
  language: string;
}

export function CaregiverPermissionsModal({
  visible,
  caregiver,
  onClose,
  onSave,
  colors,
  language,
}: CaregiverPermissionsModalProps) {
  const menu = getMenuColors(colors);
  const isTr = language === 'tr';

  const [canReceiveAlerts, setCanReceiveAlerts] = useState(true);
  const [canViewSchedule, setCanViewSchedule] = useState(true);
  const [canViewHistory, setCanViewHistory] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (caregiver) {
      setCanReceiveAlerts(caregiver.canReceiveAlerts ?? true);
      setCanViewSchedule(caregiver.canViewSchedule ?? true);
      setCanViewHistory(caregiver.canViewHistory ?? true);
    }
  }, [caregiver]);

  if (!caregiver) return null;

  const alertsTitle = isTr ? 'Doz uyarıları' : 'Dose alerts';
  const alertsDesc = isTr
    ? 'İlaç alındığında, atlandığında veya kaçırıldığında bildirim alır. Acil durum (SOS) çağrıları bu ayardan bağımsız olarak tüm aktif bakıcılara her zaman gider.'
    : 'Notified when a dose is taken, skipped or missed. Emergency (SOS) calls always reach every active caregiver regardless of this setting.';
  const scheduleTitle = isTr ? 'İlaç takvimini görme' : 'View medication schedule';
  const scheduleDesc = isTr
    ? 'Haftalık ilaç saatlerini ve doz planını görüntüleyebilir.'
    : 'Can view weekly medication schedule and dosage plan.';
  const historyTitle = isTr ? 'Tedavi geçmişi ve raporlar' : 'History and compliance reports';
  const historyDesc = isTr
    ? 'Alınan ve atlanan ilaçların geçmiş istatistiğini inceleyebilir.'
    : 'Can review past medication adherence and logs.';

  const caregiverName =
    caregiver.caregiverName || caregiver.caregiverEmail || (isTr ? 'İsimsiz bakıcı' : 'Caregiver');

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave(caregiver.id, {
        canReceiveAlerts,
        canViewSchedule,
        canViewHistory,
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const rows = [
    {
      key: 'alerts',
      icon: 'notifications-outline',
      title: alertsTitle,
      desc: alertsDesc,
      value: canReceiveAlerts,
      onChange: setCanReceiveAlerts,
    },
    {
      key: 'schedule',
      icon: 'calendar-outline',
      title: scheduleTitle,
      desc: scheduleDesc,
      value: canViewSchedule,
      onChange: setCanViewSchedule,
    },
    {
      key: 'history',
      icon: 'analytics-outline',
      title: historyTitle,
      desc: historyDesc,
      value: canViewHistory,
      onChange: setCanViewHistory,
    },
  ];

  return (
    <ModalSheet
      visible={visible}
      title={isTr ? 'Yetki ve izin yönetimi' : 'Permission management'}
      closeLabel={isTr ? 'Kapat' : 'Close'}
      onClose={onClose}
      scrollable
      actions={
        <View style={styles.actionsRow}>
          <ClinicalButton
            title={isTr ? 'Vazgeç' : 'Cancel'}
            variant="secondary"
            onPress={onClose}
            disabled={isSaving}
            style={styles.cancelButton}
          />
          <ClinicalButton
            title={isTr ? 'Yetkileri kaydet' : 'Save permissions'}
            onPress={handleSave}
            loading={isSaving}
            style={styles.saveButton}
          />
        </View>
      }
    >
      <Text style={[styles.subtitle, { color: menu.secondaryText }]}>{caregiverName}</Text>

      {/* İzin satırları: tüm satır anahtarı çevirir */}
      <View
        style={[styles.group, { backgroundColor: menu.groupSurface, borderColor: menu.hairline }]}
      >
        {rows.map((row, index) => (
          <ToggleRow
            key={row.key}
            style={[
              styles.permRow,
              index > 0 && { borderTopWidth: 1, borderTopColor: menu.hairline },
            ]}
            value={row.value}
            onValueChange={row.onChange}
            label={row.title}
            hint={row.desc}
          >
            <Ionicons name={row.icon as never} size={MENU.icon.row} color={menu.icon} />
            <View style={styles.permTextContainer}>
              <Text style={[styles.permTitle, { color: menu.label }]}>{row.title}</Text>
              <Text style={[styles.permDesc, { color: menu.secondaryText }]}>{row.desc}</Text>
            </View>
          </ToggleRow>
        ))}
      </View>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  subtitle: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    marginBottom: 12,
  },
  group: {
    borderRadius: MENU.radius.group,
    borderWidth: 1,
    overflow: 'hidden',
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: MENU.row.list,
  },
  permTextContainer: {
    flex: 1,
  },
  permTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  permDesc: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 2,
    lineHeight: 20,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  cancelButton: {
    flexGrow: 1,
    flexBasis: 100,
  },
  saveButton: {
    flexGrow: 1.5,
    flexBasis: 140,
  },
});
