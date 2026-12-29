import { useCallback, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, BackHandler } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useLanguage } from '../../../contexts/LanguageContext';
import { filterLowStockMedicines } from '../../../stores/helpers/dateTime';
import { useMedicineStore } from '../../../stores/medicineStore';
import type { Medicine, RootStackParamList } from '../../../types';
import { hasTreatmentEnded } from '../../../utils/timeCalculator';
import { getMedicinesCopy } from '../copy';
import { matchesMedicineSearch } from '../helpers';
import type { FilterMode } from '../types';

/** Bitiş tarihi geçen ilacın alarmı çalmaz; "devam eden" sayılmaz. */
const isOngoing = (medicine: Medicine) => medicine.isActive && !hasTreatmentEnded(medicine);

/** Yazarken her harfte değil, durunca söylensin. */
const RESULT_ANNOUNCE_DELAY_MS = 800;

const announce = (message: string) => AccessibilityInfo.announceForAccessibility(message);

type NavigationProp = NativeStackNavigationProp<RootStackParamList>;

/** İlaçlarım ekranının durumu: arama, süzgeç, çoklu seçim, duraklatma ve silme. */
export function useMedicinesController() {
  const navigation = useNavigation<NavigationProp>();
  const { language } = useLanguage();
  const copy = useMemo(() => getMedicinesCopy(language), [language]);
  const { medicines, getReminderTimesForMedicine, toggleMedicineActive, deleteMedicine } =
    useMedicineStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  /** Seçim modu kapalıysa `null`. */
  const [rawSelectedIds, setRawSelectedIds] = useState<ReadonlySet<string> | null>(null);
  // Yalnız kimlik tutulur: pencere açıkken eşitleme ilacı değiştirir ya da silerse eskisi kalmasın.
  const [menuId, setMenuId] = useState<string | null>(null);
  const [deleteIds, setDeleteIds] = useState<string[]>([]);
  const menuMedicine = medicines.find(({ id }) => id === menuId) ?? null;
  const deleteTargets = medicines.filter(({ id }) => deleteIds.includes(id));

  const visible = useMemo(() => {
    const byFilter: Record<FilterMode, () => Medicine[]> = {
      all: () => medicines,
      active: () => medicines.filter(isOngoing),
      inactive: () => medicines.filter(m => !m.isActive),
      lowStock: () => filterLowStockMedicines(medicines),
    };
    return byFilter[filterMode]().filter(m => matchesMedicineSearch(m, searchQuery));
  }, [medicines, filterMode, searchQuery]);

  const counts = useMemo(
    () => ({
      active: medicines.filter(isOngoing).length,
      inactive: medicines.filter(m => !m.isActive).length,
      lowStock: filterLowStockMedicines(medicines).length,
    }),
    [medicines]
  );
  const groups = [
    { title: copy.filters.active, medicines: visible.filter(isOngoing) },
    { title: copy.endedGroup, medicines: visible.filter(m => m.isActive && !isOngoing(m)) },
    { title: copy.filters.inactive, medicines: visible.filter(m => !m.isActive) },
  ].filter(group => group.medicines.length > 0);

  const isFiltered = searchQuery.trim() !== '' || filterMode !== 'all';
  const resultCount = visible.length;
  useEffect(() => {
    if (!isFiltered) return undefined;
    const timer = setTimeout(
      () => announce(copy.announceResults(resultCount)),
      RESULT_ANNOUNCE_DELAY_MS
    );
    return () => clearTimeout(timer);
  }, [isFiltered, searchQuery, filterMode, resultCount, copy]);

  // Seçim yalnız ekranda görünen ilaçları kapsar: süzgeç ya da arama değişince gizlenen
  // ilaç sayaca, onay penceresine ve toplu silmeye girmez.
  const selected = useMemo(
    () => visible.filter(medicine => rawSelectedIds?.has(medicine.id)),
    [visible, rawSelectedIds]
  );
  const isSelecting = rawSelectedIds !== null && medicines.length > 0;
  const allSelected = visible.length > 0 && selected.length === visible.length;

  // Görünen başlık ve düğmeler değişir, ama TalkBack bunu kendiliğinden söylemez.
  const startSelecting = (first?: Medicine) => {
    setRawSelectedIds(new Set(first ? [first.id] : []));
    announce(copy.selected(first ? 1 : 0));
  };
  const stopSelecting = useCallback(() => {
    setRawSelectedIds(null);
    announce(copy.announceSelectionClosed);
  }, [copy]);
  const toggleSelectAll = () => {
    const shown = allSelected ? [] : visible.map(({ id }) => id);
    setRawSelectedIds(current => new Set(allSelected ? [] : [...(current ?? []), ...shown]));
    announce(copy.selected(shown.length));
  };
  const toggleSelected = ({ id }: Medicine) =>
    setRawSelectedIds(current => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  // Ekrandan çıkınca (sekme değişince ya da alarm açılınca) seçim ve açık pencere kalmasın.
  useFocusEffect(
    useCallback(
      () => () => {
        setRawSelectedIds(null);
        setMenuId(null);
        setDeleteIds([]);
      },
      []
    )
  );

  // Geri tuşu önce seçimi kapatır.
  useFocusEffect(
    useCallback(() => {
      if (!isSelecting) return undefined;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        stopSelecting();
        return true;
      });
      return () => subscription.remove();
    }, [isSelecting, stopSelecting])
  );

  const editMedicine = ({ id }: Medicine) => navigation.navigate('AddMedicine', { medicineId: id });

  const toggleActive = (medicine: Medicine) => {
    void toggleMedicineActive(medicine.id);
    announce(copy.announceToggled(medicine.name, !medicine.isActive));
  };

  const confirmDelete = () => {
    deleteTargets.forEach(({ id }) => void deleteMedicine(id));
    // Sonuç listede görünüyor; pencere açık kalırsa sıradaki alarmın düğmelerini örterdi.
    announce(copy.announceDeleted(deleteTargets.map(({ name }) => name)));
    setDeleteIds([]);
    setRawSelectedIds(null);
  };

  return {
    copy,
    medicines,
    groups,
    counts,
    timesOf: (medicineId: string) => getReminderTimesForMedicine(medicineId).map(rt => rt.time),

    searchQuery,
    setSearchQuery,
    filterMode,
    toggleFilter: (filter: FilterMode) =>
      setFilterMode(current => (current === filter ? 'all' : filter)),
    showAll: () => {
      setSearchQuery('');
      setFilterMode('all');
    },

    isSelecting,
    selected,
    allSelected,
    startSelecting,
    stopSelecting,
    toggleSelected,
    toggleSelectAll,

    menuMedicine,
    openMenu: ({ id }: Medicine) => setMenuId(id),
    closeMenu: () => setMenuId(null),
    addMedicine: () => navigation.navigate('AddMedicine', {}),
    editMedicine,
    toggleActive,

    deleteTargets,
    askDelete: (targets: Medicine[]) => setDeleteIds(targets.map(({ id }) => id)),
    cancelDelete: () => setDeleteIds([]),
    confirmDelete,
  };
}
