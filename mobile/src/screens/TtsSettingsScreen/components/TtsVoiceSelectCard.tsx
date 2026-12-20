/**
 * TtsVoiceSelectCard — TTS Ses Tonu ve Seslendirici Seçimi Kartı
 *
 * Design Pattern: Presenter Component
 * Kullanıcının cihazındaki kullanılabilir Türkçe/yerel sistem seslendiricilerini
 * listelemesine ve varsayılan ses ile özel Google TTS sesleri arasında seçim yapmasına olanak tanır.
 */

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../../theme/a11y';

export interface VoiceOption {
  id: string;
  name: string;
  language: string;
}

interface TtsVoiceSelectCardProps {
  voices: VoiceOption[];
  selectedVoiceId?: string;
  onSelectVoice: (voiceId: string | undefined) => void;
  colors: ThemeColors;
  language: string;
}

export function TtsVoiceSelectCard({
  voices,
  selectedVoiceId,
  onSelectVoice,
  colors,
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
      return isTr ? `Türkçe Ses ${index + 1} (Hızlı / Çevrimdışı)` : `Voice ${index + 1} (Offline)`;
    }
    if (nameLower.includes('network')) {
      return isTr ? `Türkçe Ses ${index + 1} (Doğal / Net)` : `Voice ${index + 1} (Natural)`;
    }
    return voice.name.replace(/_/g, ' ');
  };

  return (
    <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={styles.cardHeader}>
        <View style={[styles.iconBg, { backgroundColor: 'rgba(16, 185, 129, 0.12)' }]}>
          <Text style={styles.iconText}>🗣️</Text>
        </View>
        <View style={styles.headerTextContainer}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {isTr ? 'Seslendirici & Ton' : 'Voice & Accent'}
          </Text>
          <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
            {isTr
              ? 'İlaç hatırlatıcılarını seslendiren sistem sesini seçin'
              : 'Choose the voice used for spoken medication reminders'}
          </Text>
        </View>
      </View>

      <View style={[styles.divider, { backgroundColor: colors.divider || 'rgba(0,0,0,0.06)' }]} />

      <View style={styles.voiceList}>
        {/* 1. Sistem Varsayılanı Seçeneği */}
        <TouchableOpacity
          style={[
            styles.voiceItem,
            {
              backgroundColor: !selectedVoiceId
                ? colors.primary
                : colors.surfaceContainerLow || colors.background,
              borderColor: !selectedVoiceId ? colors.primary : colors.border,
            },
          ]}
          onPress={() => onSelectVoice(undefined)}
          activeOpacity={0.75}
        >
          <View style={styles.voiceInfo}>
            <Text
              style={[
                styles.voiceName,
                {
                  color: !selectedVoiceId ? colors.textOnPrimary : colors.text,
                  fontWeight: !selectedVoiceId ? '700' : '600',
                },
              ]}
            >
              {isTr ? 'Sistem Varsayılanı (Önerilen)' : 'System Default (Recommended)'}
            </Text>
            <Text
              style={[
                styles.voiceSub,
                {
                  color: !selectedVoiceId ? colors.textOnPrimary : colors.textSecondary,
                },
              ]}
            >
              {isTr ? 'Android konuşma motoru varsayılan sesi' : 'Android default system voice'}
            </Text>
          </View>
          <Text style={[styles.checkIcon, { color: colors.textOnPrimary }]}>
            {!selectedVoiceId ? '✓' : ' '}
          </Text>
        </TouchableOpacity>

        {/* 2. Cihazda Tespit Edilen Sesler */}
        {displayVoices.map((voice, index) => {
          const isSelected = selectedVoiceId === voice.id;

          return (
            <TouchableOpacity
              key={voice.id || index.toString()}
              style={[
                styles.voiceItem,
                {
                  backgroundColor: isSelected
                    ? colors.primary
                    : colors.surfaceContainerLow || colors.background,
                  borderColor: isSelected ? colors.primary : colors.border,
                },
              ]}
              onPress={() => onSelectVoice(voice.id)}
              activeOpacity={0.75}
            >
              <View style={styles.voiceInfo}>
                <Text
                  style={[
                    styles.voiceName,
                    {
                      color: isSelected ? colors.textOnPrimary : colors.text,
                      fontWeight: isSelected ? '700' : '600',
                    },
                  ]}
                >
                  {formatVoiceName(voice, index)}
                </Text>
                <Text
                  style={[
                    styles.voiceSub,
                    {
                      color: isSelected ? colors.textOnPrimary : colors.textSecondary,
                    },
                  ]}
                >
                  {voice.language || (isTr ? 'Türkçe' : 'English')}
                </Text>
              </View>
              <Text style={[styles.checkIcon, { color: colors.textOnPrimary }]}>
                {isSelected ? '✓' : ' '}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBg: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  iconText: {
    fontSize: 22,
  },
  headerTextContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  cardSubtitle: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 2,
    lineHeight: 20,
  },
  divider: {
    height: 1,
    marginVertical: 14,
  },
  voiceList: {
    gap: 8,
  },
  voiceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    minHeight: 56,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  voiceInfo: {
    flex: 1,
    paddingRight: 8,
  },
  voiceName: {
    fontSize: 14,
    letterSpacing: -0.2,
  },
  voiceSub: {
    fontSize: MIN_FONT_SIZE,
    marginTop: 2,
  },
  checkIcon: {
    fontSize: 16,
    fontWeight: '800',
  },
});
