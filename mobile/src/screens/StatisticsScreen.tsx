/**
 * Takvim: hafta kutusu, ay kutusu ve rapor ("Kutu" tasarımı, docs/design/yeniden-tasarim).
 *
 * Durum ve eylemler `useStatisticsController`da, metinler `StatisticsScreen/copy.ts`dedir.
 */
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import { Chip } from '../components/common/Chip';
import { ClinicalButton } from '../components/common/ClinicalButton';
import { HeaderIconButton } from '../components/common/HeaderIconButton';
import { OptionSheet } from '../components/common/OptionSheet';
import { RecordSymptomModal } from '../components/common/RecordSymptomModal';
import { ScreenHeader } from '../components/common/ScreenHeader';
import { SegmentTabs } from '../components/common/SegmentTabs';
import { useTheme } from '../contexts/ThemeContext';
import { pillboxType } from '../theme/pillboxType';
import { layout } from '../theme/tokens';
import type { MainTabParamList } from '../types';
import { BoxLegend } from './StatisticsScreen/components/BoxLegend';
import { CalendarNav } from './StatisticsScreen/components/CalendarNav';
import { DayDoses } from './StatisticsScreen/components/DayDoses';
import { Group } from './StatisticsScreen/components/Group';
import { MonthBox } from './StatisticsScreen/components/MonthBox';
import { ReportView } from './StatisticsScreen/components/ReportView';
import { VitalCorrelationCard } from './StatisticsScreen/components/VitalCorrelationCard';
import { WeekBox } from './StatisticsScreen/components/WeekBox';
import { useStatisticsController } from './StatisticsScreen/hooks/useStatisticsController';
import { REPORT_DAYS } from './StatisticsScreen/report';
import { CALENDAR_VIEWS } from './StatisticsScreen/types';

export default function StatisticsScreen() {
  const { colors } = useTheme();
  const navigation = useNavigation<NavigationProp<MainTabParamList>>();
  const calendar = useStatisticsController();
  const { copy, senior, view, days, selectedDay, report, reportDays, isMakingReport } = calendar;
  const [isChoosingPeriod, setChoosingPeriod] = useState(false);
  const [isAddingMeasurement, setAddingMeasurement] = useState(false);

  const isMonth = view === 'month';
  const Box = isMonth ? MonthBox : WeekBox;
  const hint = [pillboxType(15, senior), { color: colors.textSecondary }];

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader
          title={copy.title}
          rightAction={
            <HeaderIconButton
              icon="document-text-outline"
              onPress={() => setChoosingPeriod(true)}
              accessibilityLabel={copy.doctorReport}
              loading={isMakingReport}
            />
          }
          style={styles.header}
        />
        <SegmentTabs
          items={CALENDAR_VIEWS.map(key => ({ key, label: copy.view(key) }))}
          value={view}
          onChange={calendar.setView}
        />

        {view !== 'report' ? (
          <>
            <CalendarNav
              view={view}
              title={calendar.rangeName}
              includesToday={calendar.includesToday}
              copy={copy}
              senior={senior}
              onMove={calendar.move}
              onToday={calendar.goToToday}
            />
            <Group style={styles.box}>
              <Box
                days={days}
                selectedKey={selectedDay.key}
                copy={copy}
                senior={senior}
                onSelect={calendar.selectDay}
              />
              {days.some(({ summary }) => summary.total > 0) && (
                <BoxLegend days={days} mini={isMonth} copy={copy} senior={senior} />
              )}
            </Group>
            {isMonth && <Text style={hint}>{copy.monthHint}</Text>}
            {!isMonth && calendar.includesToday && calendar.streak > 1 && (
              <Text style={hint}>{copy.streak(calendar.streak)}</Text>
            )}
            <DayDoses
              day={selectedDay}
              snoozeCountOf={calendar.snoozeCountOf}
              copy={copy}
              senior={senior}
            />
          </>
        ) : (
          <>
            <View
              style={styles.periods}
              accessibilityRole="radiogroup"
              accessibilityLabel={copy.period}
            >
              {REPORT_DAYS.map(period => (
                <Chip
                  key={period}
                  label={copy.days(period)}
                  selected={period === reportDays}
                  onPress={() => calendar.setReportDays(period)}
                  role="radio"
                />
              ))}
            </View>
            <ReportView
              report={report}
              days={reportDays}
              unmarkedNote={calendar.unmarkedNote}
              copy={copy}
              senior={senior}
              onReviewAlarm={() => navigation.navigate('Medicines')}
            />
            <VitalCorrelationCard
              adherenceRate={report.rate}
              days={reportDays}
              now={calendar.now}
              copy={copy}
              language={calendar.language}
              senior={senior}
              onAdd={() => setAddingMeasurement(true)}
            />
            {report.hasData && (
              <View style={styles.actions}>
                <ClinicalButton
                  title={copy.makeReport(reportDays)}
                  onPress={() => calendar.makeReport(reportDays)}
                  icon="document-text-outline"
                  size="lg"
                  loading={isMakingReport}
                />
                <ClinicalButton
                  title={copy.share}
                  onPress={calendar.shareSummary}
                  icon="share-social-outline"
                  variant="secondary"
                />
              </View>
            )}
          </>
        )}
      </ScrollView>

      <OptionSheet
        visible={isChoosingPeriod}
        title={copy.reportSheetTitle}
        message={copy.reportSheetText}
        options={REPORT_DAYS.map(key => ({ key, label: copy.lastDays(key) }))}
        value={null}
        onSelect={calendar.makeReport}
        onClose={() => setChoosingPeriod(false)}
        closeLabel={copy.close}
      />

      <RecordSymptomModal
        visible={isAddingMeasurement}
        onClose={() => setAddingMeasurement(false)}
        colors={colors}
        language={calendar.language === 'tr' ? 'tr' : 'en'}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    gap: 12,
    width: '100%',
    maxWidth: layout.readableContentMaxWidth,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  header: {
    paddingHorizontal: 4,
    paddingBottom: 0,
  },
  box: {
    gap: 10,
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  periods: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actions: {
    gap: 10,
    paddingTop: 8,
  },
});
