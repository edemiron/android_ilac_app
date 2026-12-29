import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../../contexts/ThemeContext';
import { useLargeFontScale } from '../../../hooks/useLargeFontScale';
import { getMenuColors, MENU } from '../../../theme/menu';
import type { HomeCopy } from '../copy';
import type { DayDose } from '../dayBox';
import { pillboxType } from '../../../theme/pillboxType';
import { getStateLook } from '../stateLook';
import { SectionHeading } from '../../../components/common/SectionHeading';

interface DayListProps {
  doses: DayDose[];
  /** Başlıktaki sayım yalnız açık günün dozlarındandır; dünden kalan sayılmaz. */
  countedDoses: DayDose[];
  date: Date;
  copy: HomeCopy;
  senior: boolean;
  onDosePress: (dose: DayDose) => void;
}

/** Günün bütün dozları, saat sırasıyla. */
export function DayList({ doses, countedDoses, date, copy, senior, onDosePress }: DayListProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const isLargeFont = useLargeFontScale();
  if (doses.length === 0) return null;

  return (
    <View>
      <SectionHeading title={copy.dayList} detail={copy.dayCount(countedDoses)} senior={senior} />
      <View
        style={[styles.group, { backgroundColor: menu.groupSurface, borderColor: menu.hairline }]}
      >
        {doses.map((dose, index) => {
          const { name } = dose.reminder.medicine;
          const time = copy.doseTime(dose, date);
          const status = copy.doseStatus(dose);
          const look = getStateLook(dose.state, colors);
          // Büyük yazıda durum adın altına iner; ad dar sütunda ortasından bölünmez.
          const tag = (
            <View style={[styles.tag, { backgroundColor: look.tagSurface }]}>
              <Text style={[pillboxType(14, senior), styles.tagText, { color: look.tagInk }]}>
                {status}
              </Text>
            </View>
          );
          return (
            <TouchableOpacity
              key={dose.id}
              style={[
                styles.row,
                index > 0 && { borderTopWidth: 1, borderTopColor: menu.hairline },
              ]}
              onPress={() => onDosePress(dose)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={[name, time, status].join(', ')}
              accessibilityHint={copy.options}
            >
              <View
                style={[
                  styles.eye,
                  { borderColor: look.ink },
                  look.filled && { backgroundColor: look.ink },
                ]}
              >
                {look.icon !== '' && (
                  <Ionicons
                    name={look.icon}
                    size={16}
                    color={look.filled ? menu.groupSurface : look.ink}
                  />
                )}
              </View>
              <View style={styles.texts}>
                <Text style={[pillboxType(17, senior), styles.name, { color: menu.label }]}>
                  {name}
                </Text>
                <Text style={[pillboxType(15, senior), { color: menu.secondaryText }]}>{time}</Text>
                {isLargeFont && tag}
              </View>
              {!isLargeFont && tag}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const EYE_SIZE = 28;

const styles = StyleSheet.create({
  group: {
    borderRadius: MENU.radius.group,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: MENU.row.list,
    paddingVertical: 10,
  },
  eye: {
    width: EYE_SIZE,
    height: EYE_SIZE,
    borderRadius: EYE_SIZE / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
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
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: MENU.radius.round,
  },
  tagText: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
