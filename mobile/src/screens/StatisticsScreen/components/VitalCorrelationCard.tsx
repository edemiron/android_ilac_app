/**
 * VitalCorrelationCard.tsx — Vital Sağlık Bulguları & İlaç Korelasyon Kartı
 *
 * Tansiyon (sistolik/diyastolik), kan şekeri ve nabız ölçümlerini ilaç kullanım
 * disipliniyle yan yana gösterir; nedensellik iddiası yapmaz (v2.0.0).
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSymptomStore } from '../../../stores/symptomStore';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import type { Medicine } from '../../../types';
import { MIN_TOUCH_TARGET, MIN_FONT_SIZE } from '../../../theme/a11y';
import { useLargeFontScale } from '../../../hooks/useLargeFontScale';
import { hexAlpha, inkOnTint } from '../../../theme/primaryTint';

interface VitalCorrelationCardProps {
  /** Şu an kullanılmıyor; API uyumluluğu için korunur. */
  medicines: Medicine[];
  overallAdherenceRate: number;
  onOpenRecordVital: () => void;
  colors: ThemeColors;
  isDark: boolean;
  language: 'tr' | 'en';
}

export type BloodPressureStage = 'optimal' | 'normal' | 'stage1' | 'stage2';

/**
 * Sistolik ve diyastolik değerlerden TEK bir evre üretir; iki değerden hangisi
 * daha yüksek evredeyse o geçerlidir (VEYA mantığı). Eşikler: Evre 2 >=140 veya >=90,
 * Evre 1 130-139 veya 80-89, Normal 120-129 ve <80, Optimal <120 ve <80.
 */
export function classifyBloodPressure(systolic: number, diastolic: number): BloodPressureStage {
  if (systolic >= 140 || diastolic >= 90) return 'stage2';
  if (systolic >= 130 || diastolic >= 80) return 'stage1';
  if (systolic >= 120) return 'normal';
  return 'optimal';
}

export type VitalInsightTone = 'info' | 'caution' | 'alert';

interface VitalInsightInput {
  stage: BloodPressureStage | null;
  avgSystolic: number | null;
  avgDiastolic: number | null;
  adherenceRate: number;
}

/**
 * Tansiyon evresine, sonra ilaç uyumuna göre içgörü metni üretir (saf fonksiyon).
 * Nedensellik iddiası YAPMAZ ("uyumunuz tansiyonu dengede tutuyor" gibi); Evre 2'de uyumdan
 * bağımsız olarak hekime yönlendirir ve dozu kendi başına değiştirmemeyi söyler.
 * Metinler klinik danışman onayından geçmedi; teşhis içermez, yalnız evre etiketi + yönlendirme.
 */
export function buildVitalInsight(input: VitalInsightInput): {
  tr: string;
  en: string;
  tone: VitalInsightTone;
} {
  const { stage, avgSystolic, avgDiastolic, adherenceRate } = input;
  const rate = Math.round(adherenceRate);
  const bp = `${avgSystolic}/${avgDiastolic} mmHg`;
  const lowAdherence = rate < 80;

  if (stage === null) {
    return {
      tr: 'Tansiyon veya şeker ölçümlerinizi kaydederek ilaç alımınızla etkilerini izleyin.',
      en: 'Log blood pressure or glucose to monitor correlation with your medication intake.',
      tone: 'info',
    };
  }

  if (stage === 'stage2') {
    return {
      tr:
        `Ortalama tansiyonunuz ${bp}, Evre 2 yüksek aralığında. Bu ölçümleri hekiminizle paylaşın; ilaç dozunuzu kendiniz değiştirmeyin.` +
        (lowAdherence ? ` İlaç uyumunuz da %80'in altında (%${rate}).` : ''),
      en:
        `Your average blood pressure ${bp} is in the Stage 2 high range. Share these readings with your doctor; do not change your dose on your own.` +
        (lowAdherence ? ` Your adherence is also below 80% (${rate}%).` : ''),
      tone: 'alert',
    };
  }

  if (stage === 'stage1') {
    return {
      tr:
        `Ortalama tansiyonunuz ${bp}, Evre 1 yüksek aralığında. Ölçümlerinizi bir sonraki kontrolünüzde hekiminizle değerlendirin.` +
        (lowAdherence ? ' Dozları aksatmak tansiyon kontrolünü zorlaştırabilir.' : ''),
      en:
        `Your average blood pressure ${bp} is in the Stage 1 high range. Review these readings with your doctor at your next check-up.` +
        (lowAdherence ? ' Missing doses can make blood pressure harder to control.' : ''),
      tone: 'caution',
    };
  }

  // optimal / normal
  if (lowAdherence) {
    return {
      tr: `İlaç uyumunuz %80'in altında (%${rate}). Dozları aksatmak tansiyon kontrolünü zorlaştırabilir; zorlanıyorsanız hekiminize danışın.`,
      en: `Your adherence is below 80% (${rate}%). Missing doses can make blood pressure harder to control; talk to your doctor if you are struggling.`,
      tone: 'caution',
    };
  }
  return {
    tr: `Bu dönemde ilaç uyumunuz %${rate}, ortalama tansiyonunuz ${bp}. Ölçmeye ve ilaçlarınızı düzenli almaya devam edin.`,
    en: `Adherence this period: ${rate}%. Average blood pressure: ${bp}. Keep measuring and taking your medicines as prescribed.`,
    tone: 'info',
  };
}

const BP_STAGE_LABELS: Record<BloodPressureStage, { tr: string; en: string; color: string }> = {
  optimal: { tr: 'Optimal', en: 'Optimal', color: '#10B981' },
  normal: { tr: 'Normal', en: 'Normal', color: '#3B82F6' },
  stage1: { tr: 'Evre 1 Yüksek', en: 'Stage 1 High', color: '#F59E0B' },
  stage2: { tr: 'Evre 2 Yüksek', en: 'Stage 2 High', color: '#EF4444' },
};

/** Rozet zemini = durum rengi + '20'; altındaki ölçüm kutusu (açık #F8FAFC / koyu ~#0F172A-#1E293B). */
const BADGE_TINT = '20';
const BADGE_SURFACES_LIGHT = ['#F8FAFC'];
const BADGE_SURFACES_DARK = ['#0F172A', '#1E293B'];

/**
 * Rozet yazı rengi: durum renkleri (#10B981 2,5:1, #F59E0B 2,1:1, #3B82F6 3,3:1, gri ölçüm yok)
 * tonlu zeminlerinde AA'yı geçmiyordu; ton korunarak >= 4,5:1'e türetilir.
 */
function vitalBadgeInk(color: string, isDark: boolean, tint: string = BADGE_TINT): string {
  const surfaces = isDark ? BADGE_SURFACES_DARK : BADGE_SURFACES_LIGHT;
  return inkOnTint(color, hexAlpha(tint), ...surfaces);
}

const INSIGHT_TONE_STYLES: Record<
  VitalInsightTone,
  { bgDark: string; bgLight: string; textDark: string; textLight: string; icon: string }
> = {
  info: {
    bgDark: 'rgba(16, 185, 129, 0.1)',
    bgLight: '#ECFDF5',
    textDark: '#A7F3D0',
    textLight: '#065F46',
    icon: 'information-circle',
  },
  caution: {
    bgDark: 'rgba(245,158,11,0.12)',
    bgLight: '#FFFBEB',
    textDark: '#FDE68A',
    textLight: '#92400E',
    icon: 'warning',
  },
  alert: {
    bgDark: 'rgba(239,68,68,0.12)',
    bgLight: '#FEF2F2',
    textDark: '#FECACA',
    textLight: '#991B1B',
    icon: 'alert-circle',
  },
};

export function VitalCorrelationCard({
  overallAdherenceRate,
  onOpenRecordVital,
  colors,
  isDark,
  language,
}: VitalCorrelationCardProps) {
  const isTr = language === 'tr';
  // Buyuk yazi olceginde 3 dar sutun etiketleri hece hece kiriyor: kutulari alt alta, tam genislikte yigar.
  const largeFont = useLargeFontScale();
  const logs = useSymptomStore(s => s.logs);

  // Vital hesaplamaları
  const bpLogs = logs.filter(l => l.type === 'blood_pressure' && l.systolic && l.diastolic);
  const glucoseLogs = logs.filter(l => l.type === 'blood_sugar' && l.glucose);
  const pulseLogs = logs.filter(
    l => (l.type === 'blood_pressure' || l.type === 'heart_rate') && l.pulse
  );

  const avgSystolic = bpLogs.length
    ? Math.round(bpLogs.reduce((acc, curr) => acc + (curr.systolic || 0), 0) / bpLogs.length)
    : null;
  const avgDiastolic = bpLogs.length
    ? Math.round(bpLogs.reduce((acc, curr) => acc + (curr.diastolic || 0), 0) / bpLogs.length)
    : null;
  const avgGlucose = glucoseLogs.length
    ? Math.round(
        glucoseLogs.reduce((acc, curr) => acc + (curr.glucose || 0), 0) / glucoseLogs.length
      )
    : null;
  const avgPulse = pulseLogs.length
    ? Math.round(pulseLogs.reduce((acc, curr) => acc + (curr.pulse || 0), 0) / pulseLogs.length)
    : null;

  // Klinik tansiyon değerlendirmesi
  const stage =
    avgSystolic && avgDiastolic ? classifyBloodPressure(avgSystolic, avgDiastolic) : null;
  let bpStatusTr = 'Ölçüm Yok';
  let bpStatusEn = 'No Data';
  let bpColor = colors.textMuted;
  if (stage) {
    const bp = BP_STAGE_LABELS[stage];
    bpStatusTr = bp.tr;
    bpStatusEn = bp.en;
    bpColor = stage === 'stage2' ? colors.error : bp.color;
  }

  const bpInk = vitalBadgeInk(bpColor, isDark);
  const glucoseOk = avgGlucose !== null && avgGlucose <= 100;
  const glucoseInk = avgGlucose
    ? vitalBadgeInk(glucoseOk ? '#10B981' : '#F59E0B', isDark)
    : vitalBadgeInk(colors.textMuted, isDark, '1A');
  const pulseInk = vitalBadgeInk('#3B82F6', isDark);

  // İçgörü metni (nedensellik iddiası yok; bkz. buildVitalInsight)
  const insight = buildVitalInsight({
    stage,
    avgSystolic,
    avgDiastolic,
    adherenceRate: overallAdherenceRate,
  });
  const insightStyle = INSIGHT_TONE_STYLES[insight.tone];
  const insightBg = isDark ? insightStyle.bgDark : insightStyle.bgLight;
  const insightColor = isDark ? insightStyle.textDark : insightStyle.textLight;

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.card,
          {
            backgroundColor: isDark ? 'rgba(30, 41, 59, 0.7)' : '#FFFFFF',
            borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0',
          },
        ]}
      >
        {/* Kart Başlığı */}
        <View style={[styles.header, largeFont && styles.headerStacked]}>
          <View style={styles.headerLeft}>
            <View style={styles.iconCircle}>
              <Ionicons name="pulse" size={20} color="#10B981" />
            </View>
            <View style={styles.headerTexts}>
              <Text style={[styles.title, { color: colors.text }]}>
                {isTr ? 'Vital Bulgular & Korelasyon' : 'Vitals & Medication Trend'}
              </Text>
              <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                {isTr ? 'Tansiyon, Şeker ve Nabız Özeti' : 'BP, Glucose & Pulse Summary'}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.addBtn,
              largeFont && styles.addBtnStacked,
              { backgroundColor: colors.primary },
            ]}
            onPress={onOpenRecordVital}
            accessibilityLabel={isTr ? 'Yeni Ölçüm Ekle' : 'Add Measurement'}
          >
            <Ionicons name="add" size={16} color={colors.textOnPrimary} />
            <Text style={[styles.addBtnText, { color: colors.textOnPrimary }]}>
              {isTr ? 'Ölçüm Ekle' : 'Log Vital'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Ölçüm İstatistik Izgarası */}
        <View style={[styles.metricsGrid, largeFont && styles.metricsGridStacked]}>
          {/* 1. Tansiyon */}
          <View
            style={[
              styles.metricBox,
              largeFont && styles.metricBoxStacked,
              { backgroundColor: isDark ? 'rgba(15, 23, 42, 0.6)' : '#F8FAFC' },
            ]}
          >
            <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
              {isTr ? 'Tansiyon (Ort.)' : 'Blood Pressure'}
            </Text>
            <Text style={[styles.metricValue, { color: colors.text }]}>
              {avgSystolic && avgDiastolic ? `${avgSystolic}/${avgDiastolic}` : '—'}
              <Text style={styles.unitText}> mmHg</Text>
            </Text>
            <View style={[styles.badge, { backgroundColor: `${bpColor}20` }]}>
              <Text style={[styles.badgeText, { color: bpInk }]}>
                {isTr ? bpStatusTr : bpStatusEn}
              </Text>
            </View>
          </View>

          {/* 2. Kan Şekeri */}
          <View
            style={[
              styles.metricBox,
              largeFont && styles.metricBoxStacked,
              { backgroundColor: isDark ? 'rgba(15, 23, 42, 0.6)' : '#F8FAFC' },
            ]}
          >
            <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
              {isTr ? 'Açlık Şekeri' : 'Blood Sugar'}
            </Text>
            <Text style={[styles.metricValue, { color: colors.text }]}>
              {avgGlucose ? avgGlucose : '—'}
              <Text style={styles.unitText}> mg/dL</Text>
            </Text>
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: avgGlucose
                    ? avgGlucose <= 100
                      ? '#10B98120'
                      : '#F59E0B20'
                    : 'rgba(150, 150, 150, 0.1)',
                },
              ]}
            >
              <Text style={[styles.badgeText, { color: glucoseInk }]}>
                {avgGlucose
                  ? avgGlucose <= 100
                    ? isTr
                      ? 'Normal'
                      : 'Normal'
                    : isTr
                      ? 'Takip Önerilir'
                      : 'Follow up'
                  : isTr
                    ? 'Ölçüm Yok'
                    : 'No Data'}
              </Text>
            </View>
          </View>

          {/* 3. Nabız */}
          <View
            style={[
              styles.metricBox,
              largeFont && styles.metricBoxStacked,
              { backgroundColor: isDark ? 'rgba(15, 23, 42, 0.6)' : '#F8FAFC' },
            ]}
          >
            <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
              {isTr ? 'Kalp Hızı' : 'Heart Rate'}
            </Text>
            <Text style={[styles.metricValue, { color: colors.text }]}>
              {avgPulse ? avgPulse : '—'}
              <Text style={styles.unitText}> bpm</Text>
            </Text>
            <View style={[styles.badge, { backgroundColor: '#3B82F620' }]}>
              <Text style={[styles.badgeText, { color: pulseInk }]}>
                {avgPulse ? (isTr ? 'Ortalama' : 'Average') : isTr ? 'Ölçüm Yok' : 'No Data'}
              </Text>
            </View>
          </View>
        </View>

        {/* Klinik Korelasyon İçgörü Şeridi */}
        <View
          style={[styles.insightBanner, { backgroundColor: insightBg }]}
          accessibilityRole="text"
          accessibilityLiveRegion={insight.tone === 'alert' ? 'polite' : undefined}
        >
          <Ionicons
            name={insightStyle.icon}
            size={16}
            color={insightColor}
            style={{ marginTop: 2 }}
          />
          <Text style={[styles.insightText, { color: insightColor }]}>
            {isTr ? insight.tr : insight.en}
          </Text>
        </View>
      </View>
    </View>
  );
}

/** Rozet/çip/overline metinleri için taban: 12sp (gövde metni MIN_FONT_SIZE = 14). */
const BADGE_FONT_SIZE = 12;

const styles = StyleSheet.create({
  // Diger Istatistik kartlariyla ayni yatay kenar boslugu (16dp)
  container: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    rowGap: 10,
    columnGap: 8,
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    minWidth: 0,
  },
  // Büyük yazı: başlık grubu tam satırı alır, düğme altına iner (ekran dışına itilmez).
  headerStacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
    flexWrap: 'nowrap',
  },
  headerTexts: {
    flexShrink: 1,
    minWidth: 0,
    marginLeft: 10,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  addBtnStacked: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  addBtnText: {
    flexShrink: 1,
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
    marginLeft: 4,
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  metricsGridStacked: {
    flexDirection: 'column',
  },
  // Dikey yiginda flex:1 (basis 0) otomatik yukseklikli kapta kutuyu cokertir: icerige gore buyut.
  metricBoxStacked: {
    flex: 0,
    alignSelf: 'stretch',
  },
  metricBox: {
    flex: 1,
    borderRadius: 14,
    padding: 10,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'center',
  },
  metricValue: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 6,
  },
  unitText: {
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '500',
  },
  badge: {
    maxWidth: '100%',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    flexShrink: 1,
    textAlign: 'center',
    fontSize: BADGE_FONT_SIZE,
    fontWeight: '700',
  },
  insightBanner: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 10,
    gap: 8,
    alignItems: 'flex-start',
  },
  insightText: {
    flex: 1,
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '500',
  },
});
