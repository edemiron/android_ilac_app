import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { PillGlyph } from '../../../components/common/PillGlyph';
import { useTheme } from '../../../contexts/ThemeContext';
import type { Medicine } from '../../../types';
import { getExpiryStatus } from '../../MedicinesScreen/helpers';
import type { HomeCopy } from '../copy';
import { pillboxType } from '../../../theme/pillboxType';

/** Ekran yerleşmeden pencere açılmasın. */
const SHOW_DELAY_MS = 1000;

const daysUntil = (expiryDate: string) =>
  differenceInCalendarDays(parseISO(expiryDate), new Date());

interface ExpiryWarningProps {
  medicines: Medicine[];
  copy: HomeCopy;
  senior: boolean;
}

/** Son kullanma tarihi yaklaşan ya da geçen ilaçlar: açılışta bir kez sorulur. */
export function ExpiryWarning({ medicines, copy, senior }: ExpiryWarningProps) {
  const { colors } = useTheme();
  const [shown, setShown] = useState(false);
  const [visible, setVisible] = useState(false);
  const expiring = medicines.filter(
    ({ isActive, expiryDate, expiryReminderDays }) =>
      isActive && ['expired', 'expiring'].includes(getExpiryStatus(expiryDate, expiryReminderDays))
  );
  const hasExpiring = expiring.length > 0;

  useEffect(() => {
    if (shown || !hasExpiring) return;
    const timer = setTimeout(() => {
      setShown(true);
      setVisible(true);
    }, SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [hasExpiring, shown]);

  const close = () => setVisible(false);
  return (
    <ConfirmDialog
      visible={visible}
      title={copy.expiryTitle}
      message={copy.expiryText}
      confirmLabel={copy.ok}
      hideCancel
      onConfirm={close}
      onClose={close}
    >
      <View style={styles.list}>
        {expiring.map(medicine => {
          const expiryDate = medicine.expiryDate as string;
          const daysLeft = daysUntil(expiryDate);
          return (
            <View
              key={medicine.id}
              style={[styles.item, { backgroundColor: colors.inputBackground }]}
              accessible
            >
              <PillGlyph medicine={medicine} size={32} />
              <View style={styles.texts}>
                <Text style={[pillboxType(16, senior), styles.name, { color: colors.text }]}>
                  {medicine.name}
                </Text>
                <Text
                  style={[
                    pillboxType(15, senior),
                    { color: daysLeft < 0 ? colors.error : colors.warningText },
                  ]}
                >
                  {copy.expiryLine(parseISO(expiryDate), daysLeft)}
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </ConfirmDialog>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 8,
    marginTop: 8,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
  },
  texts: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontWeight: '600',
  },
});
