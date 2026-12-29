/**
 * İlaçlarım: kayıtlı ilaçların listesi ("Kutu" tasarımı, docs/design/yeniden-tasarim).
 *
 * Durum ve eylemler `useMedicinesController`da, metinler `MedicinesScreen/copy.ts`dedir.
 */
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionSheetMenu } from '../components/common/ActionSheetMenu';
import { ClinicalButton } from '../components/common/ClinicalButton';
import { ClinicalSearchBar } from '../components/common/ClinicalSearchBar';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { PillGlyph } from '../components/common/PillGlyph';
import { ScreenHeader } from '../components/common/ScreenHeader';
import { useTheme } from '../contexts/ThemeContext';
import { useSeniorMode } from '../hooks/useSeniorMode';
import { getMenuColors, MENU } from '../theme/menu';
import { pillboxType } from '../theme/pillboxType';
import { layout } from '../theme/tokens';
import type { Medicine } from '../types';
import { FilterChipRow } from './MedicinesScreen/components/FilterChipRow';
import { MedicineEmptyState } from './MedicinesScreen/components/MedicineEmptyState';
import { MedicineGroup } from './MedicinesScreen/components/MedicineGroup';
import { SelectionActionBar } from './MedicinesScreen/components/SelectionActionBar';
import { decodeDosage } from './MedicinesScreen/helpers';
import { useMedicinesController } from './MedicinesScreen/hooks/useMedicinesController';

export default function MedicinesScreen() {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const senior = useSeniorMode();
  const list = useMedicinesController();
  const { copy, groups, selected, isSelecting, menuMedicine, deleteTargets } = list;
  const hasMedicines = list.medicines.length > 0;

  const rowProps = {
    timesOf: list.timesOf,
    searchQuery: list.searchQuery,
    copy,
    senior,
    selectedIds: isSelecting ? new Set(selected.map(({ id }) => id)) : null,
    onPress: isSelecting ? list.toggleSelected : list.editMedicine,
    onLongPress: list.startSelecting,
    onOptions: list.openMenu,
  };

  const menuActions = (medicine: Medicine) => [
    {
      key: 'edit',
      label: copy.edit,
      description: copy.editDetail,
      icon: 'create-outline',
      onPress: () => list.editMedicine(medicine),
    },
    {
      key: 'toggle',
      label: medicine.isActive ? copy.pause : copy.resume,
      description: medicine.isActive ? copy.pauseDetail : copy.resumeDetail,
      icon: medicine.isActive ? 'pause-circle-outline' : 'play-circle-outline',
      onPress: () => list.toggleActive(medicine),
    },
    {
      key: 'delete',
      label: copy.remove,
      description: copy.removeDetail,
      icon: 'trash-outline',
      destructive: true,
      onPress: () => list.askDelete([medicine]),
    },
  ];

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        // Arama klavyesi açıkken listeye ilk dokunuş yutulmasın.
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader
          title={isSelecting ? copy.selected(selected.length) : copy.title}
          subtitle={hasMedicines ? copy.registered(list.medicines.length) : undefined}
          rightAction={
            hasMedicines && (
              <ClinicalButton
                title={
                  !isSelecting
                    ? copy.select
                    : list.allSelected
                      ? copy.clearSelection
                      : copy.selectAll
                }
                accessibilityLabel={isSelecting ? undefined : copy.selectLabel}
                onPress={isSelecting ? list.toggleSelectAll : () => list.startSelecting()}
                variant="secondary"
                size="sm"
              />
            )
          }
          style={styles.header}
        />

        {hasMedicines && (
          <View style={styles.tools}>
            <ClinicalSearchBar
              value={list.searchQuery}
              onChangeText={list.setSearchQuery}
              placeholder={copy.search}
              accessibilityLabel={copy.searchLabel}
              clearLabel={copy.clearSearch}
              senior={senior}
            />
            <FilterChipRow
              filterMode={list.filterMode}
              counts={list.counts}
              copy={copy}
              onToggle={list.toggleFilter}
            />
          </View>
        )}

        {groups.map(({ title, medicines }) => (
          <MedicineGroup
            key={title}
            {...rowProps}
            title={groups.length > 1 ? title : undefined}
            medicines={medicines}
          />
        ))}
        {groups.length === 0 && (
          <MedicineEmptyState
            hasMedicines={hasMedicines}
            filterMode={list.filterMode}
            searchQuery={list.searchQuery}
            copy={copy}
            senior={senior}
            onAddMedicine={list.addMedicine}
            onShowAll={list.showAll}
          />
        )}
      </ScrollView>

      {isSelecting && (
        <SelectionActionBar
          selectedCount={selected.length}
          copy={copy}
          onCancel={list.stopSelecting}
          onDelete={() => list.askDelete(selected)}
        />
      )}

      <ActionSheetMenu
        visible={menuMedicine !== null}
        title={menuMedicine?.name}
        message={
          menuMedicine
            ? [decodeDosage(menuMedicine.dosage), copy.times(list.timesOf(menuMedicine.id))]
                .filter(Boolean)
                .join(', ')
            : undefined
        }
        actions={menuMedicine ? menuActions(menuMedicine) : []}
        cancelLabel={copy.cancel}
        onClose={list.closeMenu}
      />

      <ConfirmDialog
        visible={deleteTargets.length > 0}
        title={copy.deleteTitle(deleteTargets.map(({ name }) => name))}
        message={copy.deleteText}
        confirmLabel={copy.deleteConfirm(deleteTargets.length)}
        cancelLabel={copy.cancel}
        destructive
        onConfirm={list.confirmDelete}
        onClose={list.cancelDelete}
      >
        <View style={[styles.targets, { backgroundColor: menu.tray }]}>
          {deleteTargets.map(medicine => (
            <View key={medicine.id} style={styles.target}>
              <PillGlyph medicine={medicine} size={32} />
              <Text style={[pillboxType(16, senior), styles.targetName, { color: menu.label }]}>
                {[medicine.name, decodeDosage(medicine.dosage)].filter(Boolean).join(', ')}
              </Text>
            </View>
          ))}
        </View>
      </ConfirmDialog>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    gap: 12,
    width: '100%',
    maxWidth: layout.readableContentMaxWidth,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  header: {
    paddingHorizontal: 4,
    paddingBottom: 0,
  },
  tools: {
    gap: 12,
  },
  targets: {
    gap: 8,
    marginTop: 8,
    padding: 12,
    borderRadius: MENU.radius.action,
  },
  target: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  targetName: {
    flex: 1,
    fontWeight: '600',
  },
});
