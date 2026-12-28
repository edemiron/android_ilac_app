import { View, Text, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import type { Medicine } from '../../../types';
import type { TranslationKey } from '../../../contexts/LanguageContext';
import {
  detectFoodInteractions,
  FOOD_INTERACTION_DETAILS,
} from '../../../utils/clinicalSafetyEngine';
import { useSeniorMode } from '../../../hooks/useSeniorMode';
import {
  ALARM_ACTION_SURFACE,
  ALARM_ACTION_TEXT,
  MIN_TOUCH_TARGET,
  SENIOR_TOUCH_TARGET,
  seniorFontSize,
  withSeniorStyle,
} from '../../../theme/a11y';
import { getAlarmInk, type AlarmInk } from '../../../theme/alarmInk';
import { pickOnColor } from '../../../theme/contrast';

/** Hayati ilaç rozeti zemini; yazı/ikon rengi zeminden hesaplanır (kırmızı üstünde beyaz 4,83:1). */
const CRITICAL_BADGE_BG = '#DC2626';
const CRITICAL_BADGE_INK = pickOnColor(CRITICAL_BADGE_BG);

interface AlarmMedicineCardProps {
  medicine: Medicine;
  pulseAnim: Animated.Value;
  instructionDisplayText: string | null;
  /** v1.8.7: talimat rozetinin ikon adi (bkz. helpers.getInstructionIcon). */
  instructionIconName?: string | null;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  onOpenMissedDoseGuide?: () => void;
  /**
   * Telefon kilitli ve gizlilik ayari acik: ad, doz ve ilaca ozgu rozetler
   * gosterilmez (bkz. useLockScreenConcealment).
   */
  concealed?: boolean;
  language?: string;
  /** Zemine (ilaç rengi) göre okunur mürekkep. Verilmezse `medicine.color`'dan türetilir. */
  ink?: AlarmInk;
}

export function AlarmMedicineCard({
  medicine,
  pulseAnim,
  instructionDisplayText,
  instructionIconName,
  t,
  onOpenMissedDoseGuide,
  concealed = false,
  language = 'tr',
  ink: inkProp,
}: AlarmMedicineCardProps) {
  const senior = useSeniorMode();
  const ink = inkProp ?? getAlarmInk(medicine.color);
  const foodInteractions = concealed
    ? []
    : medicine.foodInteractions ||
      detectFoodInteractions(medicine.name, medicine.activeIngredients, medicine.category);

  return (
    <View style={styles.medicineSection}>
      <Animated.View
        style={[
          styles.iconContainer,
          { backgroundColor: ink.iconDisc, transform: [{ scale: pulseAnim }] },
        ]}
      >
        {/*
          v1.8.7: hero gorseli bir emoji karakteriydi (U+1F48A). Emoji
          render'i cihazin emoji fontuna bagli — eksikse bos kutu cizilir ve
          alarm ekraninin ortasinda bos bir kare kalirdi. Ikon fontu APK
          icinde geldigi icin her cihazda ayni cizilir. TalkBack'ten gizli:
          ustundeki "Ilac zamani!" basligi zaten anlami tasiyor.
        */}
        <MaterialCommunityIcons
          name="pill"
          size={72}
          color={ink.text}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      </Animated.View>

      <Text style={[styles.alarmTitle, { color: ink.text }]}>{t('alarm_time_to_take')}</Text>
      {concealed ? (
        <Text style={styles.dosageText}>
          {language === 'tr'
            ? 'İlacın adını görmek için telefonun kilidini açın'
            : 'Unlock your phone to see the medicine name'}
        </Text>
      ) : (
        <>
          <Text style={[styles.medicineName, { color: ink.text }]}>{medicine.name}</Text>
          {medicine.dosage?.trim() ? (
            <Text style={styles.dosageText}>{medicine.dosage}</Text>
          ) : null}
        </>
      )}

      {/* Hayati / Kritik İlaç Rozeti */}
      {!concealed && medicine.isCritical && (
        <View style={styles.criticalBadge}>
          <Ionicons
            name="shield-checkmark"
            size={16}
            color={CRITICAL_BADGE_INK}
            style={{ marginRight: 6 }}
          />
          {/* v1.8.7: bastaki siren emojisi KALDIRILDI — solundaki kalkan
              ikonu ayni isi zaten yapiyordu, emoji MUKERRERDI. */}
          <Text style={styles.criticalBadgeText}>Hayati İlaç — Israrlı Alarm & Ses Kalkanı</Text>
        </View>
      )}

      <View style={styles.badgesWrapper}>
        {!concealed && instructionDisplayText && (
          <View style={[styles.instructionBadge, { backgroundColor: ink.chipSurface }]}>
            {instructionIconName ? (
              <Ionicons
                name={instructionIconName}
                size={14}
                color={ink.text}
                style={{ marginRight: 6 }}
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
            ) : null}
            <Text style={[styles.instructionText, { color: ink.text }]}>
              {instructionDisplayText}
            </Text>
          </View>
        )}

        {/* Gıda & Kullanım Rozetleri */}
        {foodInteractions.map(type => {
          const info = FOOD_INTERACTION_DETAILS[type];
          if (!info) return null;
          return (
            <View
              key={type}
              style={[
                styles.foodBadge,
                { backgroundColor: ink.chipSurface, borderColor: ink.chipBorder },
              ]}
            >
              <Text style={[styles.foodBadgeText, { color: ink.text }]}>
                {info.icon} {info.titleTr}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Kaçırılan Doz Klinik Rehberlik Butonu */}
      {onOpenMissedDoseGuide && (
        <TouchableOpacity
          style={withSeniorStyle(styles.missedDoseButton, seniorStyles.missedDoseButton, senior)}
          onPress={onOpenMissedDoseGuide}
          activeOpacity={0.8}
        >
          <Ionicons
            name="help-circle-outline"
            size={16}
            color={ALARM_ACTION_TEXT}
            style={{ marginRight: 6 }}
          />
          <Text
            style={withSeniorStyle(
              styles.missedDoseButtonText,
              seniorStyles.missedDoseButtonText,
              senior
            )}
          >
            {language === 'tr'
              ? 'Geç mi Kaldım? Ne Yapmalıyım?'
              : 'Running late? What should I do?'}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  medicineSection: {
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
  },
  alarmTitle: {
    fontSize: 24,
    fontWeight: '300',
    marginBottom: 16,
  },
  medicineName: {
    fontSize: 36,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  // Zemin ilacın rengi (rastgele) olduğundan doz etiketi opak koyu hapta durur
  // (AA >= 4,5:1; kırmızı zeminde düz beyaz yazı 2,5:1 idi).
  dosageText: {
    fontSize: 20,
    color: ALARM_ACTION_TEXT,
    backgroundColor: ALARM_ACTION_SURFACE,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
    textAlign: 'center',
    marginBottom: 20,
  },
  instructionBadge: {
    // v1.8.7: rozet artik ikon + metin tasiyor.
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  instructionText: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  badgesWrapper: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 16,
  },
  foodBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  foodBadgeText: {
    fontSize: 14,
    fontWeight: '700',
  },
  missedDoseButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: MIN_TOUCH_TARGET,
    backgroundColor: ALARM_ACTION_SURFACE,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  missedDoseButtonText: {
    color: ALARM_ACTION_TEXT,
    fontSize: 14,
    fontWeight: '700',
  },
  criticalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CRITICAL_BADGE_BG,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: CRITICAL_BADGE_INK,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  criticalBadgeText: {
    color: CRITICAL_BADGE_INK,
    flexShrink: 1,
    fontSize: 14,
    fontWeight: '800',
  },
});

/**
 * Kolay Mod: "Geç mi Kaldım?" düğmesi >= 56dp, metni büyür. İlaç adı (36) ve
 * doz (20) zaten >= 16 olduğundan değişmez. Satır düzeni `alignItems: center`
 * olduğu için içerik dikeyde ortalanır; ScrollView içinde olduğundan büyüme
 * kaydırmayla karşılanır.
 */
const seniorStyles = StyleSheet.create({
  missedDoseButton: {
    minHeight: SENIOR_TOUCH_TARGET,
  },
  missedDoseButtonText: {
    fontSize: seniorFontSize(styles.missedDoseButtonText.fontSize, true),
  },
});
