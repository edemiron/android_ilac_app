/**
 * AIClinicalShieldCard — Yapay zekâ Klinik ve Yaşam Tarzı Rapor Kartı
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import type { ClinicalInteractionAIReport } from '../../../services/aiMedicineService';
import { getSeverityColor } from '../../../services/drugInteraction';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { primaryTintInk } from '../../../theme/primaryTint';

interface AIClinicalShieldCardProps {
  report: ClinicalInteractionAIReport | null;
  isLoading: boolean;
  onRefresh: () => void;
  colors: ThemeColors;
  language: string;
}

export const AIClinicalShieldCard: React.FC<AIClinicalShieldCardProps> = ({
  report,
  isLoading,
  onRefresh,
  colors,
  language,
}) => {
  const isTr = language === 'tr';

  const getScoreColor = (score: number) => {
    if (score >= 80) return '#4CAF50';
    if (score >= 60) return '#FF9800';
    return '#F44336';
  };

  const getVerdict = (score: number) => {
    if (score >= 80) return isTr ? '✅ Güvenli Kombinasyon' : '✅ Safe Combination';
    if (score >= 60) return isTr ? '⚠️ Dikkat Edilmeli' : '⚠️ Caution Advised';
    return isTr ? '🚨 Yüksek Klinik Risk' : '🚨 High Clinical Risk';
  };

  return (
    <View style={styles.container}>
      {/* AI Header / Trigger Card */}
      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: colors.card,
            borderColor: colors.primary + '30',
          },
        ]}
      >
        <View style={styles.heroHeader}>
          <View style={styles.heroTitleRow}>
            <Text style={styles.aiBadge}>{isTr ? '🤖 Yapay zekâ' : '🤖 AI'}</Text>
            <Text style={[styles.heroTitle, { color: colors.text }]}>
              {isTr ? 'Klinik Güvenlik Analizi' : 'Clinical Safety Analysis'}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.refreshButton, { backgroundColor: colors.primary }]}
            onPress={onRefresh}
            disabled={isLoading}
            activeOpacity={0.8}
            // K6/O20 — ikon + metin karışımı buton: TalkBack yalnızca
            // "Analiz Et" okuyordu, butonun ne yaptığı ve yapay zeka
            // kullandığı anlaşılmıyordu. Denetimde bu butonda
            // accessibilityLabel/accessibilityRole OLMADIĞI kaydedilmişti.
            accessibilityRole="button"
            accessibilityLabel={
              isTr
                ? 'Yapay zeka ile klinik güvenlik analizi başlat'
                : 'Start AI clinical safety analysis'
            }
            accessibilityHint={
              isTr
                ? 'İlaçlarınızı yapay zeka ile çapraz analiz eder. Sonuç tıbbi tavsiye değildir.'
                : 'Cross-analyzes your medicines with AI. The result is not medical advice.'
            }
            accessibilityState={{ disabled: isLoading, busy: isLoading }}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={colors.textOnPrimary} />
            ) : (
              <>
                <Ionicons
                  name="sparkles"
                  size={16}
                  color={colors.textOnPrimary}
                  style={{ marginRight: 6 }}
                />
                <Text style={[styles.refreshButtonText, { color: colors.textOnPrimary }]}>
                  {isTr ? 'Analiz Et' : 'Analyze'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
          {isTr
            ? 'Kullandığınız tüm ilaçları, reçeteleri ve dozajları yapay zeka ile çapraz analiz ederek kişiselleştirilmiş klinik güvenlik raporu oluşturun.'
            : 'Cross-analyze all your active medications, prescriptions, and dosages with AI to generate a personalized clinical report.'}
        </Text>
      </View>

      {/* Rapor İçeriği */}
      {isLoading ? (
        <View style={[styles.loadingBox, { backgroundColor: colors.card }]}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            {isTr
              ? 'TİTCK ve FDA farmakolojik veri tabanları ile yapay zeka klinik analizi yapılıyor...'
              : 'Running AI clinical analysis against pharmacology databases...'}
          </Text>
        </View>
      ) : report ? (
        <View style={styles.reportContainer}>
          {/* Güvenlik Skoru & Özet */}
          {/* ⚠️ K6 — skor YALNIZCA analiz başarılıysa gösterilir.
              Eski kod `report ?` ile kapı kuruyordu ve `report.success` HİÇ
              okunmuyordu; yani başarısız bir analiz servis katmanının ürettiği
              yedek skorla (eskiden 80/85) hastaya GEÇERLİ BİR KLİNİK HÜKÜM
              olarak render ediliyordu. Artık servis başarısızlıkta skor
              üretmiyor (0 = "skor yok") ve kart burada hiç çizmiyor. */}
          {report.success ? (
            report.partial ? (
              // Kısmi analiz: skor YALNIZCA analiz edilen ilaçlar içindir; "Güvenli
              // Kombinasyon" gibi bütün liste hükmü verilmez, skor gizlenir.
              <View
                style={[
                  styles.scoreCard,
                  { backgroundColor: colors.card, borderColor: '#FF980050' },
                ]}
                testID="ai-clinical-partial-card"
              >
                <Text style={[styles.summaryTitle, { color: colors.text }]}>
                  {isTr ? '⚠️ Kısmi analiz' : '⚠️ Partial analysis'}
                </Text>
                {/* Risk alt kümede bulunduysa bütün listede azalamaz: skor <80 ise
                    "Dikkat"/"Yüksek Risk" hükmü, kapsamı belirten notla gösterilir.
                    ≥80 iken ise güven verici hüküm VERİLMEZ (dışarıda kalanlar bilinmiyor). */}
                {report.overallSafetyScore < 80 ? (
                  <>
                    <Text
                      style={[
                        styles.summaryTitle,
                        { color: getScoreColor(report.overallSafetyScore) },
                      ]}
                      testID="ai-clinical-partial-verdict"
                    >
                      {getVerdict(report.overallSafetyScore)}
                    </Text>
                    <Text style={[styles.summaryText, { color: colors.textSecondary }]}>
                      {isTr
                        ? 'Bu hüküm yalnızca analiz edilen ilaçlar için geçerlidir; analiz dışı kalanlar için risk bilinmiyor.'
                        : 'This verdict applies only to the analyzed medicines; the risk for the omitted ones is unknown.'}
                    </Text>
                  </>
                ) : null}
                <Text style={[styles.summaryText, { color: colors.textSecondary }]}>
                  {isTr
                    ? 'Liste çok uzun olduğu için bazı ilaçlar analize dahil edilemedi; genel güvenlik skoru gösterilmiyor.'
                    : 'Some medicines could not be included because the list is too long; no overall safety score is shown.'}
                </Text>
                {report.omittedMedicines && report.omittedMedicines.length > 0 ? (
                  <Text style={[styles.summaryText, { color: colors.text }]}>
                    {isTr ? 'Analiz dışı kalanlar: ' : 'Not analyzed: '}
                    {report.omittedMedicines.join(', ')}
                  </Text>
                ) : null}
                <Text style={[styles.summaryText, { color: colors.textSecondary }]}>
                  {report.summary}
                </Text>
              </View>
            ) : (
              <View style={[styles.scoreCard, { backgroundColor: colors.card }]}>
                <View style={styles.scoreRow}>
                  <View
                    style={[
                      styles.scoreBadge,
                      { backgroundColor: getScoreColor(report.overallSafetyScore) + '20' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.scoreNumber,
                        { color: getScoreColor(report.overallSafetyScore) },
                      ]}
                    >
                      {report.overallSafetyScore}
                    </Text>
                    <Text
                      style={[
                        styles.scoreLabel,
                        { color: getScoreColor(report.overallSafetyScore) },
                      ]}
                    >
                      /100
                    </Text>
                  </View>

                  <View style={styles.summaryContainer}>
                    <Text style={[styles.summaryTitle, { color: colors.text }]}>
                      {getVerdict(report.overallSafetyScore)}
                    </Text>
                    <Text style={[styles.summaryText, { color: colors.textSecondary }]}>
                      {report.summary}
                    </Text>
                  </View>
                </View>
              </View>
            )
          ) : (
            <View
              style={[styles.scoreCard, { backgroundColor: colors.card, borderColor: '#FF980050' }]}
            >
              <Text style={[styles.summaryTitle, { color: colors.text }]}>
                {isTr ? '⚠️ Klinik analiz tamamlanamadı' : '⚠️ Clinical analysis unavailable'}
              </Text>
              <Text style={[styles.summaryText, { color: colors.textSecondary }]}>
                {report.summary}
              </Text>
              <Text style={[styles.summaryText, { color: colors.textSecondary }]}>
                {isTr
                  ? 'Bu bir güvenlik değerlendirmesi DEĞİLDİR. İlaçlarınızın etkileşimini eczacınıza veya hekiminize danışın.'
                  : 'This is NOT a safety assessment. Ask your pharmacist or doctor about your medicine interactions.'}
              </Text>
            </View>
          )}

          {/* Kritik Uyarılar */}
          {report.criticalAlerts && report.criticalAlerts.length > 0 ? (
            <View
              style={[
                styles.sectionBox,
                { backgroundColor: '#F4433615', borderColor: '#F4433630' },
              ]}
            >
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionHeaderIcon}>🚨</Text>
                <Text style={[styles.sectionHeaderTitle, { color: colors.error }]}>
                  {isTr ? 'Kritik Etkileşim Uyarıları' : 'Critical Interaction Alerts'}
                </Text>
              </View>
              {report.criticalAlerts.map((alert, idx) => (
                <View key={idx} style={styles.bulletRow}>
                  <Text style={[styles.bulletDot, { color: colors.error }]}>•</Text>
                  <Text style={[styles.bulletText, { color: colors.text }]}>{alert}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {/* Besin & İçecek Uyarıları */}
          {report.foodDrinkWarnings && report.foodDrinkWarnings.length > 0 ? (
            <View style={styles.foodWarningsContainer}>
              <Text style={[styles.subSectionTitle, { color: colors.text }]}>
                {isTr ? '🥗 AI Besin & İçecek Rehberi' : '🥗 AI Dietary Guidelines'}
              </Text>
              {report.foodDrinkWarnings.map((fw, idx) => {
                const sColor = getSeverityColor(fw.severity || 'moderate');
                return (
                  <View
                    key={idx}
                    style={[
                      styles.foodCard,
                      {
                        backgroundColor: colors.card,
                        borderColor: sColor + '30',
                      },
                    ]}
                  >
                    <View style={styles.foodCardHeader}>
                      <Text style={[styles.foodName, { color: colors.text }]}>{fw.food}</Text>
                      <Text style={[styles.affectedMed, { color: colors.primary }]}>
                        {fw.affectedMedicine}
                      </Text>
                    </View>
                    <Text style={[styles.foodWarningText, { color: colors.textSecondary }]}>
                      {fw.warning}
                    </Text>
                    {fw.timingRule ? (
                      <View style={[styles.aiTimingBox, { backgroundColor: colors.background }]}>
                        <Text style={styles.aiTimingIcon}>⏰</Text>
                        <Text style={[styles.aiTimingText, { color: colors.text }]}>
                          {fw.timingRule}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ) : null}

          {/* Yaşam Tarzı & Klinik İpuçları */}
          {report.lifestyleTips && report.lifestyleTips.length > 0 ? (
            <View
              style={[
                styles.sectionBox,
                { backgroundColor: colors.primary + '15', borderColor: colors.primary + '30' },
              ]}
            >
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionHeaderIcon}>💡</Text>
                <Text style={[styles.sectionHeaderTitle, { color: primaryTintInk(colors) }]}>
                  {isTr ? 'Klinik Yaşam & Kullanım İpuçları' : 'Lifestyle & Clinical Tips'}
                </Text>
              </View>
              {report.lifestyleTips.map((tip, idx) => (
                <View key={idx} style={styles.bulletRow}>
                  <Text style={[styles.bulletDot, { color: primaryTintInk(colors) }]}>•</Text>
                  <Text style={[styles.bulletText, { color: colors.text }]}>{tip}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {/* ⚠️ K6 — ZORUNLU FERAGAT METNİ.
              Denetimde bu kartta HİÇBİR "hekime/eczacıya danışın" veya
              "tıbbi tavsiye değildir" ibaresi yoktu (grep ile doğrulanmıştı);
              tek AI işareti model adını yazan rozetti. Oysa kart
              "🚨 Kritik Etkileşim Uyarıları", ⏰ zamanlama kuralları
              ("ilaç saatinden 2 saat önce süt almayınız") ve 0-100 bir
              "güvenlik skoru" gösteriyor — ve prompt modeli "klinik
              farmakolog ve tıp doktoru" olarak sunmaya yönlendiriyor.
              Yaşlı bir kullanıcı halüsinasyon olmuş bir talimatı hekim
              talimatı sanabilir. Feragat, analiz BAŞARILI olsa bile her
              zaman görünür. */}
          <View
            style={{
              marginTop: 16,
              padding: 12,
              borderRadius: 10,
              backgroundColor: '#FF980015',
              borderWidth: 1,
              borderColor: '#FF980040',
            }}
          >
            <Text
              style={{ color: colors.text, fontSize: 14, lineHeight: 20 }}
              accessibilityRole="text"
            >
              {isTr
                ? '⚕️ Bu rapor yapay zeka tarafından üretilmiştir ve TIBBİ TAVSİYE DEĞİLDİR. Yapay zeka hatalı veya eksik bilgi üretebilir. İlaçlarınızla, dozlarınızla veya beslenmenizle ilgili herhangi bir değişiklik yapmadan ÖNCE hekiminize veya eczacınıza danışın.'
                : '⚕️ This report is generated by artificial intelligence and is NOT MEDICAL ADVICE. AI can produce incorrect or incomplete information. BEFORE making any change to your medicines, doses or diet, consult your doctor or pharmacist.'}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
};

/** Rozet/çip/overline metinleri için taban: 12sp (gövde metni MIN_FONT_SIZE = 14). */
const BADGE_FONT_SIZE = 12;

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  heroCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  heroTitleRow: {
    flex: 1,
    marginRight: 10,
  },
  aiBadge: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '700',
    color: '#8A2BE2',
    marginBottom: 2,
  },
  heroTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  heroSubtitle: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 19,
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  refreshButtonText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
  },
  loadingBox: {
    padding: 30,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: MIN_FONT_SIZE,
    textAlign: 'center',
    lineHeight: 19,
  },
  reportContainer: {
    marginTop: 4,
  },
  scoreCard: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 14,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scoreBadge: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  scoreNumber: {
    fontSize: 22,
    fontWeight: '800',
  },
  scoreLabel: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '600',
  },
  summaryContainer: {
    flex: 1,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  summaryText: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 19,
  },
  sectionBox: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionHeaderIcon: {
    fontSize: 18,
    marginRight: 8,
  },
  sectionHeaderTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  bulletDot: {
    fontSize: 16,
    marginRight: 8,
    lineHeight: 20,
  },
  bulletText: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 22,
    flex: 1,
  },
  foodWarningsContainer: {
    marginBottom: 14,
  },
  subSectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 10,
  },
  foodCard: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  foodCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  foodName: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '700',
  },
  affectedMed: {
    flexShrink: 1,
    marginLeft: 8,
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '700',
  },
  foodWarningText: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 19,
    marginBottom: 8,
  },
  aiTimingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
  },
  aiTimingIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  aiTimingText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
    flex: 1,
  },
});
