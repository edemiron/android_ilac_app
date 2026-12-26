/**
 * DutyPharmacyScreen — Nöbetçi Eczaneler & Reçete Takip Ekranı
 *
 * Design Pattern: Presenter Pattern / Declarative View
 * - 🏥 GPS Konum Bazlı En Yakından Uzağa Sıralı Nöbetçi Eczaneler
 * - 📞 Tek Dokunuşla Doğrudan Telefon Araması
 * - 🗺️ Google Maps & Apple Maps Canlı Turn-by-Turn Rota Navigasyonu
 * - 📋 Reçete & E-Reçete Takibi, Bitiş Hatırlatmaları ve Eczane Köprüsü
 */

import React from 'react';
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';

// Alt Bileşenler (Modular UI)
import { DutyPharmacyCard } from './DutyPharmacyScreen/components/DutyPharmacyCard';
import { GpsStatusBanner } from './DutyPharmacyScreen/components/GpsStatusBanner';
import { CitySelectorBar } from './DutyPharmacyScreen/components/CitySelectorBar';
import { PharmacySearchBar } from './DutyPharmacyScreen/components/PharmacySearchBar';
import { PrescriptionCard } from './DutyPharmacyScreen/components/PrescriptionCard';
import { AddPrescriptionModal } from './DutyPharmacyScreen/components/AddPrescriptionModal';
import { ClinicalButton } from '../components/common/ClinicalButton';
import { HeaderIconButton } from '../components/common/HeaderIconButton';
import { ScreenHeader } from '../components/common/ScreenHeader';
import { SegmentTabs } from '../components/common/SegmentTabs';

import { MIN_FONT_SIZE } from '../theme/a11y';
import { getMenuColors, MENU } from '../theme/menu';

// Presenter Hook
import { useDutyPharmacyController } from './DutyPharmacyScreen/hooks/useDutyPharmacyController';

export default function DutyPharmacyScreen() {
  const {
    navigation,
    colors,
    isDark,
    isTr,
    activeTab,
    setActiveTab,
    selectedCity,
    setSelectedCity,
    searchQuery,
    setSearchQuery,
    pharmacies,
    userLocation,
    loading,
    locating,
    detectedLocationName,
    handleLocationRefresh,
    handleCallPharmacy,
    handleOpenMap,
    handleOpenDutySearch,
    popularCities,
    // Reçete Alanları
    prescriptions,
    allMedicines,
    isPrescriptionModalVisible,
    setIsPrescriptionModalVisible,
    editingPrescription,
    handleOpenNewPrescription,
    handleOpenEditPrescription,
    handleSavePrescription,
    handleDeletePrescription,
    handlePrescriptionFindPharmacy,
  } = useDutyPharmacyController();
  const menu = getMenuColors(colors);

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      {/* 1. Başlık: geri + sekmeye göre konum yenile / yeni reçete */}
      <ScreenHeader
        title={
          activeTab === 'pharmacies'
            ? isTr
              ? 'Nöbetçi eczaneler'
              : 'Duty pharmacies'
            : isTr
              ? 'Reçetelerim ve yenileme'
              : 'My prescriptions'
        }
        showBack
        onBack={() => navigation.goBack()}
        backLabel={isTr ? 'Geri' : 'Back'}
        rightAction={
          activeTab === 'pharmacies' ? (
            <HeaderIconButton
              icon={userLocation ? 'locate' : 'location-outline'}
              onPress={handleLocationRefresh}
              loading={locating}
              accessibilityLabel={isTr ? 'Konumu yenile' : 'Refresh location'}
            />
          ) : (
            <HeaderIconButton
              icon="add"
              onPress={handleOpenNewPrescription}
              accessibilityLabel={isTr ? 'Yeni reçete ekle' : 'Add prescription'}
            />
          )
        }
      />

      {/* 2. Görünüm seçici: Eczaneler / Reçetelerim */}
      <View style={styles.tabSwitcherWrapper}>
        <SegmentTabs<'pharmacies' | 'prescriptions'>
          items={[
            {
              key: 'pharmacies',
              label: isTr ? 'Nöbetçi eczaneler' : 'Duty pharmacies',
              icon: 'location',
            },
            {
              key: 'prescriptions',
              label: isTr ? 'Reçetelerim' : 'Prescriptions',
              icon: 'receipt',
            },
          ]}
          value={activeTab}
          onChange={setActiveTab}
        />
      </View>

      {/* TAB 1: NÖBETÇİ ECZANELER */}
      {activeTab === 'pharmacies' ? (
        <>
          {/* GPS Durum Banner'ı */}
          <GpsStatusBanner
            userLocation={userLocation}
            detectedLocationName={detectedLocationName}
            onRefreshLocation={handleLocationRefresh}
            isTr={isTr}
          />

          {/* Arama Çubuğu */}
          <PharmacySearchBar
            searchQuery={searchQuery}
            onChangeSearchQuery={setSearchQuery}
            colors={colors}
            isDark={isDark}
            isTr={isTr}
          />

          {/* Şehir Seçici Çipleri */}
          <CitySelectorBar
            selectedCity={selectedCity}
            onSelectCity={setSelectedCity}
            cities={popularCities}
          />

          {/* Eczane Listesi & Boş Durum */}
          {loading ? (
            <View style={styles.centerContainer}>
              <ActivityIndicator color={colors.primary} size="large" />
            </View>
          ) : (
            <FlatList
              data={pharmacies}
              keyExtractor={item => item.id}
              renderItem={({ item }) => (
                <DutyPharmacyCard
                  item={item}
                  onCall={handleCallPharmacy}
                  onOpenMap={handleOpenMap}
                  colors={colors}
                  isDark={isDark}
                  isTr={isTr}
                />
              )}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <View style={styles.centerContainer}>
                  <Ionicons
                    name="medkit-outline"
                    size={40}
                    color={colors.textSecondary}
                    style={styles.emptyIcon}
                  />
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>
                    {isTr
                      ? 'Güncel nöbetçi eczane listesi uygulamada yok'
                      : 'No live duty pharmacy list in the app'}
                  </Text>
                  <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                    {isTr
                      ? 'Nöbet listesi her gün değişir. Yanlış bir eczaneye yönlendirmemek için doğrulanmış bir kaynak bağlanana kadar burada liste göstermiyoruz. Güncel nöbetçi eczaneleri haritada arayabilirsiniz.'
                      : 'Duty rosters change daily. To avoid sending you to the wrong pharmacy we do not show a list until a verified source is connected. You can search for pharmacies on duty in your maps app.'}
                  </Text>
                  <ClinicalButton
                    title={isTr ? 'Haritada nöbetçi eczane ara' : 'Search duty pharmacies in maps'}
                    onPress={handleOpenDutySearch}
                  />
                </View>
              }
            />
          )}
        </>
      ) : (
        /* TAB 2: REÇETELERİM & İLAÇ YENİLEME */
        <View style={{ flex: 1 }}>
          <FlatList
            data={prescriptions}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <PrescriptionCard
                item={item}
                allMedicines={allMedicines}
                onFindPharmacy={() => handlePrescriptionFindPharmacy(item)}
                onEdit={handleOpenEditPrescription}
                onDelete={handleDeletePrescription}
                colors={colors}
                isTr={isTr}
              />
            )}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={
              <View style={[styles.prescriptionIntroBanner, { backgroundColor: menu.tray }]}>
                <Ionicons name="information-circle" size={MENU.icon.row} color={menu.icon} />
                <Text style={[styles.prescriptionIntroText, { color: colors.text }]}>
                  {isTr
                    ? 'Reçetelerinizi kaydedin, bitiş tarihinden önce bildirim alın ve tek tıkla en yakın nöbetçi eczaneden temin edin.'
                    : 'Track your prescriptions, get refill reminders before expiry, and easily find duty pharmacies.'}
                </Text>
              </View>
            }
            ListEmptyComponent={
              <View style={styles.centerContainer}>
                <Ionicons
                  name="document-text-outline"
                  size={40}
                  color={colors.textSecondary}
                  style={styles.emptyIcon}
                />
                <Text style={[styles.emptyTitle, { color: colors.text }]}>
                  {isTr ? 'Henüz kayıtlı reçete yok' : 'No prescriptions yet'}
                </Text>
                <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                  {isTr
                    ? 'E-Reçete kodunuzu veya doktor raporunuzu ekleyerek bitiş tarihini takip edebilirsiniz.'
                    : 'Add your prescription code or medical report to track refill dates.'}
                </Text>
                <ClinicalButton
                  title={isTr ? 'İlk reçetenizi ekleyin' : 'Add first prescription'}
                  onPress={handleOpenNewPrescription}
                  icon="add-circle"
                />
              </View>
            }
          />
        </View>
      )}

      {/* 3. Reçete Ekleme / Düzenleme Modalı */}
      <AddPrescriptionModal
        visible={isPrescriptionModalVisible}
        onClose={() => setIsPrescriptionModalVisible(false)}
        onSave={handleSavePrescription}
        editingPrescription={editingPrescription}
        allMedicines={allMedicines}
        colors={colors}
        isTr={isTr}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  // Konum yenilenirken düğmenin yerini aynı ölçüde bir ilerleme göstergesi tutar.
  tabSwitcherWrapper: {
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 14,
  },
  centerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyIcon: {
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptyText: {
    fontSize: MIN_FONT_SIZE,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 16,
  },
  prescriptionIntroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: MENU.radius.action,
    gap: 10,
    marginBottom: 14,
  },
  prescriptionIntroText: {
    flex: 1,
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
});
