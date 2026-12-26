/**
 * NotificationCenterScreen
 *
 * Bildirim & Hatırlatma Merkezi (Notification & Reminder Hub)
 * Seçenek 1 (Canlı Teşhis, Test Bildirimi, Yaklaşan Alarmlar) ile
 * Seçenek 2 (Kronolojik Bildirim & İlaç Etkinlik Akışı) modellerinin hibrit birleşimi.
 */

import React from 'react';
import { StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../contexts/ThemeContext';
import { ScreenHeader } from '../components/common/ScreenHeader';
import { useNotificationCenterController } from './NotificationCenterScreen/hooks/useNotificationCenterController';
import { NotificationShieldCard } from './NotificationCenterScreen/components/NotificationShieldCard';
import { NotificationSegmentControl } from './NotificationCenterScreen/components/NotificationSegmentControl';
import { NotificationFeedList } from './NotificationCenterScreen/components/NotificationFeedList';
import { UpcomingAlarmsList } from './NotificationCenterScreen/components/UpcomingAlarmsList';
import { NotificationQuickSettings } from './NotificationCenterScreen/components/NotificationQuickSettings';

export function NotificationCenterScreen() {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();

  const {
    activeTab,
    setActiveTab,
    permissions,
    isShieldHealthy,
    isSendingTest,
    testSentMessage,
    feedItems,
    upcomingAlarms,
    refreshing,
    onRefresh,
    handleSendTestNotification,
  } = useNotificationCenterController();

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      {/* 1. Üst başlık (geri düğmeli ortak başlık) */}
      <ScreenHeader
        title="Bildirim merkezi"
        subtitle="Canlı alarm kalkanı ve bildirim geçmişi"
        showBack
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {/* 2. Canlı Bildirim & Koruma Kalkanı */}
        <NotificationShieldCard
          permissions={permissions}
          isShieldHealthy={isShieldHealthy}
          isSendingTest={isSendingTest}
          testSentMessage={testSentMessage}
          onSendTest={handleSendTestNotification}
          onOpenPermissions={() => navigation.navigate('Permissions' as never)}
        />

        {/* 3. Hızlı Ayarlar Kısayolları */}
        <NotificationQuickSettings
          onNavigateTts={() => navigation.navigate('TtsSettings' as never)}
          onNavigateSettings={() => navigation.navigate('Main', { screen: 'Settings' } as never)}
          onNavigatePermissions={() => navigation.navigate('Permissions' as never)}
        />

        {/* 4. Segment Geçiş Çubuğu: "Bildirim Akışı" vs "Sıradaki Alarmlar" */}
        <NotificationSegmentControl
          activeTab={activeTab}
          feedCount={feedItems.length}
          upcomingCount={upcomingAlarms.length}
          onTabChange={setActiveTab}
        />

        {/* 5. Aktif Tab İçeriği */}
        {activeTab === 'feed' ? (
          <NotificationFeedList items={feedItems} />
        ) : (
          <UpcomingAlarmsList items={upcomingAlarms} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
});
