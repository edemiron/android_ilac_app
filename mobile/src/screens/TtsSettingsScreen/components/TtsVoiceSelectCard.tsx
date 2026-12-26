/**
 * TtsVoiceSelectCard — TTS ses tonu ve seslendirici seçimi ("Dolu Göz" menü dili)
 *
 * Design Pattern: Presenter Component
 * Kullanıcının cihazındaki kullanılabilir Türkçe/yerel sistem seslendiricilerini
 * listelemesine ve varsayılan ses ile özel Google TTS sesleri arasında seçim yapmasına olanak tanır.
 *
 * Tek seçimli liste: her satır ortak OptionRow (radio); seçili ses dolu gözle gösterilir.
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { OptionRow } from '../../../components/common/OptionRow';
import { SettingsSection } from '../../../components/settings/SettingsSection';
import { spacing } from '../../../theme/tokens';

export interface VoiceOption {
  id: string;
  name: string;
  language: string;
}

interface TtsVoiceSelectCardProps {
  voices: VoiceOption[];
  selectedVoiceId?: string;
  onSelectVoice: (voiceId: string | undefined) => void;
  language: string;
}

export function TtsVoiceSelectCard({
  voices,
  selectedVoiceId,
  onSelectVoice,
  language,
}: TtsVoiceSelectCardProps) {
  const isTr = language === 'tr';

  // Türkçe veya seçili dildeki sesleri filtrele
  const langPrefix = isTr ? 'tr' : 'en';
  const filteredVoices = voices.filter(
    v => v.language && v.language.toLowerCase().startsWith(langPrefix)
  );

  const displayVoices = filteredVoices.length > 0 ? filteredVoices : voices.slice(0, 5);

  const formatVoiceName = (voice: VoiceOption, index: number): string => {
    if (!voice.name) return isTr ? `Ses ${index + 1}` : `Voice ${index + 1}`;

    // Google TTS teknik isimlerini temiz ve okunabilir yap
    // örn: tr-tr-x-dfg-local -> Türkçe Ses A (Cihaz İçi)
    const nameLower = voice.name.toLowerCase();
    if (nameLower.includes('local')) {
      return isTr ? `Türkçe ses ${index + 1} (hızlı, çevrimdışı)` : `Voice ${index + 1} (offline)`;
    }
    if (nameLower.includes('network')) {
      return isTr ? `Türkçe ses ${index + 1} (doğal, net)` : `Voice ${index + 1} (natural)`;
    }
    return voice.name.replace(/_/g, ' ');
  };

  return (
    <SettingsSection
      title={isTr ? 'Seslendirici ve ton' : 'Voice and accent'}
      description={
        isTr
          ? 'İlaç hatırlatıcılarını seslendiren sistem sesini seçin'
          : 'Choose the voice used for spoken medication reminders'
      }
    >
      <View
        style={styles.list}
        accessibilityRole="radiogroup"
        accessibilityLabel={isTr ? 'Seslendirici' : 'Voice'}
      >
        {/* 1. Sistem varsayılanı */}
        <OptionRow
          label={isTr ? 'Sistem varsayılanı (önerilen)' : 'System default (recommended)'}
          description={
            isTr ? 'Android konuşma motoru varsayılan sesi' : 'Android default system voice'
          }
          selected={!selectedVoiceId}
          onPress={() => onSelectVoice(undefined)}
        />

        {/* 2. Cihazda tespit edilen sesler */}
        {displayVoices.map((voice, index) => (
          <OptionRow
            key={voice.id || index.toString()}
            label={formatVoiceName(voice, index)}
            description={voice.language || (isTr ? 'Türkçe' : 'English')}
            selected={selectedVoiceId === voice.id}
            onPress={() => onSelectVoice(voice.id)}
          />
        ))}
      </View>
    </SettingsSection>
  );
}

const styles = StyleSheet.create({
  list: {
    padding: spacing.sm,
    gap: spacing.xs,
  },
});
