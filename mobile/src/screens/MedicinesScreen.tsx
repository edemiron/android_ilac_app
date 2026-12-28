/**
 * MedicinesScreen — İlaçlarım Ekranı
 *
 * Design Pattern: Presenter Pattern / Declarative View
 * Tüm arama, filtreleme, çoklu seçim ve silme eylem mantıkları `useMedicinesController`
 * Presenter Hook'una devredilmiştir. Bu dosya yalnızca UI düzeni ve sekme organizasyonunu koordine eder.
 */

import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { ActionSheetMenu, type ActionSheetMenuAction } from '../components/common/ActionSheetMenu';
import { ScreenHeader } from '../components/common/ScreenHeader';
import { HeaderIconButton } from '../components/common/HeaderIconButton';
import { ClinicalButton } from '../components/common/ClinicalButton';
import { ClinicalSearchBar } from '../components/common/ClinicalSearchBar';

// Alt Bileşenler (Modular UI)
import { MedicineRow } from './MedicinesScreen/components/MedicineRow';
import { FilterChipRow } from './MedicinesScreen/components/FilterChipRow';
import { MedicineSummaryCard } from './MedicinesScreen/components/MedicineSummaryCard';
import { MedicineEmptyState } from './MedicinesScreen/components/MedicineEmptyState';
import { MedicineNoResults } from './MedicinesScreen/components/MedicineNoResults';
import { SelectionActionBar } from './MedicinesScreen/components/SelectionActionBar';

import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { useSeniorMode } from '../hooks/useSeniorMode';
import { MIN_FONT_SIZE, SENIOR_TOUCH_TARGET } from '../theme/a11y';
import { getMenuColors, MENU } from '../theme/menu';

// Presenter Hook
import { useMedicinesController } from './MedicinesScreen/hooks/useMedicinesController';

export default function MedicinesScreen() {
  const { isTablet } = useResponsiveLayout();
  const senior = useSeniorMode();
  const {
    navigation,
    colors,
    isDark,
    t,
    language,
    medicines,
    getReminderTimesForMedicine,
    toggleMedicineActive,
    deleteMedicine,
    searchQuery,
    setSearchQuery,
    filterMode,
    setFilterMode,
    clearFilters,
    activeMedicines,
    inactiveMedicines,
    isSelectionMode,
    selectedIds,
    toggleSelection,
    enterSelectionMode,
    exitSelectionMode,
    selectAll,
    deleteModalVisible,
    showDeleteModal,
    confirmDeleteSelected,
    cancelDelete,
    actionMenuVisible,
    actionMenuMedicine,
    showActionMenu,
    handleActionMenuEdit,
    handleActionMenuToggle,
    handleActionMenuDelete,
    singleDeleteVisible,
    medicineToDelete,
    confirmSingleDelete,
    cancelSingleDelete,
    closeActionMenu,
    handleAddMedicine,
    filterCounts,
    nextUpcomingTime,
  } = useMedicinesController();
  const menu = getMenuColors(colors);
  const isTr = language === 'tr';

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      {/* 1. Başlık: Çoklu Seçim Modu veya Standart Başlık */}
      {isSelectionMode ? (
        <ScreenHeader
          title={`${selectedIds.size} ${isTr ? 'seçildi' : 'selected'}`}
          rightAction={
            <View style={styles.selectionActions}>
              <ClinicalButton
                title={isTr ? 'Tümü' : 'All'}
                accessibilityLabel={isTr ? 'Tümünü seç' : 'Select all'}
                onPress={selectAll}
                variant="secondary"
                size="sm"
              />
              <ClinicalButton
                title={isTr ? 'Vazgeç' : 'Cancel'}
                onPress={exitSelectionMode}
                variant="secondary"
                size="sm"
              />
            </View>
          }
        />
      ) : (
        <ScreenHeader
          title={isTr ? 'İlaçlarım' : 'My Medicines'}
          subtitle={
            isTr ? `${medicines.length} kayıtlı ilaç` : `${medicines.length} registered medicines`
          }
          rightAction={
            <HeaderIconButton
              icon="add"
              onPress={handleAddMedicine}
              accessibilityLabel={isTr ? 'İlaç ekle' : 'Add medicine'}
              style={senior ? styles.headerAddSenior : undefined}
            />
          }
        />
      )}

      {/* 2. Klinik Arama Çubuğu */}
      <View style={[styles.searchWrapper, isTablet && styles.tabletContainer]}>
        <ClinicalSearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={language === 'tr' ? 'İlaç veya etken madde ara...' : 'Search medicines...'}
          onClear={() => setSearchQuery('')}
        />
      </View>

      {/* 3. Filtre Çipleri (Tümü, Aktif, Pasif, Stok Az) */}
      <FilterChipRow
        filterMode={filterMode}
        onSelectFilter={setFilterMode}
        language={language}
        counts={filterCounts}
      />

      {/* 4. İlaç Listesi ve Boş Durum */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, isTablet && styles.tabletScrollContent]}
        showsVerticalScrollIndicator={false}
        // Arama klavyesi açıkken listeye ilk dokunuş yutulmasın.
        keyboardShouldPersistTaps="handled"
      >
        {/* 4A. Hero Sağlık & İlaç Özeti Kartı */}
        {medicines.length > 0 && !isSelectionMode && !searchQuery.trim() && (
          <MedicineSummaryCard
            totalCount={filterCounts.all}
            activeCount={filterCounts.active}
            lowStockCount={filterCounts.lowStock}
            nextUpcomingTime={nextUpcomingTime}
            onAddMedicine={handleAddMedicine}
            colors={colors}
            isDark={isDark}
            language={language}
          />
        )}

        {medicines.length === 0 ? (
          <MedicineEmptyState
            onAddMedicine={handleAddMedicine}
            colors={colors}
            isDark={isDark}
            language={language}
          />
        ) : (
          <>
            {activeMedicines.length + inactiveMedicines.length === 0 && (
              <MedicineNoResults
                filterMode={filterMode}
                searchQuery={searchQuery}
                onShowAll={clearFilters}
                colors={colors}
                language={language}
              />
            )}

            {activeMedicines.length > 0 && (
              <View style={styles.sectionContainer}>
                <Text
                  style={[styles.sectionTitle, { color: menu.secondaryText }]}
                  accessibilityRole="header"
                >
                  {isTr ? 'Aktif tedaviler' : 'Active treatments'} ({activeMedicines.length})
                </Text>
                <View style={isTablet ? styles.tabletGridContainer : undefined}>
                  {activeMedicines.map(medicine => {
                    const times = getReminderTimesForMedicine(medicine.id).map(rt => rt.time);
                    return (
                      <View key={medicine.id} style={isTablet ? styles.tabletGridItem : undefined}>
                        <MedicineRow
                          medicine={medicine}
                          times={times}
                          onPress={() =>
                            navigation.navigate('AddMedicine', { medicineId: medicine.id })
                          }
                          onToggleActive={() => toggleMedicineActive(medicine.id)}
                          onDelete={() => deleteMedicine(medicine.id)}
                          onShowActionMenu={showActionMenu}
                          colors={colors}
                          isDark={isDark}
                          t={t}
                          language={language}
                          isSelectionMode={isSelectionMode}
                          isSelected={selectedIds.has(medicine.id)}
                          onSelect={() => toggleSelection(medicine.id)}
                          onLongPressSelect={
                            !isSelectionMode ? () => enterSelectionMode(medicine.id) : undefined
                          }
                          style={isTablet ? styles.tabletMedicineCard : undefined}
                        />
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {inactiveMedicines.length > 0 && (
              <View style={styles.sectionContainer}>
                <Text
                  style={[styles.sectionTitle, { color: menu.secondaryText }]}
                  accessibilityRole="header"
                >
                  {isTr ? 'Duraklatılan ilaçlar' : 'Paused medicines'} ({inactiveMedicines.length})
                </Text>
                <View style={isTablet ? styles.tabletGridContainer : undefined}>
                  {inactiveMedicines.map(medicine => {
                    const times = getReminderTimesForMedicine(medicine.id).map(rt => rt.time);
                    return (
                      <View key={medicine.id} style={isTablet ? styles.tabletGridItem : undefined}>
                        <MedicineRow
                          medicine={medicine}
                          times={times}
                          onPress={() =>
                            navigation.navigate('AddMedicine', { medicineId: medicine.id })
                          }
                          onToggleActive={() => toggleMedicineActive(medicine.id)}
                          onDelete={() => deleteMedicine(medicine.id)}
                          onShowActionMenu={showActionMenu}
                          colors={colors}
                          isDark={isDark}
                          t={t}
                          language={language}
                          isSelectionMode={isSelectionMode}
                          isSelected={selectedIds.has(medicine.id)}
                          onSelect={() => toggleSelection(medicine.id)}
                          onLongPressSelect={
                            !isSelectionMode ? () => enterSelectionMode(medicine.id) : undefined
                          }
                          style={isTablet ? styles.tabletMedicineCard : undefined}
                        />
                      </View>
                    );
                  })}
                </View>
              </View>
            )}
          </>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* 5. Çoklu Seçim Eylem Çubuğu */}
      {isSelectionMode && (
        <SelectionActionBar
          selectedCount={selectedIds.size}
          onDeleteSelected={showDeleteModal}
          colors={colors}
          language={language}
        />
      )}

      {/* 6. Toplu Silme Onay Modalı */}
      <ConfirmDialog
        visible={deleteModalVisible}
        title={isTr ? 'Toplu silme' : 'Delete selected'}
        message={
          language === 'tr'
            ? `${selectedIds.size} ilacı silmek istediğinize emin misiniz?`
            : `Are you sure you want to delete ${selectedIds.size} medicine(s)?`
        }
        confirmLabel={language === 'tr' ? 'Sil' : 'Delete'}
        cancelLabel={isTr ? 'Vazgeç' : 'Cancel'}
        destructive
        onConfirm={confirmDeleteSelected}
        onClose={cancelDelete}
      >
        <View style={styles.modalMedicineList}>
          {Array.from(selectedIds)
            .slice(0, 3)
            .map(id => {
              const medicine = medicines.find(m => m.id === id);
              if (!medicine) return null;
              return (
                <View key={id} style={styles.modalMedicineItem}>
                  <View
                    style={[styles.modalMedicineIcon, { backgroundColor: medicine.color + '20' }]}
                  >
                    <Ionicons name="medical" size={16} color={medicine.color} />
                  </View>
                  <Text
                    style={[styles.modalMedicineName, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {medicine.name}
                  </Text>
                </View>
              );
            })}
          {selectedIds.size > 3 && (
            <Text style={[styles.modalMoreText, { color: colors.textMuted }]}>
              {language === 'tr'
                ? `+${selectedIds.size - 3} ilaç daha`
                : `+${selectedIds.size - 3} more`}
            </Text>
          )}
        </View>
      </ConfirmDialog>

      {/* 7. Tekil İlaç Eylem Menüsü (Modern Bottom Sheet) */}
      <ActionSheetMenu
        visible={actionMenuVisible}
        title={actionMenuMedicine?.name}
        message={
          actionMenuMedicine
            ? `${actionMenuMedicine.dosage ? `${actionMenuMedicine.dosage} • ` : ''}${language === 'tr' ? `Günde ${actionMenuMedicine.frequency} kez` : `${actionMenuMedicine.frequency}x daily`}`
            : undefined
        }
        actions={
          [
            {
              key: 'edit',
              label: isTr ? 'Düzenle' : 'Edit',
              icon: 'create-outline',
              onPress: handleActionMenuEdit,
            },
            {
              key: 'toggle',
              label: actionMenuMedicine?.isActive
                ? isTr
                  ? 'Tedaviyi duraklat'
                  : 'Pause treatment'
                : isTr
                  ? 'Tedaviye devam et'
                  : 'Resume treatment',
              description: actionMenuMedicine?.isActive
                ? isTr
                  ? 'Alarmlar durur, kayıtlar kalır'
                  : 'Alarms stop, records stay'
                : isTr
                  ? 'Alarmlar yeniden çalar'
                  : 'Alarms ring again',
              icon: actionMenuMedicine?.isActive ? 'pause-circle-outline' : 'play-circle-outline',
              onPress: handleActionMenuToggle,
            },
            {
              key: 'delete',
              label: isTr ? 'İlacı sil' : 'Delete medicine',
              description: isTr ? 'Önce onay istenir' : 'You are asked to confirm first',
              icon: 'trash-outline',
              destructive: true,
              onPress: handleActionMenuDelete,
            },
          ] satisfies ActionSheetMenuAction[]
        }
        cancelLabel={isTr ? 'Vazgeç' : 'Cancel'}
        onClose={closeActionMenu}
      />

      {/* 8. Tekil İlaç Klinik Silme Onayı Pop-up'ı */}
      <ConfirmDialog
        visible={singleDeleteVisible}
        title={isTr ? 'İlacı silmek istiyor musunuz?' : 'Delete medicine?'}
        message={
          language === 'tr'
            ? `"${medicineToDelete?.name || ''}" ilacını silmek istediğinize emin misiniz?`
            : `Are you sure you want to delete "${medicineToDelete?.name || ''}"?`
        }
        confirmLabel={isTr ? 'Evet, ilacı sil' : 'Delete medicine'}
        cancelLabel={isTr ? 'Vazgeç' : 'Cancel'}
        destructive
        onConfirm={confirmSingleDelete}
        onClose={cancelSingleDelete}
      >
        {medicineToDelete && (
          <View style={[styles.singleDeleteCard, { backgroundColor: menu.tray }]}>
            <View
              style={[
                styles.modalMedicineIcon,
                { backgroundColor: (medicineToDelete.color || colors.primary) + '25' },
              ]}
            >
              <Ionicons name="medical" size={18} color={medicineToDelete.color || colors.primary} />
            </View>
            <View style={styles.singleDeleteInfo}>
              <Text style={[styles.singleDeleteTitle, { color: colors.text }]} numberOfLines={1}>
                {medicineToDelete.name}
              </Text>
              <Text style={[styles.singleDeleteSubtitle, { color: colors.textMuted }]}>
                {medicineToDelete.dosage ? `${medicineToDelete.dosage} • ` : ''}
                {language === 'tr'
                  ? `Günde ${medicineToDelete.frequency} kez`
                  : `${medicineToDelete.frequency} times a day`}
              </Text>
            </View>
          </View>
        )}
        <View style={[styles.deleteWarningBox, { borderColor: menu.danger }]}>
          <Ionicons name="warning" size={16} color={menu.danger} />
          <Text style={[styles.deleteWarningText, { color: menu.danger }]}>
            {isTr
              ? 'Bu ilaca ait tüm alarmlar, hatırlatıcılar ve geçmiş kullanım kayıtları kalıcı olarak silinecektir.'
              : 'All alarms, reminders, and historical logs for this medicine will be permanently deleted.'}
          </Text>
        </View>
      </ConfirmDialog>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerAddSenior: {
    width: SENIOR_TOUCH_TARGET,
    height: SENIOR_TOUCH_TARGET,
  },
  selectionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchWrapper: {
    paddingHorizontal: 16,
    marginTop: 4,
    marginBottom: 10,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  tabletContainer: {
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
  },
  tabletScrollContent: {
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
  },
  tabletGridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  tabletGridItem: {
    width: '49%',
  },
  tabletMedicineCard: {
    marginHorizontal: 0,
    marginVertical: 6,
    flex: 1,
  },
  sectionContainer: {
    marginTop: 10,
    marginBottom: 4,
  },
  sectionTitle: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
  },
  modalMedicineList: {
    width: '100%',
    marginBottom: 20,
    gap: 8,
  },
  modalMedicineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  modalMedicineIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalMedicineName: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  modalMoreText: {
    fontSize: MIN_FONT_SIZE,
    fontStyle: 'italic',
    marginTop: 4,
    paddingLeft: 42,
  },
  singleDeleteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: MENU.radius.action,
    marginBottom: 12,
    width: '100%',
  },
  singleDeleteInfo: {
    flex: 1,
  },
  singleDeleteTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  singleDeleteSubtitle: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 2,
  },
  deleteWarningBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
    width: '100%',
  },
  deleteWarningText: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    flex: 1,
    fontWeight: '500',
  },
});
