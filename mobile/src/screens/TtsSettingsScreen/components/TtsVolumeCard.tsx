/**
 * TtsVolumeCard — Ses seviyesi ("Dolu Göz" menü dili)
 *
 * Eksi/artı ortak ikon düğmesi (48dp, köşeli = eylem); ortada seviye çubuğu. Seviye yüzdesi
 * yazıyla da söylenir ve çubuk ekran okuyucuda `progressbar` değeri taşır.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { HeaderIconButton } from '../../../components/common/HeaderIconButton';
import { SettingsSection } from '../../../components/settings/SettingsSection';
import { useTheme } from '../../../contexts/ThemeContext';
import { getMenuColors } from '../../../theme/menu';
import { spacing } from '../../../theme/tokens';

interface TtsVolumeCardProps {
  ttsVolume: number;
  onVolumeChange: (delta: number) => void;
  language: string;
}

const TRACK_HEIGHT = 8;

export function TtsVolumeCard({ ttsVolume, onVolumeChange, language }: TtsVolumeCardProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const isTr = language === 'tr';
  const level = Math.max(0, Math.min(100, ttsVolume));

  return (
    <SettingsSection
      title={isTr ? 'Ses seviyesi' : 'Volume level'}
      description={
        isTr ? 'Duyuru sesinin hoparlör çıkış gücü' : 'Speaker loudness for voice alerts'
      }
    >
      <View style={styles.body}>
        <Text style={[styles.percent, { color: menu.label }]}>%{ttsVolume}</Text>
        <View style={styles.sliderContainer}>
          <HeaderIconButton
            icon="remove"
            accessibilityLabel={isTr ? 'Sesi azalt' : 'Decrease volume'}
            onPress={() => onVolumeChange(-10)}
            disabled={ttsVolume <= 0}
          />

          <View
            style={[styles.sliderTrack, { backgroundColor: menu.tray }]}
            accessibilityRole="progressbar"
            accessibilityLabel={isTr ? 'Ses seviyesi' : 'Volume level'}
            accessibilityValue={{ min: 0, max: 100, now: level }}
          >
            <View
              style={[styles.sliderFill, { width: `${level}%`, backgroundColor: menu.eyeFill }]}
            />
          </View>

          <HeaderIconButton
            icon="add"
            accessibilityLabel={isTr ? 'Sesi artır' : 'Increase volume'}
            onPress={() => onVolumeChange(10)}
            disabled={ttsVolume >= 100}
          />
        </View>
      </View>
    </SettingsSection>
  );
}

const styles = StyleSheet.create({
  body: {
    padding: spacing.lg,
    gap: spacing.sm,
  },
  percent: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  sliderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  sliderTrack: {
    flex: 1,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
    borderRadius: TRACK_HEIGHT / 2,
  },
});
