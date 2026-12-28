/**
 * Uygulama kilidinin (PIN / biyometrik) ekranı örten katmanı.
 *
 * Kök Stack'in `layout`'unda çizilir. Hangi ekranın açık olduğunu gezinmeyle AYNI render'da
 * öğrenir; bu yüzden alarm ekranı kapandığı anda, altındaki ekran görünmeden geri gelir.
 *
 * Tek istisna alarm ekranıdır: çalan doz PIN beklemeden yanıtlanır (bildirimdeki "Aldım / Ertele"
 * düğmeleri de PIN istemez). Katman alarm için kalkarken alttaki ekranı `AppLockScreen` örter.
 *
 * Örtmek ekran okuyucuya yetmez: üstü örtülü öge Android için hâlâ görünürdür. Katman açıkken
 * altındaki her şey hem okunmaz işaretlenir hem çizilmez; işareti yok sayan hizmetler de okuyamaz.
 */
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import type { useSecurityGate } from '../hooks/useSecurityGate';

type SecurityGate = ReturnType<typeof useSecurityGate>;

const isLocked = (gate: SecurityGate) => !gate.securityCheckComplete || gate.showPinEntry;
const isAlarm = (routeName: string | undefined) => routeName === 'Alarm';

interface AppLockLayerProps {
  gate: SecurityGate;
  /** Kök Stack'te şu an açık olan ekran. */
  activeRouteName: string | undefined;
  /** Kilidin şu an sorulup sorulamayacağını kapıya bildirir. */
  onCanAskChange: (canAsk: boolean) => void;
  children: React.ReactNode;
}

export function AppLockLayer({
  gate,
  activeRouteName,
  onCanAskChange,
  children,
}: AppLockLayerProps) {
  const isAlarmOpen = isAlarm(activeRouteName);
  const isCovering = isLocked(gate) && !isAlarmOpen;

  useEffect(() => {
    onCanAskChange(!isAlarmOpen);
    return () => onCanAskChange(false);
  }, [isAlarmOpen, onCanAskChange]);

  return (
    <>
      {/* Her zaman çizilir ve düzleştirilmez; yoksa kilit açılıp kapanırken ekranlar taşınır. */}
      <View
        style={[styles.content, isCovering && styles.hiddenContent]}
        collapsable={false}
        importantForAccessibility={isCovering ? 'no-hide-descendants' : 'auto'}
      >
        {children}
      </View>
      {isCovering && <LockCover gate={gate} />}
    </>
  );
}

interface AppLockScreenProps extends Pick<AppLockLayerProps, 'gate' | 'children'> {
  routeName: string;
}

/**
 * Kök Stack'in `screenLayout`'u: kilitliyken alarm dışındaki her ekranı kendi içinde örter.
 *
 * PIN katmanı kalktıktan sonra Android alarm ekranını yerleştirene kadar (emülatörde ~280 ms)
 * alttaki ekran görünüyordu.
 */
export function AppLockScreen({ gate, routeName, children }: AppLockScreenProps) {
  const { colors } = useTheme();

  return (
    <>
      {children}
      {isLocked(gate) && !isAlarm(routeName) && (
        <View
          testID="app-lock-screen-cover"
          style={[styles.pinOverlay, { backgroundColor: colors.background }]}
        />
      )}
    </>
  );
}

function LockCover({ gate }: Pick<AppLockLayerProps, 'gate'>) {
  const { colors } = useTheme();
  const { language } = useLanguage();
  const { showPinEntry, pinInput, setPinInput, securitySettings, handlePinVerify } = gate;

  // Ayarlar okunurken ya da biyometrik istem açıkken içerik görünmesin.
  if (!showPinEntry) {
    return (
      <View style={[styles.pinOverlay, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.pinOverlay, { backgroundColor: colors.background }]}>
      <View style={styles.pinContainer}>
        <Text style={[styles.pinTitle, { color: colors.text }]}>
          🔒 {language === 'tr' ? 'Uygulama Kilitli' : 'App Locked'}
        </Text>
        <Text style={[styles.pinSubtitle, { color: colors.textMuted }]}>
          {securitySettings?.securityType === 'biometric'
            ? language === 'tr'
              ? 'Biyometrik doğrulama başarısız. PIN girin.'
              : 'Biometric failed. Enter PIN.'
            : language === 'tr'
              ? 'Devam etmek için PIN girin'
              : 'Enter PIN to continue'}
        </Text>

        <View
          style={styles.pinInputContainer}
          accessible
          accessibilityLiveRegion="polite"
          accessibilityLabel={
            language === 'tr'
              ? `${pinInput.length} hane girildi`
              : `${pinInput.length} digits entered`
          }
        >
          {/* Noktalar gorsel; TalkBack "siyah daire" yerine hane sayisini okur. */}
          <Text style={styles.pinDots} importantForAccessibility="no">
            {Array(pinInput.length).fill('●').join('')}
          </Text>
        </View>

        <View style={styles.pinPad}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
            <TouchableOpacity
              key={num}
              style={[styles.pinButton, { backgroundColor: colors.card }]}
              onPress={() => pinInput.length < 6 && setPinInput(pinInput + num)}
              accessibilityRole="button"
              accessibilityLabel={String(num)}
            >
              <Text style={[styles.pinButtonText, { color: colors.text }]}>{num}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            style={[styles.pinButton, { backgroundColor: colors.card }]}
            onPress={() => setPinInput('')}
            accessibilityRole="button"
            accessibilityLabel={language === 'tr' ? 'Temizle' : 'Clear'}
          >
            <Text style={[styles.pinButtonText, { color: colors.text }]}>C</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.pinButton, { backgroundColor: colors.card }]}
            onPress={() => pinInput.length < 6 && setPinInput(pinInput + '0')}
            accessibilityRole="button"
            accessibilityLabel="0"
          >
            <Text style={[styles.pinButtonText, { color: colors.text }]}>0</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.pinButton, styles.pinConfirmButton, { backgroundColor: colors.primary }]}
            onPress={handlePinVerify}
            accessibilityRole="button"
            accessibilityLabel={language === 'tr' ? 'PIN onayla' : 'Confirm PIN'}
          >
            <Text style={styles.pinConfirmText}>✓</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
  hiddenContent: {
    opacity: 0,
  },
  pinOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 9999,
  },
  pinContainer: {
    alignItems: 'center',
    padding: 32,
    width: '100%',
  },
  pinTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  pinSubtitle: {
    fontSize: 14,
    marginBottom: 32,
    textAlign: 'center',
  },
  pinInputContainer: {
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
  },
  pinDots: {
    fontSize: 32,
    letterSpacing: 16,
    color: '#4ECDC4',
  },
  pinPad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 16,
    width: 280,
  },
  pinButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  pinButtonText: {
    fontSize: 24,
    fontWeight: '600',
  },
  pinConfirmButton: {
    backgroundColor: '#4ECDC4',
  },
  pinConfirmText: {
    fontSize: 28,
    color: '#fff',
    fontWeight: 'bold',
  },
});
