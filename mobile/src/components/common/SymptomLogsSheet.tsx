/**
 * SymptomLogsSheet — kayıtlı ölçüm ve belirtilerin listesi; yanlış kayıt buradan silinir.
 *
 * Kayıtlar yalnız telefonda durur, silinen geri gelmez; bu yüzden her silme onay ister.
 */

import { AccessibilityInfo, FlatList, StyleSheet, Text, View } from 'react-native';
import { useAlert } from '../../contexts/AlertContext';
import type { ThemeColors } from '../../contexts/ThemeContext';
import { useSymptomStore, type SymptomLog } from '../../stores/symptomStore';
import { MIN_FONT_SIZE } from '../../theme/a11y';
import { getMenuColors } from '../../theme/menu';
import { spacing } from '../../theme/tokens';
import {
  formatSymptomDate,
  formatSymptomValue,
  SYMPTOM_LABELS,
} from '../../utils/symptomLogDisplay';
import { HeaderIconButton } from './HeaderIconButton';
import { ModalSheet } from './ModalSheet';

interface SymptomLogsSheetProps {
  onClose: () => void;
  colors: ThemeColors;
  language: 'tr' | 'en';
}

export function SymptomLogsSheet({ onClose, colors, language }: SymptomLogsSheetProps) {
  const logs = useSymptomStore(s => s.logs);
  const deleteSymptomLog = useSymptomStore(s => s.deleteSymptomLog);
  const { showConfirm } = useAlert();

  const menu = getMenuColors(colors);
  const isTr = language === 'tr';

  const confirmDelete = (log: SymptomLog, summary: string) => {
    showConfirm(
      isTr ? 'Kayıt silinsin mi?' : 'Delete this record?',
      `${summary}\n\n${
        isTr
          ? 'Ortalamalardan ve hekim raporundan çıkar. Geri alınamaz.'
          : 'It will be removed from the averages and the doctor report. This cannot be undone.'
      }`,
      () => {
        deleteSymptomLog(log.id);
        AccessibilityInfo.announceForAccessibility(isTr ? 'Kayıt silindi.' : 'Record deleted.');
      },
      {
        confirmText: isTr ? 'Sil' : 'Delete',
        cancelText: isTr ? 'Vazgeç' : 'Cancel',
        destructive: true,
      }
    );
  };

  const renderLog = ({ item: log }: { item: SymptomLog }) => {
    const label = SYMPTOM_LABELS[log.type][language];
    const value = formatSymptomValue(log, language);
    const date = formatSymptomDate(log, language);
    const summary = `${label}, ${value}, ${date}`;

    return (
      <View style={[styles.row, { borderBottomColor: menu.hairline }]}>
        <View style={styles.rowText} accessible>
          <Text style={[styles.label, { color: menu.secondaryText }]}>{label}</Text>
          <Text style={[styles.value, { color: menu.label }]}>{value}</Text>
          <Text style={[styles.detail, { color: menu.secondaryText }]}>{date}</Text>
          {log.medicineName ? (
            <Text style={[styles.detail, { color: menu.secondaryText }]}>{log.medicineName}</Text>
          ) : null}
          {log.notes ? (
            <Text style={[styles.detail, { color: menu.label }]}>{log.notes}</Text>
          ) : null}
        </View>
        <HeaderIconButton
          icon="trash-outline"
          tone="danger"
          onPress={() => confirmDelete(log, summary)}
          accessibilityLabel={`${isTr ? 'Sil' : 'Delete'}: ${summary}`}
        />
      </View>
    );
  };

  return (
    <ModalSheet
      visible
      title={isTr ? 'Önceki kayıtlar' : 'Previous records'}
      closeLabel={isTr ? 'Listeyi kapat' : 'Close list'}
      onClose={onClose}
    >
      <FlatList
        data={logs}
        keyExtractor={log => log.id}
        renderItem={renderLog}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        persistentScrollbar
        ListEmptyComponent={
          <Text style={[styles.empty, { color: menu.secondaryText }]}>
            {isTr ? 'Kayıt kalmadı.' : 'No records left.'}
          </Text>
        }
      />
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  list: {
    flexGrow: 0,
  },
  // Hep görünen kaydırma çubuğu silme düğmesinin üstüne binmesin.
  listContent: {
    paddingRight: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowText: {
    flex: 1,
  },
  label: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
  },
  value: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '700',
  },
  detail: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  empty: {
    fontSize: 16,
    lineHeight: 24,
    paddingVertical: spacing.md,
  },
});
