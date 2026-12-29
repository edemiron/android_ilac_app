import { useEffect, useState } from 'react';
import { AccessibilityInfo, AppState } from 'react-native';
import { useHaptics } from '../../../hooks/useHaptics';
import type { UndoOutcome } from '../../../stores/helpers/doseUndo';
import { useMedicineStore } from '../../../stores/medicineStore';
import type { HomeCopy } from '../copy';

const UNDO_WINDOW_MS = 10_000;
const RESULT_MS = 6_000;

/** Telefonun erişilebilirlik ayarı daha uzun süre istiyorsa bekleme ona göre uzar. */
function afterReadingTime(baseMs: number, run: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let cancelled = false;
  AccessibilityInfo.getRecommendedTimeoutMillis(baseMs)
    .catch(() => baseMs)
    .then(delay => {
      if (!cancelled) timer = setTimeout(run, delay);
    });
  return () => {
    cancelled = true;
    clearTimeout(timer);
  };
}

/**
 * "Geri al" şeridi: işaretlenen doz süre dolana kadar geri alınabilir, sonra kesinleşir.
 *
 * Kayıt bu sürede buluta ve bakıcıya gitmez (bkz. stores/helpers/doseUndo.ts). Şerit görünmez
 * olduğunda (başka ekran, arka plan) kayıt bekletilmez, hemen gönderilir.
 */
export function useUndoWindow(isFocused: boolean, copy: HomeCopy) {
  const undoableDoses = useMedicineStore(state => state.undoableDoses);
  const undoDoses = useMedicineStore(state => state.undoDoses);
  const settle = useMedicineStore(state => state.settleUndoableDoses);
  const haptics = useHaptics();
  const [outcome, setOutcome] = useState<UndoOutcome | null>(null);

  useEffect(() => {
    if (undoableDoses.length === 0) return;
    const cancelTimer = afterReadingTime(UNDO_WINDOW_MS, settle);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'background') settle();
    });
    return () => {
      cancelTimer();
      subscription.remove();
    };
  }, [undoableDoses, settle]);

  useEffect(() => {
    if (!outcome) return;
    return afterReadingTime(RESULT_MS, () => setOutcome(null));
  }, [outcome]);

  useEffect(() => {
    if (!isFocused) settle();
  }, [isFocused, settle]);
  useEffect(() => () => settle(), [settle]);

  const undo = () => {
    const result = undoDoses();
    if (!result) return;
    haptics.trigger('light');
    setOutcome(result);
    AccessibilityInfo.announceForAccessibility(copy.undone[result]);
  };

  if (undoableDoses.length > 0) return { text: copy.undoStrip(undoableDoses), undo };
  return outcome ? { text: copy.undone[outcome] } : null;
}
