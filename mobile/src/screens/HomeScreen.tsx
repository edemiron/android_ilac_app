/**
 * HomeScreen — Ana İlaç Takip Ekranı
 *
 * Design Pattern: Clean UI View / Presenter Pattern
 * İş mantığı, state ve zaman dilimi hesaplamaları `useHomeController` Presenter Hook'una
 * delege edilmiştir. Bu dosya yalnızca UI render ve layout koordinasyonundan sorumludur.
 */

import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { format, differenceInDays, startOfDay, parseISO } from 'date-fns';

import { RootStackParamList } from '../types';
import { withAlpha, ALPHA } from '../utils/colors';
import { ClinicalButton } from '../components/common/ClinicalButton';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { SkipReasonModal } from '../components/common/SkipReasonModal';
import { EmergencySosModal } from '../components/common/EmergencySosModal';
import { BatchMedicineImportModal } from '../components/common/BatchMedicineImportModal';

// Alt Bileşenler
import { CurrentDoseCard } from './HomeScreen/components/CurrentDoseCard';
import { Header } from './HomeScreen/components/Header';
import { WeeklyCalendarStrip } from './HomeScreen/components/WeeklyCalendarStrip';
import { TimeSlotGrid } from './HomeScreen/components/TimeSlotGrid';
import { TimeSlotModal } from './HomeScreen/components/TimeSlotModal';
import { SeniorHomeView } from './HomeScreen/components/SeniorHomeView';
import { AlarmHealthBanner } from './HomeScreen/components/AlarmHealthBanner';
import { StatsGrid } from './HomeScreen/components/StatsGrid';

import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { MIN_TOUCH_TARGET } from '../theme/a11y';
import { getMenuColors, MENU } from '../theme/menu';
import { layout } from '../theme/tokens';

// Presenter Hook
import { useHomeController } from './HomeScreen/hooks/useHomeController';

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function HomeScreen() {
  const navigation = useNavigation<NavigationProp>();
  const [batchImportVisible, setBatchImportVisible] = React.useState(false);
  const { isTablet } = useResponsiveLayout();
  const {
    colors,
    isDark,
    language,
    user,
    firstName,
    dateLocale,
    greeting,
    dynamicDate,
    selectedCalendarDate,
    setSelectedCalendarDate,
    isSelectedDateToday,
    refreshing,
    onRefresh,
    todayReminders,
    weeklyLogsSummary,
    completedCount,
    totalCount,
    currentStreak,
    currentReminder,
    lowStockMedicines,
    snoozes,
    isSeniorMode,
    toggleSeniorMode,
    activeSlotKey,
    activeModalSlotKey,
    setActiveModalSlotKey,
    groupedTimeline,
    selectedModalSlot,
    expiryModalVisible,
    setExpiryModalVisible,
    expiringMedicines,
    skipModalVisible,
    setSkipModalVisible,
    skipTargetReminder,
    setSkipTargetReminder,
    emergencyModalVisible,
    setEmergencyModalVisible,
    caregiverPhone,
    handleTake,
    handleSkip,
    handleConfirmSkip,
    handleSnooze,
    handleEmergencySos,
  } = useHomeController();
  const menu = getMenuColors(colors);
  const isTr = language === 'tr';

  // 1. Yaşlı Dostu Modu (Senior Mode View)
  if (isSeniorMode) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <SeniorHomeView
          displayName={user?.displayName || firstName}
          todayReminders={todayReminders}
          lowStockMedicines={lowStockMedicines}
          onTakeMedicine={async (reminderTimeId: string) => {
            handleTake(reminderTimeId);
          }}
          onSnoozeMedicine={async (reminderTimeId: string) => {
            const reminder = todayReminders.find(r => r.reminderTime.id === reminderTimeId);
            if (reminder) {
              await handleSnooze(reminder, 15);
            }
          }}
          onSkipMedicine={(reminderTimeId: string, medicineId: string, medicineName: string) => {
            setSkipTargetReminder({ reminderTimeId, medicineId, medicineName });
            setSkipModalVisible(true);
          }}
          onToggleSeniorMode={toggleSeniorMode}
          onNavigateToPharmacy={() => navigation.navigate('DutyPharmacy' as never)}
          onSosPress={handleEmergencySos}
        />
        <SkipReasonModal
          visible={skipModalVisible}
          medicineName={skipTargetReminder?.medicineName || ''}
          onCancel={() => {
            setSkipModalVisible(false);
            setSkipTargetReminder(null);
          }}
          onConfirm={handleConfirmSkip}
        />
        <EmergencySosModal
          visible={emergencyModalVisible}
          onClose={() => setEmergencyModalVisible(false)}
          userId={user?.uid}
          userName={user?.displayName || firstName || 'Hasta'}
          caregiverPhone={caregiverPhone}
          onNavigateToPharmacy={() => navigation.navigate('DutyPharmacy' as never)}
          colors={colors}
          language={language}
        />
      </SafeAreaView>
    );
  }

  // 2. Standart Görünüm (Standard Timeline View)
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={
          isTablet ? styles.tabletContentContainer : styles.readableContentContainer
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* 1. Header (Avatar + Selamlama + Günlük İlerleme Göstergesi) */}
        <Header
          greeting={greeting}
          dynamicDate={dynamicDate}
          totalDoses={totalCount}
          completedCount={completedCount}
          currentStreak={currentStreak}
          displayName={user?.displayName ?? ''}
          onAvatarPress={() => navigation.navigate('Settings' as never)}
          onCaregiverPress={() => navigation.navigate('Caregiver' as never)}
          onNotificationPress={() => navigation.navigate('NotificationCenter' as never)}
          onSettingsPress={() => navigation.navigate('Settings' as never)}
          onSosPress={handleEmergencySos}
        />

        {/* 1.5. Alarm Sağlık & İzin Kalkanı Uyarısı (Eksik kritik izin varsa gösterilir) */}
        <AlarmHealthBanner language={language === 'en' ? 'en' : 'tr'} isDark={isDark} />

        {/* Banners & Section Header Helpers */}
        {(() => {
          const renderBatchImportBanner = () => (
            <TouchableOpacity
              style={[
                styles.batchImportBanner,
                isTablet && styles.tabletNoMargin,
                { backgroundColor: menu.groupSurface, borderColor: menu.hairline },
              ]}
              onPress={() => setBatchImportVisible(true)}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={
                isTr ? 'Çoklu ilaç ya da reçeteyi AI ile tara' : 'Batch AI medicine import'
              }
              accessibilityHint={
                isTr
                  ? 'Kutuları veya reçeteyi tek fotoğrafla listeye aktarın'
                  : 'Import multiple boxes with one photo'
              }
            >
              <Ionicons name="camera-outline" size={MENU.icon.row} color={menu.icon} />
              <View style={styles.batchImportTexts}>
                <Text style={[styles.batchImportTitle, { color: menu.label }]}>
                  {isTr ? 'Çoklu ilaç ya da reçeteyi AI ile tara' : 'Batch AI medicine import'}
                </Text>
                <Text style={[styles.batchImportSubtitle, { color: menu.secondaryText }]}>
                  {isTr
                    ? 'Kutuları veya reçeteyi tek fotoğrafla listeye aktarın'
                    : 'Import multiple boxes with one photo'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={menu.icon} />
            </TouchableOpacity>
          );

          const renderLowStockBanner = () => {
            if (!lowStockMedicines || lowStockMedicines.length === 0) return null;
            const stockText = `${lowStockMedicines.length} ${
              isTr ? 'ilacın stoğu azalıyor' : 'medicines low on stock'
            }`;
            const pharmacyText = isTr ? 'Nöbetçi eczaneler' : 'On-duty pharmacies';
            return (
              <TouchableOpacity
                onPress={() => navigation.navigate('DutyPharmacy' as never)}
                style={[
                  styles.slimLowStockBanner,
                  isTablet && styles.tabletNoMargin,
                  { backgroundColor: colors.warningContainer },
                ]}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={`${stockText}. ${pharmacyText}`}
              >
                <View style={styles.slimLowStockLeft}>
                  <Ionicons name="warning-outline" size={20} color={colors.onWarningContainer} />
                  <Text style={[styles.slimLowStockText, { color: colors.onWarningContainer }]}>
                    {stockText}
                  </Text>
                </View>
                <View style={styles.slimLowStockAction}>
                  <Text
                    style={[styles.slimLowStockActionText, { color: colors.onWarningContainer }]}
                  >
                    {pharmacyText}
                  </Text>
                  <Ionicons name="chevron-forward" size={16} color={colors.onWarningContainer} />
                </View>
              </TouchableOpacity>
            );
          };

          const renderSectionHeader = () => (
            <View style={[styles.sectionHeaderRow, isTablet && styles.tabletNoMargin]}>
              <View style={styles.sectionTitleLeft}>
                <Text style={[styles.sectionTitleText, { color: colors.text }]}>
                  {isSelectedDateToday
                    ? language === 'tr'
                      ? 'Sıradaki ilaç'
                      : 'Next dose'
                    : format(
                        selectedCalendarDate,
                        language === 'tr' ? 'd MMMM, EEEE' : 'EEEE, MMM d',
                        {
                          locale: dateLocale,
                        }
                      ) + (language === 'tr' ? ' ilaçları' : '')}
                </Text>
                {!isSelectedDateToday && (
                  <ClinicalButton
                    size="sm"
                    variant="secondary"
                    icon="return-down-back-outline"
                    title={isTr ? 'Bugüne dön' : 'Back to today'}
                    onPress={() => setSelectedCalendarDate(new Date())}
                  />
                )}
              </View>
              <Text style={[styles.doseSummaryText, { color: colors.textMuted }]}>
                {completedCount}/{totalCount} {language === 'tr' ? 'alındı' : 'taken'}
              </Text>
            </View>
          );

          if (isTablet) {
            return (
              /* Tablet 2 Sütunlu Responsive Dashboard */
              <View style={styles.tabletDashboardRow}>
                {/* Sol Sütun: Günün Dozları & Zaman Dilimleri */}
                <View style={styles.tabletLeftColumn}>
                  {renderBatchImportBanner()}
                  {renderLowStockBanner()}
                  {renderSectionHeader()}
                  <CurrentDoseCard
                    key={
                      currentReminder
                        ? `current-reminder-${currentReminder.reminderTime.id}`
                        : 'all-reminders-completed'
                    }
                    reminder={currentReminder}
                    scheduledCount={totalCount}
                    takenCount={completedCount}
                    colors={colors}
                    isDark={isDark}
                    language={language}
                    onTake={() => currentReminder && handleTake(currentReminder.reminderTime.id)}
                    onSnooze={minutes => currentReminder && handleSnooze(currentReminder, minutes)}
                    onSkip={() => {
                      if (currentReminder) {
                        handleSkip(currentReminder.reminderTime.id);
                      }
                    }}
                  />
                  <TimeSlotGrid
                    slots={groupedTimeline}
                    activeSlotKey={activeSlotKey}
                    onSelectSlot={slotKey => setActiveModalSlotKey(slotKey)}
                    colors={colors}
                    language={language}
                  />
                </View>

                {/* Sağ Sütun: Haftalık Takvim Çubuğu & Bilgi Paneli */}
                <View style={styles.tabletRightColumn}>
                  <View
                    style={[
                      styles.tabletCalendarCard,
                      { backgroundColor: colors.card, borderColor: colors.border },
                    ]}
                  >
                    <Text style={[styles.tabletCalendarTitle, { color: colors.text }]}>
                      {isTr ? 'Haftalık takvim ve doz takibi' : 'Weekly calendar and adherence'}
                    </Text>
                    <WeeklyCalendarStrip
                      selectedDate={selectedCalendarDate}
                      onSelectDate={setSelectedCalendarDate}
                      medicineLogsSummary={weeklyLogsSummary}
                    />
                  </View>

                  {/* Tablet Özet İstatistikler Grid'i */}
                  <StatsGrid
                    totalCount={totalCount}
                    completedCount={completedCount}
                    remainingCount={Math.max(0, totalCount - completedCount)}
                    lowStockCount={lowStockMedicines?.length ?? 0}
                    style={styles.tabletNoMargin}
                  />

                  {/* Tablet Hızlı Sağlık ve Acil Durum Kısayolları */}
                  <View
                    style={[
                      styles.tabletQuickActionsCard,
                      { backgroundColor: colors.card, borderColor: colors.border },
                    ]}
                  >
                    <Text
                      style={[styles.tabletQuickActionsTitle, { color: colors.text }]}
                      accessibilityRole="header"
                    >
                      {isTr ? 'Hızlı erişim' : 'Quick actions'}
                    </Text>
                    <View style={styles.tabletQuickActionsRow}>
                      <ClinicalButton
                        variant="secondary"
                        icon="medical-outline"
                        title={isTr ? 'Nöbetçi eczane' : 'On-duty pharmacy'}
                        onPress={() => navigation.navigate('DutyPharmacy' as never)}
                        style={styles.tabletQuickActionButton}
                      />
                      <ClinicalButton
                        variant="secondary"
                        icon="people-outline"
                        title={isTr ? 'Refakatçi' : 'Caregiver'}
                        onPress={() => navigation.navigate('Caregiver' as never)}
                        style={styles.tabletQuickActionButton}
                      />
                      <ClinicalButton
                        variant="secondary"
                        icon="stats-chart-outline"
                        title={isTr ? 'Raporlar' : 'Reports'}
                        onPress={() => navigation.navigate('Statistics' as never)}
                        style={styles.tabletQuickActionButton}
                      />
                    </View>
                  </View>
                </View>
              </View>
            );
          }

          /* Telefon Tek Sütunlu Akış (Mevcut düzen aynen korunur) */
          return (
            <>
              <WeeklyCalendarStrip
                selectedDate={selectedCalendarDate}
                onSelectDate={setSelectedCalendarDate}
                medicineLogsSummary={weeklyLogsSummary}
              />
              {renderBatchImportBanner()}
              {renderLowStockBanner()}
              {renderSectionHeader()}
              <CurrentDoseCard
                key={
                  currentReminder
                    ? `current-reminder-${currentReminder.reminderTime.id}`
                    : 'all-reminders-completed'
                }
                reminder={currentReminder}
                scheduledCount={totalCount}
                takenCount={completedCount}
                colors={colors}
                isDark={isDark}
                language={language}
                onTake={() => currentReminder && handleTake(currentReminder.reminderTime.id)}
                onSnooze={minutes => currentReminder && handleSnooze(currentReminder, minutes)}
                onSkip={() => {
                  if (currentReminder) {
                    handleSkip(currentReminder.reminderTime.id);
                  }
                }}
              />
              <TimeSlotGrid
                slots={groupedTimeline}
                activeSlotKey={activeSlotKey}
                onSelectSlot={slotKey => setActiveModalSlotKey(slotKey)}
                colors={colors}
                language={language}
              />
            </>
          );
        })()}

        {/* 6. Zaman Dilimi Detay Modalı (Bottom Sheet) */}
        <TimeSlotModal
          visible={!!activeModalSlotKey}
          slot={selectedModalSlot}
          onClose={() => setActiveModalSlotKey(null)}
          colors={colors}
          language={language}
          onTakeNow={handleTake}
          snoozes={snoozes}
        />

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Son Kullanma Tarihi Uyarısı Modalı */}
      <ConfirmDialog
        visible={expiryModalVisible}
        title={language === 'tr' ? 'Son kullanma tarihi uyarısı' : 'Expiry date warning'}
        message={
          language === 'tr'
            ? 'Aşağıdaki ilaçların son kullanma tarihi yaklaşıyor veya dolmuş:'
            : 'The following medicines are expiring soon or have expired:'
        }
        confirmLabel={language === 'tr' ? 'Tamam' : 'OK'}
        hideCancel
        onConfirm={() => setExpiryModalVisible(false)}
        onClose={() => setExpiryModalVisible(false)}
      >
        <View style={styles.expiryMedicineList}>
          {expiringMedicines.map(medicine => {
            const expiryDate = medicine.expiryDate ? parseISO(medicine.expiryDate) : null;
            const daysLeft = expiryDate
              ? differenceInDays(startOfDay(expiryDate), startOfDay(new Date()))
              : 0;
            const isExpired = daysLeft < 0;
            const formattedDate = expiryDate
              ? format(expiryDate, 'd MMM yyyy', { locale: dateLocale })
              : '';

            return (
              <View
                key={medicine.id}
                style={[styles.expiryMedicineItem, { backgroundColor: colors.inputBackground }]}
              >
                <View
                  style={[
                    styles.expiryMedicineIcon,
                    { backgroundColor: withAlpha(medicine.color, ALPHA.fill) },
                  ]}
                >
                  <Ionicons name="medical" size={16} color={medicine.color} />
                </View>
                <View style={styles.expiryMedicineInfo}>
                  <Text
                    style={[styles.expiryMedicineName, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {medicine.name}
                  </Text>
                  <Text
                    style={[
                      styles.expiryMedicineDate,
                      { color: isExpired ? colors.error : colors.warningText },
                    ]}
                  >
                    {isExpired
                      ? language === 'tr'
                        ? `Süresi doldu (${formattedDate})`
                        : `Expired (${formattedDate})`
                      : language === 'tr'
                        ? `${daysLeft} gün kaldı (${formattedDate})`
                        : `${daysLeft} days left (${formattedDate})`}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </ConfirmDialog>

      {/* İlaç Atlama Nedeni Modalı */}
      <SkipReasonModal
        visible={skipModalVisible}
        medicineName={skipTargetReminder?.medicineName}
        onConfirm={handleConfirmSkip}
        onCancel={() => {
          setSkipModalVisible(false);
          setSkipTargetReminder(null);
        }}
      />

      {/* Acil Durum (SOS) Yardım Merkezi Modalı */}
      <EmergencySosModal
        visible={emergencyModalVisible}
        onClose={() => setEmergencyModalVisible(false)}
        userId={user?.uid}
        userName={user?.displayName || firstName || 'Hasta'}
        caregiverPhone={caregiverPhone}
        onNavigateToPharmacy={() => navigation.navigate('DutyPharmacy' as never)}
        colors={colors}
        language={language}
      />

      {/* Çoklu İlaç & Reçete AI İçe Aktarma Modalı */}
      <BatchMedicineImportModal
        visible={batchImportVisible}
        onClose={() => setBatchImportVisible(false)}
        onSuccess={() => onRefresh()}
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
  // Tablet olmayan pencerelerde (ör. yatay telefon, bölünmüş ekran) okunur genişlik.
  readableContentContainer: {
    maxWidth: layout.readableContentMaxWidth,
    width: '100%',
    alignSelf: 'center',
  },
  tabletContentContainer: {
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
  },
  tabletDashboardRow: {
    flexDirection: 'row',
    gap: 16,
    paddingHorizontal: 16,
    marginTop: 10,
    alignItems: 'flex-start',
  },
  tabletLeftColumn: {
    flex: 1.1,
  },
  tabletRightColumn: {
    flex: 0.9,
    gap: 12,
  },
  tabletCalendarCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  tabletCalendarTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 8,
    marginLeft: 4,
  },
  tabletNoMargin: {
    marginHorizontal: 0,
  },
  tabletQuickActionsCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    marginTop: 4,
  },
  tabletQuickActionsTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
    marginLeft: 2,
  },
  tabletQuickActionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tabletQuickActionButton: {
    flexGrow: 1,
    paddingHorizontal: 8,
  },
  batchImportBanner: {
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: MENU.row.sheet,
    borderRadius: MENU.radius.tile,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  batchImportTexts: {
    flex: 1,
  },
  batchImportTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '500',
  },
  batchImportSubtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  slimLowStockBanner: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: MENU.radius.tile,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    alignContent: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  slimLowStockLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  slimLowStockText: {
    fontSize: 14,
    fontWeight: '600',
    flexShrink: 1,
  },
  slimLowStockAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  slimLowStockActionText: {
    fontSize: 14,
    fontWeight: '700',
  },
  sectionHeaderRow: {
    paddingHorizontal: 16,
    marginTop: 10,
    marginBottom: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleLeft: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  sectionTitleText: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  doseSummaryText: {
    fontSize: 14,
    fontWeight: '600',
  },
  expiryMedicineList: {
    gap: 8,
    marginTop: 8,
  },
  expiryMedicineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    gap: 10,
  },
  expiryMedicineIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expiryMedicineInfo: {
    flex: 1,
  },
  expiryMedicineName: {
    fontSize: 14,
    fontWeight: '600',
  },
  expiryMedicineDate: {
    fontSize: 14,
    marginTop: 2,
  },
});
