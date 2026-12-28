/**
 * CloudConsentGate — hesapla girişten sonra bulut eşitlemesi kararını sorar.
 *
 * ⚠️ RN `Modal` DEĞİL, ana sekme ekranının İÇİNDE bir katmandır. Alarm ekranı aynı
 * yığında bunun üstüne açılır; rıza sorusu çalan bir alarmı örtemez. Karar verilene kadar
 * eşitleme zaten kapalıdır (`isCloudSyncAllowed`), yani katmanın görünmemesi veri sızdırmaz.
 *
 * İzin verilmezse ve bulutta eski kayıt varsa aynı katmanda bir kez daha sorar: kopya
 * silinsin mi? Denetlenemezse (bağlantı yok) sormaz; Ayarlar → Gizlilik'te aynı seçenek durur.
 *
 * Misafirde ve yanıt verilmişse hiçbir şey çizmez.
 */
import React, { useEffect, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLanguage } from '../../contexts/LanguageContext';
import { useTheme } from '../../contexts/ThemeContext';
import { GUEST_USER_ID } from '../../domain/sessionBoundary';
import { useConsentStatus } from '../../hooks/useConsentStatus';
import { decideConsent, deleteCloudCopy } from '../../services/consentActions';
import { hasCloudCopy } from '../../services/firestoreSync';
import { loadConsents, useConsentStore } from '../../stores/consentStore';
import { useMedicineStore } from '../../stores/medicineStore';
import { spacing } from '../../theme/tokens';
import { ConsentButtons } from './ConsentButtons';
import { ConsentText } from './ConsentText';
import { getCloudCopyQuestion, getConsentCopy } from './consentCopy';

/** İzin vermeyen kullanıcı ve sıradaki adım; hesap değişirse geçersizdir. */
interface DeniedStep {
  userId: string;
  step: 'checking' | 'askCopy';
}

export function CloudConsentGate({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const { language } = useLanguage();
  const isLoaded = useConsentStore(state => state.isLoaded);
  const userId = useConsentStore(state => state.activeUserId);
  const { status } = useConsentStatus('cloudSync');
  const hasLocalMedicines = useMedicineStore(state => state.medicines.length > 0);
  const [denied, setDenied] = useState<DeniedStep | null>(null);

  useEffect(() => {
    void loadConsents();
  }, []);

  const undecidedUser =
    isLoaded && userId && userId !== GUEST_USER_ID && status === 'undecided' ? userId : null;
  const deniedStep = denied && denied.userId === userId ? denied.step : null;
  const askingFor = undecidedUser ?? (deniedStep ? userId : null);
  const copyQuestion =
    deniedStep === 'askCopy' ? getCloudCopyQuestion(language, hasLocalMedicines) : null;

  const decide = async (target: string, granted: boolean) => {
    if (granted) return decideConsent('cloudSync', target, true);
    setDenied({ userId: target, step: 'checking' });
    try {
      await decideConsent('cloudSync', target, false);
    } catch (error) {
      setDenied(null);
      throw error;
    }
    const copyExists = await hasCloudCopy(target).catch(() => false);
    setDenied(copyExists ? { userId: target, step: 'askCopy' } : null);
  };

  const decideCopy = async (target: string, shouldDelete: boolean) => {
    if (shouldDelete) await deleteCloudCopy(target);
    setDenied(null);
  };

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
              {copyQuestion?.title ?? getConsentCopy('cloudSync', language).title}
            </Text>
            {copyQuestion ? (
              <Text style={[styles.message, { color: colors.text }]}>{copyQuestion.message}</Text>
            ) : (
              <ConsentText kind="cloudSync" language={language} />
            )}
          </ScrollView>
          <View style={styles.actions}>
            {copyQuestion ? (
              <ConsentButtons
                key="copy"
                language={language}
                labels={copyQuestion}
                onDecide={shouldDelete => decideCopy(askingFor, shouldDelete)}
              />
            ) : (
              <ConsentButtons
                key="consent"
                language={language}
                onDecide={granted => decide(askingFor, granted)}
              />
            )}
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
  message: {
    fontSize: 17,
    lineHeight: 26,
  },
  actions: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
});
