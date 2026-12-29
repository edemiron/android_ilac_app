import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { SectionHeading } from '../../../components/common/SectionHeading';
import { useTheme } from '../../../contexts/ThemeContext';
import { useLargeFontScale } from '../../../hooks/useLargeFontScale';
import { getMenuColors, MENU } from '../../../theme/menu';
import { pillboxType } from '../../../theme/pillboxType';
import type { CalendarCopy } from '../copy';
import type { AdherenceReport, ReportDays } from '../report';
import { Group } from './Group';
import { RateColumns } from './RateColumns';
import { ShareBar } from './ShareBar';

interface ReportViewProps {
  report: AdherenceReport;
  days: ReportDays;
  /** Kaydı olmadığı için orana giremeyen dozların açıklaması; yoksa boş. */
  unmarkedNote: string;
  copy: CalendarCopy;
  senior: boolean;
  onReviewAlarm: () => void;
}

/** Dönemin oranı ve nereden geldiği: önce sayı ve tek cümle, sonra vakit, gün/hafta ve ilaç. */
export function ReportView({
  report,
  days,
  unmarkedNote,
  copy,
  senior,
  onReviewAlarm,
}: ReportViewProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const isLargeFont = useLargeFontScale() || senior;
  const secondary = [pillboxType(16, senior), { color: menu.secondaryText }];
  const note = unmarkedNote !== '' && <Text style={secondary}>{unmarkedNote}</Text>;

  if (report.rate === null) {
    return (
      <View style={styles.empty} testID="report-empty">
        <Text
          style={[pillboxType(22, senior), styles.strong, { color: menu.label }]}
          accessibilityRole="header"
        >
          {copy.emptyTitle}
        </Text>
        <Text style={secondary}>{copy.emptyText}</Text>
        {note}
      </View>
    );
  }

  const { weakestSlot } = report;
  return (
    <>
      <View style={styles.summary}>
        <View style={[styles.headline, isLargeFont && styles.headlineStacked]} accessible>
          <Text
            style={[styles.rate, { color: menu.label }]}
            maxFontSizeMultiplier={RATE_MAX_FONT_SCALE}
          >
            {copy.percent(report.rate)}
          </Text>
          <View style={[styles.counts, !isLargeFont && styles.countsBeside]}>
            <Text style={[pillboxType(16, senior), styles.strong, { color: menu.label }]}>
              {copy.takenOf(report)}
            </Text>
            {report.change !== null && (
              <Text style={secondary}>{copy.change(report.change, days)}</Text>
            )}
          </View>
        </View>
        <Text style={[pillboxType(19, senior), styles.strong, { color: menu.label }]}>
          {copy.sentence(report)}
        </Text>
        {note}
      </View>

      <View>
        <SectionHeading title={copy.bySlot} senior={senior} />
        <Group>
          {report.slots.map(({ key, share }) => (
            <ShareBar
              key={key}
              name={copy.slotName(key)}
              detail={copy.slotShare(share)}
              rate={share.rate}
              isWeakest={key === weakestSlot}
              senior={senior}
            />
          ))}
          {weakestSlot && (
            <TouchableOpacity
              style={styles.review}
              onPress={onReviewAlarm}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`${copy.reviewAlarm(weakestSlot)}. ${copy.reviewAlarmDetail}`}
            >
              <Ionicons name="alarm-outline" size={MENU.icon.row} color={menu.icon} />
              <View style={styles.reviewTexts}>
                <Text style={[pillboxType(16, senior), styles.strong, { color: menu.label }]}>
                  {copy.reviewAlarm(weakestSlot)}
                </Text>
                <Text style={[pillboxType(15, senior), { color: menu.secondaryText }]}>
                  {copy.reviewAlarmDetail}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={menu.icon} />
            </TouchableOpacity>
          )}
        </Group>
      </View>

      <View>
        <SectionHeading
          title={copy.byColumn(days)}
          detail={copy.columnsDetail(report.columns.length, days)}
          senior={senior}
        />
        <Group>
          <RateColumns columns={report.columns} days={days} copy={copy} senior={senior} />
        </Group>
      </View>

      <View>
        <SectionHeading title={copy.byMedicine} senior={senior} />
        <Group>
          {report.medicines.map(({ medicine, share }) => (
            <ShareBar
              key={medicine.id}
              name={copy.medicineName(medicine)}
              detail={copy.medicineShare(share)}
              rate={share.rate}
              senior={senior}
            />
          ))}
        </Group>
      </View>
    </>
  );
}

const RATE_MAX_FONT_SCALE = 1.2;

const styles = StyleSheet.create({
  strong: {
    fontWeight: '600',
  },
  empty: {
    gap: 8,
    paddingHorizontal: 4,
    paddingVertical: 24,
  },
  summary: {
    gap: 10,
    paddingHorizontal: 4,
  },
  headline: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 14,
  },
  // Büyük yazıda sayının yanı dar kalır; açıklama alta iner.
  headlineStacked: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 4,
  },
  rate: {
    fontSize: 66,
    lineHeight: 72,
    fontWeight: '700',
    letterSpacing: -2.5,
    fontVariant: ['tabular-nums'],
  },
  counts: {
    paddingBottom: 9,
  },
  countsBeside: {
    flex: 1,
  },
  review: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: MENU.row.list,
    paddingVertical: 12,
  },
  reviewTexts: {
    flex: 1,
    gap: 2,
  },
});
