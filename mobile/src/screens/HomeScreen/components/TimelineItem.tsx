import React, { useState } from 'react';
import { getInstructionDisplay } from '../../AlarmScreen/helpers';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../../contexts/ThemeContext';
import { ThemeColors } from '../../../contexts/ThemeContext';
import { useHaptics } from '../../../hooks/useHaptics';
import { formatTimeDisplay } from '../../../utils/timeCalculator';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { getMenuColors, MENU } from '../../../theme/menu';
import { type TodayReminder } from '../types';
import { getRelativeTimeText } from '../helpers';

interface TimelineItemProps {
  reminder: TodayReminder;
  colors: ThemeColors;
  language: string;
  onTakeNow: () => void;
  isFirst?: boolean;
  hasActiveSnooze?: boolean;
  snoozeTriggerTime?: string | null;
}

function decodeDosage(raw?: string): string {
  if (!raw) return '';
  return raw.replace(/u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

export const TimelineItem: React.FC<TimelineItemProps> = ({
  reminder,
  colors,
  language,
  onTakeNow,
  hasActiveSnooze = false,
  snoozeTriggerTime = null,
}) => {
  const { log } = reminder;
  const { isDark } = useTheme();
  const haptics = useHaptics();
  const menu = getMenuColors(colors);
  const isTaken = log?.status === 'taken';
  const isSkipped = log?.status === 'skipped';
  const {
    isPast,
    isNow,
    minutesDiff,
    text: relativeTime,
  } = getRelativeTimeText(reminder.reminderTime.time, language, log);
  const isMissed = isPast && !isTaken && !isSkipped;
  const isCompleted = isTaken || isSkipped;
  const isTooEarly = !isPast && !isNow && minutesDiff > 45;
  const [showEarlyConfirm, setShowEarlyConfirm] = useState(false);

  const handleTake = () => {
    haptics.success();
    onTakeNow();
  };

  const handleTakePress = () => {
    if (isTooEarly) {
      setShowEarlyConfirm(true);
    } else {
      handleTake();
    }
  };

  // Talimat girilmemişse etiket hiç çıkmaz; varsayılan bir talimat uydurulmaz.
  const instructionLabel = getInstructionDisplay(
    reminder.medicine.instructions,
    language === 'tr' ? 'tr' : 'en'
  );

  const dosageText = decodeDosage(reminder.medicine.dosage);
  const fullName = dosageText ? `${reminder.medicine.name} ${dosageText}` : reminder.medicine.name;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
          borderColor: isDark ? '#334155' : '#E2E8F0',
          borderLeftColor: isTaken ? '#10B981' : isMissed ? '#EF4444' : colors.primary,
        },
        isTaken && { opacity: 0.68 },
      ]}
    >
      {/* 1. Sol ikon: çıplak, tek ton */}
      <Ionicons
        name="medical-outline"
        size={MENU.icon.row}
        color={menu.icon}
        style={styles.pillIcon}
      />

      {/* 2. Middle Details (Name + Instruction Tag) */}
      <View style={styles.detailsContainer}>
        <Text
          style={[
            styles.medicineName,
            { color: isDark ? '#F8FAFC' : '#0F172A' },
            isTaken && { textDecorationLine: 'line-through', color: colors.textMuted },
          ]}
          numberOfLines={1}
        >
          {fullName}
        </Text>

        {instructionLabel && (
          <View
            style={[
              styles.instructionTag,
              {
                backgroundColor: isDark ? 'rgba(56, 189, 248, 0.15)' : '#EFF6FF',
                borderColor: isDark ? 'rgba(56, 189, 248, 0.35)' : '#BFDBFE',
                borderWidth: 1,
              },
            ]}
          >
            <Text style={[styles.instructionText, { color: isDark ? '#38BDF8' : '#0284C7' }]}>
              {instructionLabel}
            </Text>
          </View>
        )}
      </View>

      {/* 3. Right Details (Time + Action Button) */}
      <View style={styles.rightContainer}>
        <Text style={[styles.timeText, { color: isDark ? '#F8FAFC' : '#0F172A' }]}>
          {formatTimeDisplay(reminder.reminderTime.time)}
        </Text>

        {isTaken ? (
          <View style={styles.statusRow}>
            <Ionicons name="checkmark-circle" size={13} color={colors.successText} />
            <Text style={[styles.takenText, { color: colors.successText }]}>
              {language === 'tr' ? 'Alındı' : 'Taken'}
            </Text>
          </View>
        ) : isSkipped ? (
          <View style={styles.statusRow}>
            <Ionicons name="play-skip-forward" size={13} color={colors.warningText} />
            <Text style={[styles.takenText, { color: colors.warningText }]}>
              {language === 'tr' ? 'Atlandı' : 'Skipped'}
            </Text>
          </View>
        ) : (
          // Erken alım onay istediği için dolgusuz (ikincil) çizilir.
          <ClinicalButton
            size="sm"
            variant={isTooEarly ? 'secondary' : 'primary'}
            icon={isTooEarly ? 'time-outline' : 'checkmark'}
            title={
              isTooEarly
                ? language === 'tr'
                  ? 'Erken al'
                  : 'Take early'
                : language === 'tr'
                  ? 'Al'
                  : 'Take'
            }
            onPress={handleTakePress}
          />
        )}
      </View>

      {/* Klinik Erken Doz Güvenlik Onay Modalı */}
      <ConfirmDialog
        visible={showEarlyConfirm}
        title={language === 'tr' ? 'Erken ilaç alım uyarısı' : 'Early medication warning'}
        message={
          language === 'tr'
            ? `${fullName} ilacınızın planlanan saati ${formatTimeDisplay(reminder.reminderTime.time)} (${relativeTime}).\n\nİlaçları planlanan saatinden çok önce almak etken maddenin vücutta birikmesine (doz aşımı) ve yan etkilere yol açabilir.\n\nİlacı gerçekten şimdi mi aldınız?`
            : `The scheduled time for ${fullName} is ${formatTimeDisplay(reminder.reminderTime.time)} (${relativeTime}).\n\nTaking medication significantly earlier than scheduled may cause drug accumulation and adverse side effects.\n\nDid you really take it now?`
        }
        confirmLabel={language === 'tr' ? 'Evet, erken aldım' : 'Yes, I took it early'}
        cancelLabel={language === 'tr' ? 'Vazgeç' : 'Cancel'}
        onConfirm={() => {
          setShowEarlyConfirm(false);
          handleTake();
        }}
        onClose={() => setShowEarlyConfirm(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderLeftWidth: 3.5,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  pillIcon: {
    marginRight: 10,
  },
  detailsContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  medicineName: {
    fontSize: 14.5,
    fontWeight: '700',
    marginBottom: 4,
    letterSpacing: -0.2,
  },
  instructionTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  instructionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  rightContainer: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginLeft: 8,
  },
  timeText: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.3,
    marginBottom: 3,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  takenText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
  },
});
