import { StyleSheet, Text, View } from 'react-native';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { HeaderIconButton } from '../../../components/common/HeaderIconButton';
import { useTheme } from '../../../contexts/ThemeContext';
import { pillboxType } from '../../../theme/pillboxType';
import type { CalendarCopy } from '../copy';
import type { CalendarView } from '../types';

interface CalendarNavProps {
  view: CalendarView;
  title: string;
  /** Bugün görünmüyorsa dönüş düğmesi çizilir. */
  includesToday: boolean;
  copy: CalendarCopy;
  senior: boolean;
  onMove: (direction: 1 | -1) => void;
  onToday: () => void;
}

export function CalendarNav({
  view,
  title,
  includesToday,
  copy,
  senior,
  onMove,
  onToday,
}: CalendarNavProps) {
  const { colors } = useTheme();
  return (
    <View style={styles.nav}>
      <View style={styles.row}>
        <HeaderIconButton
          icon="chevron-back"
          onPress={() => onMove(-1)}
          accessibilityLabel={copy.previous(view)}
        />
        <Text
          style={[pillboxType(19, senior), styles.title, { color: colors.text }]}
          accessibilityRole="header"
        >
          {title}
        </Text>
        <HeaderIconButton
          icon="chevron-forward"
          onPress={() => onMove(1)}
          accessibilityLabel={copy.next(view)}
        />
      </View>
      {!includesToday && (
        <ClinicalButton
          title={copy.backToToday}
          onPress={onToday}
          variant="secondary"
          size="sm"
          style={styles.today}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: {
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontWeight: '700',
  },
  today: {
    alignSelf: 'center',
  },
});
