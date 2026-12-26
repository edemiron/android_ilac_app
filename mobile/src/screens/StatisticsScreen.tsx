/**
 * StatisticsScreen — Sağlık & Tedavi Karnesi Ekranı
 *
 * Design Pattern: Presenter Pattern / Declarative View
 * 2026 Modern Health Scorecard & Adherence Architecture:
 * - 🏆 Hero Sağlık Karnesi (Dairesel İlerleme, Başarı Derecesi, Streak ve İnsani Klinik İçgörü)
 * - 📅 Haftalık Doz Takip Çubukları (Borsa çizgisi yerine gün gün net ilaç tamamlama)
 * - 💊 İlaç Bazlı Başarı Analizi (Her ilacın kendi renk aksanlı disiplin karnesi)
 * - 🩺 Hekim & Eczacı Resmi Klinik PDF Raporu Paylaşımı
 */

import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '../components/common/ScreenHeader';
import { SegmentTabs } from '../components/common/SegmentTabs';
import { OptionSheet, type OptionSheetOption } from '../components/common/OptionSheet';

// Alt Bileşenler (Modular UI)
import { Section } from './StatisticsScreen/components/Section';
import { MonthCalendarView } from './StatisticsScreen/components/MonthCalendarView';
import { HeroAdherenceCard } from './StatisticsScreen/components/HeroAdherenceCard';
import { PeriodSelector } from './StatisticsScreen/components/PeriodSelector';
import { WeeklyDoseTracker } from './StatisticsScreen/components/WeeklyDoseTracker';
import { MedicineBreakdownList } from './StatisticsScreen/components/MedicineBreakdownList';
import { DoctorReportCard } from './StatisticsScreen/components/DoctorReportCard';
import { VitalCorrelationCard } from './StatisticsScreen/components/VitalCorrelationCard';
import { RecordSymptomModal } from '../components/common/RecordSymptomModal';

// Presenter Hook
import { useStatisticsController } from './StatisticsScreen/hooks/useStatisticsController';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { MIN_FONT_SIZE } from '../theme/a11y';

const REPORT_DAYS = [7, 30, 90] as const;
type ReportDays = (typeof REPORT_DAYS)[number];

export default function StatisticsScreen() {
  const {
    colors,
    isDark,
    t,
    language,
    selectedPeriod,
    setSelectedPeriod,
    activeStatsTab,
    setActiveStatsTab,
    isGeneratingPDF,
    dailyStats,
    overallStats,
    healthInsight,
    medicineBreakdown,
    suggestions,
    medicines,
    reminderTimes,
    medicineLogs,
    doseSnoozeCounts,
    handleGeneratePDF,
    handleShareWhatsAppSummary,
  } = useStatisticsController();

  const { isTablet } = useResponsiveLayout();
  const [showRecordVitalModal, setShowRecordVitalModal] = React.useState(false);
  const isTr = language === 'tr';
  // Hekim raporu süresi: seçince PDF üretilir ve sayfa kapanır (onay adımı yok).
  const [reportSheetVisible, setReportSheetVisible] = React.useState(false);
  const reportOptions: OptionSheetOption<ReportDays>[] = REPORT_DAYS.map(days => ({
    key: days,
    label: isTr ? `Son ${days} gün` : `Last ${days} days`,
  }));

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={[styles.scrollContent, isTablet && styles.tabletScrollContent]}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title={isTr ? 'Sağlık ve tedavi karnesi' : 'Health scorecard'}
          subtitle={
            isTr
              ? `%${overallStats.adherenceRate} uyum • ${selectedPeriod === 'weekly' ? 'Haftalık rapor' : 'Aylık rapor'}`
              : `${overallStats.adherenceRate}% Adherence • ${selectedPeriod === 'weekly' ? 'Weekly' : 'Monthly'}`
          }
        />

        {/* Görünüm seçici: Sağlık karnem / Uyum takvimi (büyük yazıda etiket satır sarar) */}
        <View style={styles.tabSwitcherWrapper}>
          <SegmentTabs
            items={[
              {
                key: 'overview',
                label: isTr ? 'Sağlık karnem' : 'Scorecard',
                icon: 'stats-chart',
              },
              { key: 'calendar', label: isTr ? 'Uyum takvimi' : 'Calendar', icon: 'calendar' },
            ]}
            value={activeStatsTab}
            onChange={setActiveStatsTab}
          />
        </View>

        {activeStatsTab === 'overview' ? (
          <>
            {/* 1. Hero Sağlık Karnesi & Canlı Başarı Paneli */}
            <HeroAdherenceCard
              overallStats={overallStats}
              selectedPeriod={selectedPeriod}
              healthInsight={healthInsight}
              colors={colors}
              isDark={isDark}
              language={language}
            />

            {/* 2. Dönem Seçici (Haftalık / Aylık) */}
            <PeriodSelector
              selectedPeriod={selectedPeriod}
              onSelectPeriod={setSelectedPeriod}
              t={t}
            />

            {/* 3. Günlük Doz Takip Çubukları */}
            <WeeklyDoseTracker
              dailyStats={dailyStats}
              colors={colors}
              isDark={isDark}
              language={language}
            />

            {/* 4. Vital Sağlık Bulguları & İlaç Korelasyon Kartı (v2.0.0) */}
            <VitalCorrelationCard
              medicines={medicines}
              overallAdherenceRate={overallStats.adherenceRate}
              onOpenRecordVital={() => setShowRecordVitalModal(true)}
              colors={colors}
              isDark={isDark}
              language={language}
            />

            {/* 5. İlaç Bazlı Başarı & Disiplin Analizi */}
            <MedicineBreakdownList
              medicines={medicineBreakdown}
              colors={colors}
              isDark={isDark}
              language={language}
            />

            {/* 5. Akıllı Hatırlatıcı & Doz Önerileri (Eğer Varsa) */}
            {suggestions.length > 0 && (
              <Section
                icon="bulb-outline"
                title={isTr ? 'Akıllı öneriler' : 'Smart suggestions'}
                colors={colors}
                isDark={isDark}
              >
                {suggestions.map((suggestion, index) => (
                  <View
                    key={suggestion.time}
                    style={[
                      styles.suggestionRow,
                      index > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: colors.divider,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.suggestionIconContainer,
                        {
                          backgroundColor: isDark ? 'rgba(245, 158, 11, 0.2)' : '#FEF3C7',
                        },
                      ]}
                    >
                      <Text style={styles.suggestionEmoji}>⚠️</Text>
                    </View>
                    <View style={styles.suggestionContent}>
                      <Text style={[styles.suggestionText, { color: colors.text }]}>
                        {isTr
                          ? `${suggestion.time} dozunu sık kaçırıyorsunuz`
                          : `You frequently miss the ${suggestion.time} dose`}
                      </Text>
                      <Text style={[styles.suggestionHint, { color: colors.textMuted }]}>
                        {isTr
                          ? `Son ${selectedPeriod === 'weekly' ? '7' : '30'} günde ${suggestion.missedCount} kez atlandı. Alarm saatinizi gözden geçirebilirsiniz.`
                          : `Missed ${suggestion.missedCount} times in the last ${selectedPeriod === 'weekly' ? '7' : '30'} days.`}
                      </Text>
                    </View>
                  </View>
                ))}
              </Section>
            )}

            {/* 6. Hekim & Eczacı Klinik Raporu Paylaşım Kartı */}
            <DoctorReportCard
              onShowPDFOptions={() => setReportSheetVisible(true)}
              onShareWhatsApp={handleShareWhatsAppSummary}
              isGeneratingPDF={isGeneratingPDF}
              colors={colors}
              isDark={isDark}
              language={language}
            />
          </>
        ) : (
          <>
            {/* 7. Aylık İnteraktif Takvim Görünümü */}
            <Section
              icon="calendar-outline"
              title={isTr ? 'Aylık uyum takvimi' : 'Monthly adherence calendar'}
              colors={colors}
              isDark={isDark}
            >
              <MonthCalendarView
                medicines={medicines}
                reminderTimes={reminderTimes}
                medicineLogs={medicineLogs}
                doseSnoozeCounts={doseSnoozeCounts}
                colors={colors}
                isDark={isDark}
              />
            </Section>

            {/* 8. Doktora PDF Raporu Gönderme Kartı */}
            <DoctorReportCard
              onShowPDFOptions={() => setReportSheetVisible(true)}
              onShareWhatsApp={handleShareWhatsAppSummary}
              isGeneratingPDF={isGeneratingPDF}
              colors={colors}
              isDark={isDark}
              language={language}
            />
          </>
        )}

        <View style={{ height: 60 }} />
      </ScrollView>

      <OptionSheet
        visible={reportSheetVisible}
        title={isTr ? 'Rapor oluştur' : 'Generate report'}
        message={
          isTr
            ? 'Hangi dönem için rapor oluşturmak istiyorsunuz?'
            : 'Which period do you want to report?'
        }
        options={reportOptions}
        value={null}
        onSelect={handleGeneratePDF}
        onClose={() => setReportSheetVisible(false)}
        closeLabel={isTr ? 'Kapat' : 'Close'}
      />

      {/* v2.0.0 — Hızlı Semptom, Tansiyon & Şeker Kayıt Modalı */}
      <RecordSymptomModal
        visible={showRecordVitalModal}
        onClose={() => setShowRecordVitalModal(false)}
        colors={colors}
        language={language === 'tr' ? 'tr' : 'en'}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  tabletScrollContent: {
    maxWidth: 1040,
    width: '100%',
    alignSelf: 'center',
  },
  tabSwitcherWrapper: {
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 12,
  },
  suggestionIconContainer: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionEmoji: {
    fontSize: 18,
  },
  suggestionContent: {
    flex: 1,
  },
  suggestionText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
    marginBottom: 2,
  },
  suggestionHint: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
});
