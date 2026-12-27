/**
 * SettingsScreen — Uygulama Ayarları ve Tercihler Ekranı
 *
 * Design Pattern: Presenter Pattern / Declarative View
 * Tüm durum yönetimi, dev mode döngüleri, yedekleme ve bildirim picker akışları
 * `useSettingsController` Presenter Hook'una devredilmiştir.
 * Bu dosya yalnızca alt bileşenleri koordine eden salt bir görünüm katmanıdır.
 */

import React, { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Ortak ve ayar bileşenleri
import { ScreenHeader } from '../components/common/ScreenHeader';
import {
  ProfileHeaderCard,
  AppearanceSection,
  DailyScheduleSection,
  DevTestSection,
} from '../components/settings';

// Bölümler (ekrandaki sırayla) ve pencereler
import { AlarmDiagnosticCard } from './SettingsScreen/components/AlarmDiagnosticCard';
import { NotificationsSection } from './SettingsScreen/components/NotificationsSection';
import { CareSection } from './SettingsScreen/components/CareSection';
import { HealthToolsSection } from './SettingsScreen/components/HealthToolsSection';
import { BackupSection } from './SettingsScreen/components/BackupSection';
import { ProfileSection } from './SettingsScreen/components/ProfileSection';
import { HelpSupportSection } from './SettingsScreen/components/HelpSupportSection';
import { PrivacySection } from './SettingsScreen/components/PrivacySection';
import { SessionSection } from './SettingsScreen/components/SessionSection';
import { AccountDetailsModal } from './SettingsScreen/components/AccountDetailsModal';
import { BatteryOptimizationModal } from './SettingsScreen/components/BatteryOptimizationModal';

// Presenter Hook
import { useSettingsController } from './SettingsScreen/hooks/useSettingsController';

// v1.8.4 — Hesap ve veri silme (Google Play zorunlulugu + KVKK md. 11-e).
// NOT: `useAuth` BILEREK import EDILMIYOR. Bu dosya "salt gorunum katmani"
// olarak tanimli ve her seyi presenter hook'undan aliyor; ayrica AuthContext
// zinciri native Google Sign-In modulunu cekiyor ve bu ekranin testini
// kiriyordu. `logout` presenter uzerinden geliyor.
import { useAccountDeletion } from '../hooks/useAccountDeletion';
import { AccountDeletionModal } from '../components/settings/AccountDeletionModal';
import { MedicalIdModal } from '../components/medicalId/MedicalIdModal';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { useConsentStatus } from '../hooks/useConsentStatus';

export default function SettingsScreen() {
  const { isTablet } = useResponsiveLayout();
  const scrollViewRef = useRef<ScrollView>(null);
  const diagnosticsOffsetRef = useRef<number>(0);
  const [showDeleteAccount, setShowDeleteAccount] = useState(false);

  const scrollToDiagnostics = useCallback(() => {
    scrollViewRef.current?.scrollTo({
      y: Math.max(0, diagnosticsOffsetRef.current - 12),
      animated: true,
    });
  }, []);

  const {
    navigation,
    colors,
    isDark,
    setTheme,
    language,
    setLanguage,
    settings,
    updateSettings,
    isSyncing,
    lastSyncAt,
    user,
    isPremium,
    pickerState,
    togglePicker,
    closePicker,
    handleScheduleTestAlarm,
    handleAddTestMedicine,
    handleAddTestMedicine10s,
    handleDeleteTestMedicines,
    handleShowScheduledNotifications,
    handleClearAllData,
    handleSync,
    handleLogout,
    updateDisplayName,
    getLanguageLabel,
    isDevMode,
    showAccountModal,
    handleAccountPress,
    handleCloseAccountModal,
    showBatteryModal,
    handleBatteryPress,
    handleCloseBatteryModal,
    handleVersionPress,
    handleFAQPress,
    handleExportBackup,
    handleImportBackup,
    handleTimeChange,
    formatTimeDisplay,
    logout,
  } = useSettingsController();

  /**
   * v1.8.4 — Hesap ve veri silme akisi.
   *
   * `onDeleted` silme TAMAMLANDIKTAN sonra cagriliyor ve yalnizca oturumu
   * kapatiyor. Yonlendirmeyi ayrica yapmiyoruz: AuthContext oturum
   * kapaninca uygulamayi zaten giris akisina dusuruyor. Burada elle
   * `navigation.navigate` cagirmak, artik var olmayan bir hesabin
   * ekranlarina gitmeye calismak olurdu.
   */
  const accountDeletion = useAccountDeletion({
    language: language === 'tr' ? 'tr' : 'en',
    onDeleted: async () => {
      setShowDeleteAccount(false);
      await logout();
    },
  });

  const openDeleteAccount = useCallback(() => {
    accountDeletion.reset();
    setShowDeleteAccount(true);
  }, [accountDeletion]);

  const closeDeleteAccount = useCallback(() => {
    setShowDeleteAccount(false);
    accountDeletion.reset();
  }, [accountDeletion]);

  const [showMedicalIdModal, setShowMedicalIdModal] = useState(false);

  // v1.8.4: Misafir oturumda silme satırı GÖSTERİLMEZ — silinecek bir sunucu hesabı yok.
  // Misafirde rıza sorulmaz; durum da hiçbir zaman `granted` olmaz.
  const isCloudSyncOn = useConsentStatus('cloudSync').status === 'granted';

  const canDeleteAccount = Boolean(user && !(user as { isGuest?: boolean }).isGuest);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      {/* Kök sekme: geri düğmesi yok. */}
      <ScreenHeader title={language === 'tr' ? 'Ayarlar' : 'Settings'} />

      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={[styles.content, isTablet && styles.contentTablet]}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Profil */}
        <ProfileHeaderCard
          displayName={user?.displayName}
          email={user?.email}
          photoURL={user?.photoURL}
          isPremium={isPremium}
          isSynced={isCloudSyncOn}
          onPremiumPress={() => navigation.navigate('Premium' as never)}
          onEditPress={user?.email ? handleAccountPress : undefined}
        />

        {/* 2. Alarm durumu. "Alarmı test et" buraya kaydırır; y konumu onLayout ile ölçülür. */}
        <View
          onLayout={event => {
            diagnosticsOffsetRef.current = event.nativeEvent.layout.y;
          }}
        >
          <AlarmDiagnosticCard
            language={language}
            colors={colors}
            onBatteryPress={handleBatteryPress}
          />
        </View>

        {/* 3. Alarm ve ses */}
        <NotificationsSection
          settings={settings}
          updateSettings={updateSettings}
          pickerState={pickerState}
          togglePicker={togglePicker}
          closePicker={closePicker}
          navigation={navigation}
          language={language}
          onBatteryPress={handleBatteryPress}
          onGoToDiagnostics={scrollToDiagnostics}
        />

        {/* 4. Günlük düzen (uyanma, uyku, Gece Modu) */}
        <DailyScheduleSection
          settings={settings}
          showWakeUpPicker={pickerState.showWakeUpPicker || false}
          showSleepPicker={pickerState.showSleepPicker || false}
          showQuietStartPicker={pickerState.showQuietStartPicker || false}
          showQuietEndPicker={pickerState.showQuietEndPicker || false}
          onSettingChange={updateSettings}
          onWakeUpPress={() => togglePicker('showWakeUpPicker')}
          onSleepPress={() => togglePicker('showSleepPicker')}
          onQuietStartPress={() => togglePicker('showQuietStartPicker')}
          onQuietEndPress={() => togglePicker('showQuietEndPicker')}
          onWakeUpChange={handleTimeChange('wakeUpTime')}
          onSleepChange={handleTimeChange('sleepTime')}
          onQuietStartChange={handleTimeChange('quietHoursStart')}
          onQuietEndChange={handleTimeChange('quietHoursEnd')}
          formatTimeDisplay={formatTimeDisplay}
        />

        {/* 5. Yakınlarım ve acil durum */}
        <CareSection
          navigation={navigation}
          language={language}
          onMedicalIdPress={() => setShowMedicalIdModal(true)}
        />

        {/* 6. Görünüm ve erişilebilirlik */}
        <AppearanceSection
          seniorModeEnabled={settings.seniorModeEnabled === true}
          onSeniorModeChange={enabled => updateSettings({ seniorModeEnabled: enabled })}
          showThemePicker={pickerState.showThemePicker}
          showLanguagePicker={pickerState.showLanguagePicker}
          onThemePress={() => togglePicker('showThemePicker')}
          onLanguagePress={() => togglePicker('showLanguagePicker')}
          onThemeSelect={setTheme}
          onLanguageSelect={setLanguage}
          onThemeClose={() => closePicker('showThemePicker')}
          onLanguageClose={() => closePicker('showLanguagePicker')}
          getLanguageLabel={getLanguageLabel}
        />

        {/* 7. Sağlık araçları */}
        <HealthToolsSection navigation={navigation} language={language} />

        {/* 8. Yedek ve veri */}
        <BackupSection
          onExportBackup={handleExportBackup}
          onImportBackup={handleImportBackup}
          language={language}
        />

        {/* 9. Hesap ve güvenlik */}
        <ProfileSection
          user={user}
          isSyncing={isSyncing}
          onAccountPress={handleAccountPress}
          navigation={navigation}
          language={language}
        />

        {/* 10. Gizlilik: rızalar ve politika */}
        <PrivacySection language={language} />

        {/* 11. Yardım; geliştirici modu açıksa test bölümü ardından */}
        <HelpSupportSection
          onFAQPress={handleFAQPress}
          onVersionPress={handleVersionPress}
          language={language}
        />

        {isDevMode && (
          <DevTestSection
            onScheduleAlarm={handleScheduleTestAlarm}
            onAddTestMedicine={handleAddTestMedicine}
            onAddTestMedicine10s={handleAddTestMedicine10s}
            onDeleteTestMedicines={handleDeleteTestMedicines}
            onShowScheduledNotifications={handleShowScheduledNotifications}
            onClearAllData={handleClearAllData}
          />
        )}

        {/* 11. Oturum ve hesap silme: yıkıcı eylemler en sonda, ayrı blokta */}
        <SessionSection
          user={user}
          onLogout={handleLogout}
          language={language}
          onDeleteAccountPress={canDeleteAccount ? openDeleteAccount : undefined}
        />
      </ScrollView>

      {/* Hesap bilgileri */}
      <AccountDetailsModal
        visible={showAccountModal}
        onClose={handleCloseAccountModal}
        user={user}
        isSyncing={isSyncing}
        lastSyncAt={lastSyncAt}
        isCloudSyncOn={isCloudSyncOn}
        onSync={handleSync}
        onUpdateDisplayName={updateDisplayName}
        colors={colors}
        language={language}
        onLogout={() => {
          handleCloseAccountModal();
          handleLogout();
        }}
      />

      {/* Pil ve güç ayarı rehberi */}
      <BatteryOptimizationModal
        visible={showBatteryModal}
        onClose={handleCloseBatteryModal}
        language={language}
      />

      {/* v1.8.4 — Hesap ve veri silme onayı */}
      <AccountDeletionModal
        visible={showDeleteAccount}
        phase={accountDeletion.phase}
        errorMessage={accountDeletion.errorMessage}
        confirmationInput={accountDeletion.confirmationInput}
        canDelete={accountDeletion.canDelete}
        onChangeConfirmation={accountDeletion.setConfirmationInput}
        onConfirm={accountDeletion.deleteAccountAndData}
        onCancel={closeDeleteAccount}
      />

      {/* v2.0.0 — Acil durum tıbbi kimlik kartı (ICE) */}
      <MedicalIdModal
        visible={showMedicalIdModal}
        onClose={() => setShowMedicalIdModal(false)}
        colors={colors}
        isDark={isDark}
        language={language === 'tr' ? 'tr' : 'en'}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingBottom: 40,
  },
  contentTablet: {
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: 16,
  },
});
