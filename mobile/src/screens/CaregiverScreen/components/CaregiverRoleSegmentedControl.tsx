/**
 * CaregiverRoleSegmentedControl — Aile ve bakıcı modu rol değiştirici
 *
 * Ortak SegmentTabs ("Dolu Göz"): Beni izleyenler (hasta modu) / Takip ettiğim kişiler (bakıcı modu).
 */

import React from 'react';
import { StyleSheet } from 'react-native';
import { SegmentTabs, type SegmentTabItem } from '../../../components/common/SegmentTabs';

export type CaregiverTabRole = 'my_caregivers' | 'my_patients';

interface CaregiverRoleSegmentedControlProps {
  activeTab: CaregiverTabRole;
  onChangeTab: (tab: CaregiverTabRole) => void;
  caregiverCount: number;
  patientCount: number;
  language: string;
}

export function CaregiverRoleSegmentedControl({
  activeTab,
  onChangeTab,
  caregiverCount,
  patientCount,
  language,
}: CaregiverRoleSegmentedControlProps) {
  const isTr = language === 'tr';

  // Sayı yalnız sıfırdan büyükse görünür (boş listede "(0)" gürültü olur).
  const items: SegmentTabItem<CaregiverTabRole>[] = [
    {
      key: 'my_caregivers',
      label: isTr ? 'Beni izleyenler' : 'My caregivers',
      icon: 'shield-checkmark-outline',
      count: caregiverCount > 0 ? caregiverCount : undefined,
    },
    {
      key: 'my_patients',
      label: isTr ? 'Takip ettiklerim' : 'People I care for',
      icon: 'people-outline',
      count: patientCount > 0 ? patientCount : undefined,
    },
  ];

  return <SegmentTabs items={items} value={activeTab} onChange={onChangeTab} style={styles.tray} />;
}

const styles = StyleSheet.create({
  tray: {
    marginHorizontal: 16,
    marginBottom: 12,
  },
});
