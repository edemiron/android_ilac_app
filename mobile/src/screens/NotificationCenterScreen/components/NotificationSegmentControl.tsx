/**
 * NotificationSegmentControl
 *
 * "Geçmiş" (bildirim akışı) ve "Sıradaki" (alarmlar) arasında geçiş: ortak SegmentTabs ("Dolu Göz").
 */

import React from 'react';
import { StyleSheet } from 'react-native';
import { SegmentTabs, type SegmentTabItem } from '../../../components/common/SegmentTabs';
import { type NotificationCenterTab } from '../hooks/useNotificationCenterController';
import { useHaptics } from '../../../hooks/useHaptics';

interface NotificationSegmentControlProps {
  activeTab: NotificationCenterTab;
  feedCount: number;
  upcomingCount: number;
  onTabChange: (tab: NotificationCenterTab) => void;
}

export function NotificationSegmentControl({
  activeTab,
  feedCount,
  upcomingCount,
  onTabChange,
}: NotificationSegmentControlProps) {
  const haptics = useHaptics();

  const items: SegmentTabItem<NotificationCenterTab>[] = [
    { key: 'feed', label: 'Geçmiş', icon: 'newspaper-outline', count: feedCount },
    { key: 'upcoming', label: 'Sıradaki', icon: 'alarm-outline', count: upcomingCount },
  ];

  // Aynı sekmeye tekrar dokunmak titreşim vermez ve durumu değiştirmez.
  const handleChange = (tab: NotificationCenterTab) => {
    if (tab !== activeTab) {
      haptics.trigger('selection');
      onTabChange(tab);
    }
  };

  return (
    <SegmentTabs items={items} value={activeTab} onChange={handleChange} style={styles.tray} />
  );
}

const styles = StyleSheet.create({
  tray: {
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 12,
  },
});
