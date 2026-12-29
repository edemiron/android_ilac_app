import { StyleSheet, Text, View } from 'react-native';
import { MedicineThumb } from '../../../components/common/MedicineThumb';
import { SectionHeading } from '../../../components/common/SectionHeading';
import { useTheme } from '../../../contexts/ThemeContext';
import { useLargeFontScale } from '../../../hooks/useLargeFontScale';
import { getMenuColors } from '../../../theme/menu';
import { pillboxType } from '../../../theme/pillboxType';
import { DoseTag } from '../../HomeScreen/components/DoseTag';
import type { DayDose } from '../../HomeScreen/dayBox';
import type { CalendarCopy } from '../copy';
import type { CalendarDay } from '../types';
import { Group } from './Group';

const THUMB_SIZE = 44;

interface DayDosesProps {
  day: CalendarDay;
  snoozeCountOf: (dose: DayDose) => number;
  copy: CalendarCopy;
  senior: boolean;
}

/** Seçili günün dozları. Yalnız okunur; doz Bugün ekranından işaretlenir. */
export function DayDoses({ day, snoozeCountOf, copy, senior }: DayDosesProps) {
  const menu = getMenuColors(useTheme().colors);
  const isLargeFont = useLargeFontScale() || senior;
  const detailStyle = [pillboxType(15, senior), { color: menu.secondaryText }];

  return (
    <View>
      <SectionHeading title={copy.dayTitle(day)} detail={copy.dayCount(day)} senior={senior} />
      {day.doses.length === 0 && (
        <Text style={[detailStyle, styles.empty]}>{copy.noDoses(day)}</Text>
      )}
      <Group>
        {day.doses.map(dose => {
          const { medicine, log } = dose.reminder;
          const snoozeCount = log ? snoozeCountOf(dose) : 0;
          const name = copy.medicineName(medicine);
          const status = copy.doseStatus(dose);
          const details = [
            copy.doseTime(dose),
            snoozeCount > 0 && copy.snoozed(snoozeCount),
            copy.skipReason(dose),
          ].filter(Boolean);
          const tag = <DoseTag state={dose.state} text={status} senior={senior} />;
          return (
            <View
              key={dose.id}
              style={styles.row}
              accessible
              accessibilityLabel={[name, status, ...details].join(', ')}
            >
              <MedicineThumb medicine={medicine} size={THUMB_SIZE} />
              <View style={styles.texts}>
                <Text style={[pillboxType(17, senior), styles.name, { color: menu.label }]}>
                  {name}
                </Text>
                {details.map(detail => (
                  <Text key={String(detail)} style={detailStyle}>
                    {detail}
                  </Text>
                ))}
                {/* Büyük yazıda durum adın altına iner; ad dar sütunda bölünmez. */}
                {isLargeFont && tag}
              </View>
              {!isLargeFont && tag}
            </View>
          );
        })}
      </Group>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    paddingHorizontal: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  texts: {
    flex: 1,
    minWidth: 0,
    alignItems: 'flex-start',
    gap: 2,
  },
  name: {
    fontWeight: '600',
  },
});
