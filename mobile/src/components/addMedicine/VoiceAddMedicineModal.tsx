/**
 * VoiceAddMedicineModal — Sesli Asistan ile Reçete & İlaç Doldurma Modalı
 *
 * Kullanıcının doğal Türkçe veya İngilizce olarak söylediği
 * reçete kalıplarını (örn: "Günde 2 kez tok karnına Parol 500")
 * analiz ederek form alanlarını otomatik doldurur.
 */

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import {
  parseVoiceMedicinePrescription,
  ParsedVoiceMedicine,
} from '../../utils/voiceMedicineParser';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import type { ThemeColors } from '../../contexts/ThemeContext';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../theme/a11y';
import { getMenuColors, MENU } from '../../theme/menu';
import { ClinicalButton } from '../common/ClinicalButton';
import { ModalSheet } from '../common/ModalSheet';

interface Props {
  visible: boolean;
  onApplyParsedMedicine: (data: ParsedVoiceMedicine) => void;
  onClose: () => void;
  colors: ThemeColors;
  language: 'tr' | 'en';
}

export function VoiceAddMedicineModal({
  visible,
  onApplyParsedMedicine,
  onClose,
  colors,
  language,
}: Props) {
  const isTr = language === 'tr';
  const [transcript, setTranscript] = useState('');
  const [parsedResult, setParsedResult] = useState<ParsedVoiceMedicine | null>(null);
  const menu = getMenuColors(colors);

  useEffect(() => {
    if (visible) {
      ReactNativeHapticFeedback.trigger('impactLight');
      setTranscript('');
      setParsedResult(null);
    }
  }, [visible]);

  const handleProcessText = (text: string) => {
    setTranscript(text);
    if (text.trim().length > 2) {
      const parsed = parseVoiceMedicinePrescription(text);
      setParsedResult(parsed);
    } else {
      setParsedResult(null);
    }
  };

  const handleApply = () => {
    if (parsedResult) {
      ReactNativeHapticFeedback.trigger('notificationSuccess');
      onApplyParsedMedicine(parsedResult);
      onClose();
    }
  };

  const samplePhrases = isTr
    ? [
        'Günde 2 kez tok karnına Parol 500',
        'Sabah akşam yemekten sonra Aspirin 100',
        'Günde bir defa aç karnına Nexium 40 mg',
        'Augmentin 1000 mg kapsül günde 2 defa 10 gün',
      ]
    : [
        'Take 500mg Parol twice daily with food',
        'Aspirin 100 once a day after meal',
        'Augmentin 1000 capsule twice daily for 10 days',
      ];

  if (!visible) return null;

  const canApply = Boolean(parsedResult && parsedResult.name);

  // Algılanan alanlar: tek ton ikon + metin (renkli etiket ve emoji yok).
  const detectedTags: { key: string; icon: string; text: string }[] = [];
  if (parsedResult?.name) {
    detectedTags.push({ key: 'name', icon: 'medical-outline', text: parsedResult.name });
  }
  if (parsedResult?.dosageAmount) {
    detectedTags.push({
      key: 'dose',
      icon: 'scale-outline',
      text: parsedResult.dosage ?? `${parsedResult.dosageAmount} mg`,
    });
  }
  if (parsedResult?.frequency) {
    detectedTags.push({
      key: 'frequency',
      icon: 'time-outline',
      text: isTr ? `Günde ${parsedResult.frequency}x` : `${parsedResult.frequency}x daily`,
    });
  }
  if (parsedResult?.instruction) {
    detectedTags.push({
      key: 'instruction',
      icon: 'restaurant-outline',
      text: parsedResult.instruction,
    });
  }
  if (parsedResult?.durationDays) {
    detectedTags.push({
      key: 'duration',
      icon: 'calendar-outline',
      text: isTr
        ? `${parsedResult.durationDays} gün kür`
        : `${parsedResult.durationDays}-day course`,
    });
  }

  return (
    <ModalSheet
      visible={visible}
      title={isTr ? 'Cümleyle ilaç ekle' : 'Add medicine by sentence'}
      closeLabel={isTr ? 'Kapat' : 'Close'}
      onClose={onClose}
      scrollable
      actions={
        <ClinicalButton
          title={isTr ? 'Forma otomatik aktar' : 'Auto-fill form'}
          icon="checkmark"
          fullWidth
          disabled={!canApply}
          onPress={handleApply}
        />
      }
    >
      {/*
        v1.7.4 (Faz 0.6): "Sesli asistan" iddiası kaldırıldı.
        Uygulamada konuşma tanıma kütüphanesi YOK; bu modalın tek girişi
        her zaman metin kutusuydu. Mikrofon ikonu + pulse animasyonu +
        "söyleyin" ifadesi kullanıcıya olmayan bir yetenek vaat ediyordu.
        Özellik (doğal cümleyi ayrıştırma) gerçek ve değerli olduğu için
        silinmedi; yalnızca dürüst şekilde adlandırıldı.
      */}
      <Text style={[styles.hint, { color: menu.secondaryText }]}>
        {isTr
          ? 'İlacınızı, dozunu ve kullanım şeklini doğal bir cümleyle yazın:'
          : 'Type your medicine, dosage, and frequency naturally:'}
      </Text>

      {/* Metin giriş alanı */}
      <View
        style={[styles.inputBox, { backgroundColor: colors.background, borderColor: menu.outline }]}
      >
        <TextInput
          style={[styles.input, { color: colors.text }]}
          value={transcript}
          onChangeText={handleProcessText}
          placeholder={
            isTr
              ? 'Örn: Günde 2 kez tok karnına Parol 500'
              : 'e.g. 500mg Parol twice daily after meal'
          }
          placeholderTextColor={colors.placeholder}
          accessibilityLabel={isTr ? 'İlaç cümlesi' : 'Medicine sentence'}
          multiline
        />
      </View>

      {/* Ayrıştırılan değerlerin önizlemesi */}
      {parsedResult && (parsedResult.name || parsedResult.frequency) ? (
        <View
          style={[
            styles.previewBox,
            { backgroundColor: colors.background, borderColor: menu.hairline },
          ]}
        >
          <Text style={[styles.previewTitle, { color: menu.label }]} accessibilityRole="header">
            {isTr ? 'Algılanan reçete bilgileri' : 'Extracted prescription details'}
          </Text>
          {detectedTags.map(tag => (
            <View key={tag.key} style={styles.tagRow}>
              <Ionicons name={tag.icon as never} size={MENU.icon.glyph + 2} color={menu.icon} />
              <Text style={[styles.tagText, { color: menu.label }]}>{tag.text}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {/* Örnek cümleler */}
      <Text style={[styles.sampleTitle, { color: menu.secondaryText }]} accessibilityRole="header">
        {isTr ? 'Veya hazır bir örneğe dokunun:' : 'Or tap a quick example:'}
      </Text>
      <View style={styles.sampleContainer}>
        {samplePhrases.map((phrase, idx) => (
          <TouchableOpacity
            key={idx}
            style={[styles.sampleChip, { borderColor: menu.hairline }]}
            onPress={() => handleProcessText(phrase)}
            activeOpacity={0.7}
            accessibilityRole="button"
          >
            <Ionicons name="sparkles-outline" size={MENU.icon.glyph + 2} color={menu.icon} />
            <Text style={[styles.sampleText, { color: menu.label }]}>{phrase}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  hint: {
    fontSize: MIN_FONT_SIZE,
    marginBottom: 12,
    lineHeight: 20,
  },
  inputBox: {
    borderRadius: MENU.radius.tile,
    borderWidth: 1,
    padding: 12,
    minHeight: 64,
    marginBottom: 14,
  },
  input: {
    fontSize: 15,
    minHeight: 40,
    textAlignVertical: 'top',
  },
  previewBox: {
    borderRadius: MENU.radius.tile,
    borderWidth: 1,
    padding: 12,
    marginBottom: 14,
    gap: 6,
  },
  previewTitle: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
    marginBottom: 2,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tagText: {
    flex: 1,
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
  },
  sampleTitle: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
    marginBottom: 8,
  },
  sampleContainer: {
    gap: 8,
    marginBottom: 4,
  },
  sampleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: MENU.radius.action,
    borderWidth: 1,
  },
  sampleText: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '500',
    flex: 1,
  },
});
