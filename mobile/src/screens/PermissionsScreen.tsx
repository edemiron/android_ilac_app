/**
 * PermissionsScreen — Sistem İzinleri & Donanım Optimizasyonu Ekranı
 *
 * Design Pattern: Presenter Pattern / Declarative View
 * Tüm Android izin durum kontrolleri, izin talepleri ve Evrensel OEM Kalkanı
 * `usePermissionsController` Presenter Hook'una devredilmiştir.
 */

import React from 'react';
import { View, StyleSheet, ScrollView, Platform, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

// Alt Bileşenler (Modular UI)
import { PermissionsHeader } from './PermissionsScreen/components/PermissionsHeader';
import { PermissionItemRow } from './PermissionsScreen/components/PermissionItemRow';
import { PermissionsInfoBox } from './PermissionsScreen/components/PermissionsInfoBox';
import { PermissionsActionButtons } from './PermissionsScreen/components/PermissionsActionButtons';
import { OEMShieldCard } from './PermissionsScreen/components/OEMShieldCard';
import { SettingsSection } from '../components/settings/SettingsSection';

// Presenter Hook
import { usePermissionsController } from './PermissionsScreen/hooks/usePermissionsController';

interface PermissionsScreenProps {
  onComplete?: () => void;
}

export default function PermissionsScreen({ onComplete }: PermissionsScreenProps) {
  const navigation = useNavigation<any>();
  const {
    colors,
    language,
    permissions,
    oemShieldStatus,
    oemGuide,
    isLoading,
    isRequesting,
    isTestingAlarm,
    testAlarmScheduled,
    allPermissionsGranted,
    handleRequestNotifications,
    handleRequestExactAlarm,
    handleRequestBatteryOptimization,
    handleOpenNotificationSettings,
    handleOpenFullScreenIntentSettings,
    handleOpenOEMSetting,
    handleStartAlarmTest,
  } = usePermissionsController();

  const handleCompleteOrBack =
    onComplete ||
    (() => {
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.navigate('Main');
      }
    });

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* 1. Başlık ve açıklama */}
        <PermissionsHeader
          language={language}
          onBack={navigation.canGoBack() ? () => navigation.goBack() : undefined}
        />

        {/* 2. Cihaz Koruma Kalkanı & Canlı Donanım Alarm Testi (OEM Shield Card) */}
        {Platform.OS === 'android' && oemGuide && (
          <OEMShieldCard
            oemShieldStatus={oemShieldStatus}
            oemGuide={oemGuide}
            language={language}
            isTestingAlarm={isTestingAlarm}
            testAlarmScheduled={testAlarmScheduled}
            onPressStepAction={handleOpenOEMSetting}
            onStartAlarmTest={handleStartAlarmTest}
          />
        )}

        {/* 3. Temel Sistem İzinleri Listesi Konteyneri */}
        <SettingsSection title={language === 'tr' ? 'Sistem izinleri' : 'System permissions'}>
          {/* Bildirim İzni */}
          <PermissionItemRow
            iconName="notifications-outline"
            title={language === 'tr' ? 'Bildirimler' : 'Notifications'}
            description={
              language === 'tr'
                ? 'İlaç saati geldiğinde sizi uyarmak için'
                : "To alert you when it's time for medication"
            }
            isGranted={Boolean(permissions?.notifications)}
            actionText={language === 'tr' ? 'İzin ver' : 'Allow'}
            onPressAction={handleRequestNotifications}
            disabled={isRequesting}
            language={language}
          />

          {/* Kesin Alarm İzni (Android 12+) */}
          {Platform.OS === 'android' && (
            <PermissionItemRow
              iconName="alarm-outline"
              title={language === 'tr' ? 'Kesin alarm' : 'Exact alarm'}
              description={
                language === 'tr'
                  ? 'Alarmların tam zamanında çalması için'
                  : 'For alarms to trigger at exact times'
              }
              isGranted={Boolean(permissions?.exactAlarm)}
              actionText={language === 'tr' ? 'Kesin alarmı ayarla' : 'Set exact alarm'}
              onPressAction={handleRequestExactAlarm}
              language={language}
            />
          )}

          {/* Tam Ekran Bildirim İzni (Android 14+) */}
          {Platform.OS === 'android' && Platform.Version >= 34 && (
            <PermissionItemRow
              iconName="expand-outline"
              title={language === 'tr' ? 'Tam ekran bildirim' : 'Full screen notifications'}
              description={
                language === 'tr'
                  ? 'İlaç saatinde tam ekran alarm göstermek için (kritik)'
                  : 'To show full screen alarm at medication time (critical)'
              }
              isGranted={Boolean(permissions?.fullScreenIntent)}
              actionText={language === 'tr' ? 'Tam ekranı ayarla' : 'Set full screen'}
              onPressAction={handleOpenFullScreenIntentSettings}
              language={language}
            />
          )}

          {/* Pil Optimizasyonu (Kritik) */}
          {Platform.OS === 'android' && (
            <PermissionItemRow
              iconName="battery-charging-outline"
              title={language === 'tr' ? 'Pil optimizasyonu' : 'Battery optimization'}
              description={
                language === 'tr'
                  ? 'Arka planda alarm çalması için kritik (kapalı olmalı)'
                  : 'CRITICAL for background alarms (must be disabled)'
              }
              isGranted={Boolean(permissions?.batteryOptimization)}
              actionText={language === 'tr' ? 'Pil ayarını düzenle' : 'Set battery'}
              onPressAction={handleRequestBatteryOptimization}
              language={language}
            />
          )}

          {/* Bildirim Kanalı Ayarları */}
          <PermissionItemRow
            iconName="settings-outline"
            title={language === 'tr' ? 'Bildirim ayarları' : 'Notification settings'}
            description={
              language === 'tr'
                ? 'Sessiz modda bile ses çalması için "İlaç Alarmları" kanalını kontrol edin'
                : 'Check "Medicine Alarms" channel to play sound even in silent mode'
            }
            isGranted={false}
            actionText={language === 'tr' ? 'Ayarları aç' : 'Open settings'}
            onPressAction={handleOpenNotificationSettings}
            isOptional
            language={language}
          />
        </SettingsSection>

        {/* 4. Bilgilendirme notu */}
        <PermissionsInfoBox language={language} />

        {/* 5. Devam Et & Şimdilik Atla Butonları */}
        <PermissionsActionButtons
          allPermissionsGranted={allPermissionsGranted}
          onComplete={handleCompleteOrBack}
          language={language}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    paddingBottom: 24,
  },
});
