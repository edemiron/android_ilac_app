import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SkipReasonModal } from '../components/common/SkipReasonModal';
import { MissedDoseTriageModal } from '../components/common/MissedDoseTriageModal';

// Alt Bileşenler (Modular UI)
import { AlarmTimeHeader } from './AlarmScreen/components/AlarmTimeHeader';
import { AlarmMedicineCard } from './AlarmScreen/components/AlarmMedicineCard';
import { AlarmActionButtons } from './AlarmScreen/components/AlarmActionButtons';

// Presenter Hook
import { useAlarmController } from './AlarmScreen/hooks/useAlarmController';
import { useLockScreenConcealment } from './AlarmScreen/hooks/useLockScreenConcealment';
import { HIDDEN_MEDICINE_NAME } from '../utils/notifications/content';

export default function AlarmScreen() {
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
    missedDoseEvaluation,
    handleTake,
    handleSkip,
    handleConfirmSkip,
    handleSnooze,
  } = useAlarmController();
  const concealed = useLockScreenConcealment();

  // İlaç bulunamadığında fallback ekranı
  if (!medicine) {
    if (!isTestMode) {
      setTimeout(() => {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Main' }],
        });
      }, 500);
    }

    return (
      <View
        style={[
          styles.container,
          { backgroundColor: '#333', justifyContent: 'center', alignItems: 'center' },
        ]}
      >
        <Text style={styles.errorText}>
          {language === 'tr'
            ? 'İlaç bulunamadı, ana ekrana dönülüyor...'
            : 'Medicine not found, returning to home...'}
        </Text>
        <TouchableOpacity
          style={styles.fallbackHomeBtn}
          onPress={() => {
            navigation.reset({
              index: 0,
              routes: [{ name: 'Main' }],
            });
          }}
        >
          <Text style={styles.fallbackHomeBtnText}>
            {language === 'tr' ? 'Ana Ekrana Dön' : 'Go to Home'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: medicine.color }]}>
      {/* 1. Üst Kısım: Dijital Saat & Tarih */}
      <AlarmTimeHeader currentTime={currentTime} currentDate={currentDate} />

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
      />

      {/* 3. Alt Kısım: Eylem Butonları */}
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
        evaluation={missedDoseEvaluation}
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
  errorText: {
    color: '#FFFFFF',
    fontSize: 18,
    textAlign: 'center',
  },
  fallbackHomeBtn: {
    marginTop: 20,
    padding: 15,
    backgroundColor: '#4ECDC4',
    borderRadius: 10,
  },
  fallbackHomeBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
