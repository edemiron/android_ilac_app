/**
 * CloudConsentGate — hesapla girişten sonra bulut eşitlemesi kararını sorar.
 *
 * ⚠️ RN `Modal` DEĞİL, ana sekme ekranının İÇİNDE bir katmandır. Alarm ekranı aynı
 * yığında bunun üstüne açılır; rıza sorusu çalan bir alarmı örtemez. Karar verilene kadar
 * eşitleme zaten kapalıdır (`isCloudSyncAllowed`), yani katmanın görünmemesi veri sızdırmaz.
 *
 * Misafirde ve yanıt verilmişse hiçbir şey çizmez.
 */
import React, { useEffect, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLanguage } from '../../contexts/LanguageContext';
import { useTheme } from '../../contexts/ThemeContext';
import { GUEST_USER_ID } from '../../domain/sessionBoundary';
import { useConsentStatus } from '../../hooks/useConsentStatus';
import { decideConsent } from '../../services/consentActions';
import { loadConsents, useConsentStore } from '../../stores/consentStore';
import { spacing } from '../../theme/tokens';
import { ConsentButtons } from './ConsentButtons';
import { ConsentText } from './ConsentText';
import { getConsentCopy } from './consentCopy';

export function CloudConsentGate({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const { language } = useLanguage();
  const isLoaded = useConsentStore(state => state.isLoaded);
  const userId = useConsentStore(state => state.activeUserId);
  const { status } = useConsentStatus('cloudSync');

  useEffect(() => {
    void loadConsents();
  }, []);

  const askingFor =
    isLoaded && userId && userId !== GUEST_USER_ID && status === 'undecided' ? userId : null;

  return (
    <View style={styles.root}>
      <View
        style={styles.root}
        importantForAccessibility={askingFor ? 'no-hide-descendants' : 'auto'}
      >
        {children}
      </View>
      {askingFor ? (
        <SafeAreaView
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]}
          edges={['top', 'bottom']}
          testID="cloud-consent-gate"
        >
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
              {getConsentCopy('cloudSync', language).title}
            </Text>
            <ConsentText kind="cloudSync" language={language} />
          </ScrollView>
          <View style={styles.actions}>
            <ConsentButtons
              language={language}
              onDecide={granted => decideConsent('cloudSync', askingFor, granted)}
            />
          </View>
        </SafeAreaView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    padding: spacing.xl,
    gap: spacing.lg,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  title: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '700',
  },
  actions: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
});
