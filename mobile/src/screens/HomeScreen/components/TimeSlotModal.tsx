import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { format } from 'date-fns';
import { ThemeColors } from '../../../contexts/ThemeContext';
import { ModalSheet } from '../../../components/common/ModalSheet';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { getMenuColors } from '../../../theme/menu';
import { TimeSlotGroupData } from './TimeSlotGrid';
import { TimelineItem } from './TimelineItem';
import { getScheduledLocalDateKey } from '../../../domain/doseLog';

interface TimeSlotModalProps {
  visible: boolean;
  slot: TimeSlotGroupData | null;
  onClose: () => void;
  colors: ThemeColors;
  language: string;
  onTakeNow: (reminderTimeId: string) => void;
  snoozes: any[];
}

export const TimeSlotModal: React.FC<TimeSlotModalProps> = ({
  visible,
  slot,
  onClose,
  colors,
  language,
  onTakeNow,
  snoozes,
}) => {
  if (!slot) return null;

  const menu = getMenuColors(colors);
  const isTr = language === 'tr';

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const total = slot.items.length;
  const taken = slot.items.filter(r => r.log?.status === 'taken').length;
  const isComplete = total > 0 && taken === total;

  return (
    <ModalSheet
      visible={visible}
      title={`${slot.label} ${isTr ? 'ilaçları' : 'medicines'}`}
      closeLabel={isTr ? 'Kapat' : 'Close'}
      onClose={onClose}
      scrollable
    >
      <Text style={[styles.summary, { color: menu.secondaryText }]}>
        {total} {isTr ? 'ilaç' : 'meds'} ·{' '}
        {isComplete
          ? isTr
            ? 'Tümü alındı'
            : 'All taken'
          : `${taken}/${total} ${isTr ? 'alındı' : 'taken'}`}
      </Text>

      {slot.items.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={[styles.emptyText, { color: menu.secondaryText }]}>
            {isTr
              ? 'Bu zaman diliminde planlanmış ilaç bulunmuyor.'
              : 'No medicines scheduled for this time slot.'}
          </Text>
        </View>
      ) : (
        slot.items.map((reminder, index) => {
          const activeSnooze = snoozes.find(
            s =>
              s.medicineId === reminder.medicine.id &&
              s.reminderTimeId === reminder.reminderTime.id &&
              s.isActive &&
              getScheduledLocalDateKey(s.originalScheduledTime) === todayStr
          );

          return (
            <TimelineItem
              key={reminder.reminderTime.id}
              reminder={reminder}
              colors={colors}
              language={language}
              onTakeNow={() => onTakeNow(reminder.reminderTime.id)}
              isFirst={index === 0}
              hasActiveSnooze={!!activeSnooze}
              snoozeTriggerTime={activeSnooze?.triggerTime ?? null}
            />
          );
        })
      )}
    </ModalSheet>
  );
};

const styles = StyleSheet.create({
  summary: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '500',
    marginBottom: 12,
  },
  emptyState: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: MIN_FONT_SIZE,
    textAlign: 'center',
  },
});
