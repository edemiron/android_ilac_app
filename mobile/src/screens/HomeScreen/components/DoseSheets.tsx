import { ActionSheetMenu } from '../../../components/common/ActionSheetMenu';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { MissedDoseTriageModal } from '../../../components/common/MissedDoseTriageModal';
import { SkipReasonModal } from '../../../components/common/SkipReasonModal';
import { evaluateMissedDoseAction } from '../../../utils/clinicalSafetyEngine';
import type { HomeCopy } from '../copy';
import { canSnoozeDose, isActionableDose, type DayDose } from '../dayBox';
import { SNOOZE_OPTIONS } from '../types';

export type SheetKind = 'options' | 'snooze' | 'early' | 'skip' | 'late';

export interface DoseSheetsProps {
  /** Açık pencere; hiçbiri açık değilse `null`. */
  open: SheetKind | null;
  /** Pencerenin dozları, güncel durumlarıyla. */
  doses: DayDose[];
  date: Date;
  now: Date;
  readOnly: boolean;
  copy: HomeCopy;
  language: 'tr' | 'en';
  snoozesLeft: (doses: DayDose[]) => number;
  /** Pencereyi değiştirir (aynı dozlarla). */
  onOpen: (kind: SheetKind) => void;
  /** Yalnız verilen pencere hâlâ açıksa kapatır. */
  onClose: (kind: SheetKind) => void;
  /** Vakti çok erkense önce onay ister. */
  onRequestTake: (doses: DayDose[]) => void;
  onTake: (doses: DayDose[]) => void;
  onSnooze: (doses: DayDose[], minutes: number) => void;
  onSkip: (doses: DayDose[], reason: string, note?: string) => void;
  onLeafletPress: (dose: DayDose) => void;
  onEditPress: (dose: DayDose) => void;
}

/** Bir dozla yapılabilenler. Pencereler aynı anda değil, birbirinin yerine açılır. */
export function DoseSheets({
  open,
  doses,
  date,
  now,
  readOnly,
  copy,
  language,
  snoozesLeft,
  onOpen,
  onClose,
  onRequestTake,
  onTake,
  onSnooze,
  onSkip,
  onLeafletPress,
  onEditPress,
}: DoseSheetsProps) {
  if (doses.length === 0) return null;
  const [dose] = doses;
  const actionable = doses.filter(isActionableDose);

  const doseActions = () => {
    if (readOnly) return [];
    if (dose.state === 'skipped') {
      return [
        {
          key: 'take',
          label: copy.actuallyTook,
          icon: 'checkmark-circle-outline',
          onPress: () => onRequestTake(doses),
        },
      ];
    }
    if (actionable.length === 0) return [];
    const behind = dose.state === 'missed' || dose.state === 'late';
    const canSnooze = canSnoozeDose(dose, now) && snoozesLeft(actionable) > 0;
    return [
      {
        key: 'take',
        label: copy.take([dose], now),
        icon: 'checkmark-circle-outline',
        onPress: () => onRequestTake(actionable),
      },
      ...(canSnooze
        ? [
            {
              key: 'snooze',
              label: copy.snooze,
              icon: 'time-outline',
              onPress: () => onOpen('snooze'),
            },
          ]
        : []),
      ...(behind
        ? [
            {
              key: 'late',
              label: copy.lateGuide,
              icon: 'help-circle-outline',
              onPress: () => onOpen('late'),
            },
          ]
        : []),
      {
        key: 'skip',
        label: copy.skip,
        icon: 'play-skip-forward-outline',
        destructive: true,
        onPress: () => onOpen('skip'),
      },
    ];
  };

  return (
    <>
      <ActionSheetMenu
        visible={open === 'options'}
        title={dose.reminder.medicine.name}
        message={[copy.doseTime(dose, date), copy.doseDetail(dose), copy.doseStatus(dose)]
          .filter(Boolean)
          .join('\n')}
        actions={[
          ...doseActions(),
          {
            key: 'leaflet',
            label: copy.leaflet,
            icon: 'document-text-outline',
            onPress: () => onLeafletPress(dose),
          },
          {
            key: 'edit',
            label: copy.editMedicine,
            icon: 'create-outline',
            onPress: () => onEditPress(dose),
          },
        ]}
        onClose={() => onClose('options')}
        cancelLabel={copy.close}
      />

      <ActionSheetMenu
        visible={open === 'snooze'}
        title={copy.snoozeTitle}
        message={copy.snoozeRights(snoozesLeft(doses))}
        actions={SNOOZE_OPTIONS.map(minutes => ({
          key: String(minutes),
          label: copy.minutes(minutes),
          icon: 'time-outline',
          onPress: () => onSnooze(actionable, minutes),
        }))}
        onClose={() => onClose('snooze')}
        cancelLabel={copy.cancel}
      />

      <ConfirmDialog
        visible={open === 'early'}
        title={copy.earlyTitle}
        message={copy.earlyMessage(doses, now)}
        confirmLabel={copy.earlyConfirm}
        cancelLabel={copy.cancel}
        onConfirm={() => {
          onTake(doses);
          onClose('early');
        }}
        onClose={() => onClose('early')}
      />

      <SkipReasonModal
        visible={open === 'skip'}
        medicineName={copy.skipSubject(doses, date)}
        onConfirm={(reason, note) => {
          onSkip(actionable, reason, note);
          onClose('skip');
        }}
        onCancel={() => onClose('skip')}
      />

      <MissedDoseTriageModal
        visible={open === 'late'}
        onClose={() => onClose('late')}
        evaluation={evaluateMissedDoseAction({
          scheduledAt: dose.plannedAt,
          now,
          medicineName: copy.names(doses),
        })}
        language={language}
      />
    </>
  );
}
