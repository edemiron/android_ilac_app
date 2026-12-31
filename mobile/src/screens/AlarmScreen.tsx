import { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { SkipReasonModal } from '../components/common/SkipReasonModal';
import { MissedDoseTriageModal } from '../components/common/MissedDoseTriageModal';

// Alt Bileşenler (Modular UI)
import { AlarmTimeHeader } from './AlarmScreen/components/AlarmTimeHeader';
import { AlarmMedicineCard } from './AlarmScreen/components/AlarmMedicineCard';
import { AlarmActionButtons } from './AlarmScreen/components/AlarmActionButtons';

// Presenter Hook
import { useAlarmController } from './AlarmScreen/hooks/useAlarmController';
import { useLockScreenConcealment } from './AlarmScreen/hooks/useLockScreenConcealment';
import { useOpenAlarmRecord } from './AlarmScreen/hooks/useOpenAlarmRecord';
import { HIDDEN_MEDICINE_NAME } from '../utils/notifications/content';
import { evaluateMissedDoseAction } from '../utils/clinicalSafetyEngine';
import { useSeniorMode } from '../hooks/useSeniorMode';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import { SENIOR_TOUCH_TARGET, seniorFontSize, withSeniorStyle } from '../theme/a11y';
import { getAlarmInk } from '../theme/alarmInk';
import { pickOnColor } from '../theme/contrast';
import { layout } from '../theme/tokens';

/** "Ana Ekrana Dön" düğmesi zemini; yazı rengi zeminden hesaplanır (beyaz ~1,9:1 kalıyordu). */
const FALLBACK_HOME_BTN_BG = '#4ECDC4';
const FALLBACK_HOME_BTN_TEXT = pickOnColor(FALLBACK_HOME_BTN_BG);

/** Ekran okuyucunun mesajı okuyup "Ana Ekrana Dön" düğmesine ulaşması için tanınan süre. */
const ALARM_NOT_FOUND_RETURN_DELAY_MS = 4000;

export function AlarmMedicineNotFound({
  language,
  autoReturn,
  onReturn,
}: {
  language: string;
  autoReturn: boolean;
  onReturn: () => void;
}) {
  // Hook, bu bileşenin kendi gövdesinde: ana AlarmScreen'deki `if (!medicine) return`
  // erken dönüşünden SONRA hook çağrılamaz (rules-of-hooks).
  const senior = useSeniorMode();
  useEffect(() => {
    if (!autoReturn) return undefined;
    const timer = setTimeout(onReturn, ALARM_NOT_FOUND_RETURN_DELAY_MS);
    return () => clearTimeout(timer);
    // onReturn her render'da yeni kimlik alır; zamanlayıcıyı yalnız autoReturn belirler.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoReturn]);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: '#333', justifyContent: 'center', alignItems: 'center' },
      ]}
    >
      <Text style={styles.errorText} accessibilityLiveRegion="polite">
        {language === 'tr'
          ? 'İlaç bulunamadı, ana ekrana dönülüyor...'
          : 'Medicine not found, returning to home...'}
      </Text>
      <TouchableOpacity
        style={withSeniorStyle(styles.fallbackHomeBtn, seniorStyles.fallbackHomeBtn, senior)}
        onPress={onReturn}
        accessibilityRole="button"
        accessibilityLabel={language === 'tr' ? 'Ana Ekrana Dön' : 'Go to Home'}
      >
        <Text
          style={withSeniorStyle(
            styles.fallbackHomeBtnText,
            seniorStyles.fallbackHomeBtnText,
            senior
          )}
        >
          {language === 'tr' ? 'Ana Ekrana Dön' : 'Go to Home'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

export default function AlarmScreen() {
  // İlk sırada: denetleyici, kayıtlı dozun ekranını açılır açılmaz kapatabilir.
  useOpenAlarmRecord();
  const {
    navigation,
    medicine,
    isTestMode,
    t,
    language,
    currentTime,
    currentDate,
    instructionDisplayText,
    instructionIconName,
    pulseAnim,
    canSnooze,
    remainingSnoozes,
    snoozeDuration,
    skipModalVisible,
    handleCancelSkip,
    missedDoseModalVisible,
    setMissedDoseModalVisible,
    plannedDoseAt,
    handleTake,
    handleSkip,
    handleConfirmSkip,
    handleSnooze,
  } = useAlarmController();
  const concealed = useLockScreenConcealment();
  // Hook, `!medicine` erken dönüşünden ÖNCE çağrılmalı (rules-of-hooks).
  const { isTablet } = useResponsiveLayout();

  // İlaç bulunamadığında fallback ekranı. Yönlendirme render sırasında DEĞİL
  // (her render yeni zamanlayıcı kuruyordu), AlarmMedicineNotFound içindeki
  // effect'te ve ekran okuyucunun mesajı okuyup düğmeye ulaşabileceği kadar
  // geç yapılır.
  if (!medicine) {
    return (
      <AlarmMedicineNotFound
        language={language}
        autoReturn={!isTestMode}
        onReturn={() => {
          navigation.reset({
            index: 0,
            routes: [{ name: 'Main' }],
          });
        }}
      />
    );
  }

  // Zemin ilacın rengi: yazı/ikon rengi ona göre seçilir (açık zeminde koyu mürekkep).
  const ink = getAlarmInk(medicine.color);

  return (
    <View style={[styles.container, { backgroundColor: medicine.color }]}>
      {/*
        Üst + orta bölüm kaydırılabilir; eylem düğmeleri (Aldım/Ertele) altta
        SABİT. Kısa ekranda ya da büyük yazı ölçeğinde içerik uzayınca düğmeler
        ekranın dışına itilmiyor (cihazda 2026-12-19 incelemesi, P1-4).
      */}
      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={[styles.scrollContent, isTablet && styles.scrollContentTablet]}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Üst Kısım: Dijital Saat & Tarih */}
        <AlarmTimeHeader currentTime={currentTime} currentDate={currentDate} textColor={ink.text} />

        {/* 2. Orta Kısım: Animasyonlu İlaç Bilgi Kartı & Gıda Rozetleri */}
        <AlarmMedicineCard
          medicine={medicine}
          pulseAnim={pulseAnim}
          instructionDisplayText={instructionDisplayText}
          instructionIconName={instructionIconName}
          t={t}
          onOpenMissedDoseGuide={() => setMissedDoseModalVisible(true)}
          concealed={concealed}
          language={language}
          ink={ink}
        />
      </ScrollView>

      {/* 3. Alt Kısım: Eylem Butonları */}
      <View style={isTablet ? styles.actionsTablet : undefined}>
        <AlarmActionButtons
          canSnooze={canSnooze}
          remainingSnoozes={remainingSnoozes}
          snoozeDuration={snoozeDuration}
          language={language}
          t={t}
          onTake={handleTake}
          onSnooze={handleSnooze}
          onSkip={handleSkip}
        />
      </View>

      {/* İlaç Atlama Nedeni Modalı */}
      <SkipReasonModal
        visible={skipModalVisible}
        medicineName={concealed ? HIDDEN_MEDICINE_NAME : medicine.name}
        onConfirm={handleConfirmSkip}
        onCancel={handleCancelSkip}
      />

      {/* Kaçırılan Doz Klinik Rehberlik Modalı */}
      <MissedDoseTriageModal
        visible={missedDoseModalVisible}
        onClose={() => setMissedDoseModalVisible(false)}
        evaluation={evaluateMissedDoseAction({
          scheduledAt: plannedDoseAt,
          medicineName: concealed ? undefined : medicine.name,
        })}
        language={language as 'tr' | 'en'}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingTop: 60,
    paddingBottom: 50,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
  },
  // Tablet: saat + ilaç kartı dikeyde ortalı (telefonda saat üstte, kart altta kalır);
  // eylem düğmeleri okunur genişlikte ortalı, tüm ekran genişliğine yayılmaz.
  scrollContentTablet: {
    justifyContent: 'center',
    gap: 48,
  },
  actionsTablet: {
    width: '100%',
    maxWidth: layout.readableContentMaxWidth,
    alignSelf: 'center',
  },
  errorText: {
    color: '#FFFFFF',
    fontSize: 18,
    textAlign: 'center',
  },
  fallbackHomeBtn: {
    marginTop: 20,
    padding: 15,
    backgroundColor: FALLBACK_HOME_BTN_BG,
    borderRadius: 10,
  },
  fallbackHomeBtnText: {
    color: FALLBACK_HOME_BTN_TEXT,
    fontSize: 16,
    fontWeight: 'bold',
  },
});

/** Kolay Mod: "Ana Ekrana Dön" düğmesi >= 56dp, metni büyür (yalnız boyut). */
const seniorStyles = StyleSheet.create({
  fallbackHomeBtn: {
    minHeight: SENIOR_TOUCH_TARGET,
    justifyContent: 'center',
  },
  fallbackHomeBtnText: {
    fontSize: seniorFontSize(styles.fallbackHomeBtnText.fontSize, true),
  },
});
