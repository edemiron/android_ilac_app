/**
 * TtsPreviewCard — Canlı ses önizleme ("Dolu Göz" menü dili)
 *
 * Örnek duyuru metni, şimdiki durum (hız, ses, hazır/çalıyor) ve tek eylem düğmesi.
 * Dalga animasyonu, durum rozetleri ve kırmızı "Durdur" dolgusu kalktı: kırmızı yalnız yıkıcı/acil
 * eylemdir, durdurmak değil. Çalarken düğme ikincil biçime döner.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { SettingsSection } from '../../../components/settings/SettingsSection';
import { useTheme } from '../../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { getMenuColors } from '../../../theme/menu';
import { spacing } from '../../../theme/tokens';

interface TtsPreviewCardProps {
  ttsSpeakMedicineName: boolean;
  ttsSpeakDosage: boolean;
  ttsSpeakInstructions: boolean;
  ttsSpeechRate: number;
  ttsVolume: number;
  isTesting: boolean;
  onTestVoice: () => void;
  language: string;
}

export function TtsPreviewCard({
  ttsSpeakMedicineName,
  ttsSpeakDosage,
  ttsSpeakInstructions,
  ttsSpeechRate,
  ttsVolume,
  isTesting,
  onTestVoice,
  language,
}: TtsPreviewCardProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const isTr = language === 'tr';

  const getSpeedLabel = (rate: number) => {
    if (rate <= 0.98) return isTr ? 'Sakin' : 'Calm';
    if (rate >= 1.22) return isTr ? 'Hızlı' : 'Fast';
    return 'Normal';
  };

  const statusText = isTesting
    ? isTr
      ? 'Örnek ses çalıyor...'
      : 'Playing sample...'
    : isTr
      ? 'Ses motoru hazır'
      : 'Speech engine ready';

  return (
    <SettingsSection title={isTr ? 'Ses önizleme' : 'Voice preview'}>
      <View style={styles.body}>
        <Text
          style={[styles.status, { color: menu.secondaryText }]}
          accessibilityLiveRegion="polite"
        >
          {statusText}
          {isTr ? ' · Hız: ' : ' · Speed: '}
          {getSpeedLabel(ttsSpeechRate)}
          {isTr ? ' · Ses: %' : ' · Volume: %'}
          {ttsVolume}
        </Text>

        <View style={[styles.quoteBox, { backgroundColor: menu.tray }]}>
          <Text style={[styles.quoteLabel, { color: menu.secondaryText }]}>
            {isTr ? 'Örnek duyuru metni' : 'Sample speech announcement'}
          </Text>
          <Text style={[styles.quoteText, { color: menu.label }]}>
            "{isTr ? 'İlaç zamanı!' : 'Medicine time!'}
            {ttsSpeakMedicineName && ' Aspirin,'}
            {ttsSpeakDosage && (isTr ? ' 500 miligram.' : ' 500 milligrams.')}
            {ttsSpeakInstructions && (isTr ? ' Tok karnına alınız.' : ' Take after meal.')}"
          </Text>
        </View>

        <ClinicalButton
          title={
            isTesting
              ? isTr
                ? 'Seslendirmeyi durdur'
                : 'Stop speaking'
              : isTr
                ? 'Sesi hoparlörden dene'
                : 'Test voice (speaker)'
          }
          icon={isTesting ? 'stop-circle' : 'play-circle'}
          variant={isTesting ? 'secondary' : 'primary'}
          fullWidth
          onPress={onTestVoice}
        />
      </View>
    </SettingsSection>
  );
}

const styles = StyleSheet.create({
  body: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  status: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  quoteBox: {
    borderRadius: 12,
    padding: spacing.md,
    gap: spacing.xs,
  },
  quoteLabel: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
  },
  quoteText: {
    fontSize: 16,
    lineHeight: 24,
    fontStyle: 'italic',
  },
});
