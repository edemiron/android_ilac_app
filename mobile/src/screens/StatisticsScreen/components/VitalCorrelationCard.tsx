/**
 * Rapor görünümünün ölçüm bölümü: tansiyon, kan şekeri ve nabız ortalamaları, raporun dönemiyle
 * aynı günlerden. İlaç uyumuyla yan yana durur; nedensellik iddiası yapmaz.
 */
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { SectionHeading } from '../../../components/common/SectionHeading';
import { useTheme, type ThemeColors } from '../../../contexts/ThemeContext';
import { useSymptomStore } from '../../../stores/symptomStore';
import { getMenuColors, MENU } from '../../../theme/menu';
import { pillboxType } from '../../../theme/pillboxType';
import type { CalendarCopy } from '../copy';
import { reportRange, type ReportDays } from '../report';
import { Group } from './Group';

interface VitalCorrelationCardProps {
  adherenceRate: number | null;
  days: ReportDays;
  now: Date;
  copy: CalendarCopy;
  language: string;
  senior: boolean;
  onAdd: () => void;
}

type BloodPressureStage = 'optimal' | 'normal' | 'stage1' | 'stage2';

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

type VitalInsightTone = 'info' | 'caution' | 'alert';

interface VitalInsightInput {
  stage: BloodPressureStage | null;
  avgSystolic: number | null;
  avgDiastolic: number | null;
  /** Dönemde doz kaydı yoksa `null`; uyumdan hiç söz edilmez. */
  adherenceRate: number | null;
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
  const rate = adherenceRate === null ? null : Math.round(adherenceRate);
  const bp = `${avgSystolic}/${avgDiastolic} mmHg`;
  const lowAdherence = rate !== null && rate < 80;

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
  if (rate === null) {
    return {
      tr: `Bu dönemde ortalama tansiyonunuz ${bp}. Ölçmeye ve ilaçlarınızı düzenli almaya devam edin.`,
      en: `Average blood pressure this period: ${bp}. Keep measuring and taking your medicines as prescribed.`,
      tone: 'info',
    };
  }
  return {
    tr: `Bu dönemde ilaç uyumunuz %${rate}, ortalama tansiyonunuz ${bp}. Ölçmeye ve ilaçlarınızı düzenli almaya devam edin.`,
    en: `Adherence this period: ${rate}%. Average blood pressure: ${bp}. Keep measuring and taking your medicines as prescribed.`,
    tone: 'info',
  };
}

const STAGES: Record<BloodPressureStage, { tr: string; en: string; tone: VitalInsightTone }> = {
  optimal: { tr: 'Optimal', en: 'Optimal', tone: 'info' },
  normal: { tr: 'Normal', en: 'Normal', tone: 'info' },
  stage1: { tr: 'Evre 1 Yüksek', en: 'Stage 1 High', tone: 'caution' },
  stage2: { tr: 'Evre 2 Yüksek', en: 'Stage 2 High', tone: 'alert' },
};

function toneLook(tone: VitalInsightTone, colors: ThemeColors) {
  switch (tone) {
    case 'info':
      return {
        icon: 'information-circle',
        surface: colors.successContainer,
        ink: colors.onSuccessContainer,
      };
    case 'caution':
      return {
        icon: 'warning',
        surface: colors.warningContainer,
        ink: colors.onWarningContainer,
      };
    default:
      return { icon: 'alert-circle', surface: colors.errorContainer, ink: colors.onErrorContainer };
  }
}

function average(values: (number | undefined)[]): number | null {
  const known = values.filter((value): value is number => !!value);
  return known.length
    ? Math.round(known.reduce((sum, value) => sum + value, 0) / known.length)
    : null;
}

interface MeasurementProps {
  name: string;
  amount: string;
  tag?: { text: string; tone: VitalInsightTone };
  senior: boolean;
}

function Measurement({ name, amount, tag, senior }: MeasurementProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const look = tag && toneLook(tag.tone, colors);
  return (
    <View
      style={styles.measurement}
      accessible
      accessibilityLabel={[name, amount, tag?.text].filter(Boolean).join(', ')}
    >
      <View style={styles.texts}>
        <Text style={[pillboxType(15, senior), { color: menu.secondaryText }]}>{name}</Text>
        <Text style={[pillboxType(19, senior), styles.amount, { color: menu.label }]}>
          {amount}
        </Text>
      </View>
      {tag && look && (
        <Text
          style={[
            pillboxType(14, senior),
            styles.tag,
            { backgroundColor: look.surface, color: look.ink },
          ]}
        >
          {tag.text}
        </Text>
      )}
    </View>
  );
}

export function VitalCorrelationCard({
  adherenceRate,
  days,
  now,
  copy,
  language,
  senior,
  onAdd,
}: VitalCorrelationCardProps) {
  const { colors } = useTheme();
  const { start, end } = reportRange(days, now);
  const logs = useSymptomStore(state => state.logs).filter(({ timestamp }) => {
    const time = new Date(timestamp);
    return time >= start && time <= end;
  });

  const bloodPressures = logs.filter(
    log => log.type === 'blood_pressure' && log.systolic && log.diastolic
  );
  const avgSystolic = average(bloodPressures.map(({ systolic }) => systolic));
  const avgDiastolic = average(bloodPressures.map(({ diastolic }) => diastolic));
  const avgGlucose = average(
    logs.filter(({ type }) => type === 'blood_sugar').map(({ glucose }) => glucose)
  );
  const avgPulse = average(
    logs
      .filter(({ type }) => type === 'blood_pressure' || type === 'heart_rate')
      .map(({ pulse }) => pulse)
  );

  const stage =
    avgSystolic && avgDiastolic ? classifyBloodPressure(avgSystolic, avgDiastolic) : null;
  const lang = language === 'tr' ? 'tr' : 'en';
  const insight = buildVitalInsight({ stage, avgSystolic, avgDiastolic, adherenceRate });
  const insightLook = toneLook(insight.tone, colors);

  return (
    <View style={styles.section}>
      <SectionHeading title={copy.measurements} detail={copy.lastDays(days)} senior={senior} />
      <Group>
        {stage && (
          <Measurement
            name={copy.averageBloodPressure}
            amount={`${avgSystolic}/${avgDiastolic} mmHg`}
            tag={{ text: STAGES[stage][lang], tone: STAGES[stage].tone }}
            senior={senior}
          />
        )}
        {avgGlucose !== null && (
          <Measurement
            name={copy.averageGlucose}
            amount={`${avgGlucose} mg/dL`}
            tag={
              avgGlucose <= 100
                ? { text: 'Normal', tone: 'info' }
                : { text: lang === 'tr' ? 'Takip Önerilir' : 'Follow up', tone: 'caution' }
            }
            senior={senior}
          />
        )}
        {avgPulse !== null && (
          <Measurement
            name={copy.averagePulse}
            amount={`${avgPulse} ${copy.pulseUnit}`}
            senior={senior}
          />
        )}
      </Group>
      {/* Tansiyon yokken yalnız "ölçüm kaydedin" der; şeker ya da nabız kaydedildiyse gerekmez. */}
      {(stage || (avgGlucose === null && avgPulse === null)) && (
        <View
          style={[styles.insight, { backgroundColor: insightLook.surface }]}
          accessible
          accessibilityLiveRegion={insight.tone === 'alert' ? 'polite' : undefined}
        >
          <Ionicons name={insightLook.icon} size={20} color={insightLook.ink} />
          <Text style={[pillboxType(15, senior), styles.insightText, { color: insightLook.ink }]}>
            {insight[lang]}
          </Text>
        </View>
      )}
      <ClinicalButton title={copy.addMeasurement} onPress={onAdd} icon="add" variant="secondary" />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  measurement: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 12,
    rowGap: 6,
    paddingVertical: 12,
  },
  texts: {
    flexShrink: 1,
  },
  amount: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  tag: {
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: MENU.radius.action,
    overflow: 'hidden',
  },
  insight: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: MENU.radius.group,
  },
  insightText: {
    flex: 1,
  },
});
