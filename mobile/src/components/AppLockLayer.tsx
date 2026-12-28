/**
 * Uygulama kilidinin (PIN / biyometrik) ekranı örten katmanı.
 *
 * Kök Stack'in `layout`'unda çizilir. Hangi ekranın açık olduğunu gezinmeyle AYNI render'da
 * öğrenir; bu yüzden alarm ekranı kapandığı anda, altındaki ekran görünmeden geri gelir.
 *
 * Tek istisna alarm ekranıdır: çalan doz PIN beklemeden yanıtlanır (bildirimdeki "Aldım / Ertele"
 * düğmeleri de PIN istemez). Katman alarm için kalkarken alttaki ekranı `AppLockScreen` örter.
 * Bakıcıya gelen SOS da PIN beklemez; o ayrı pencere olduğu için katman yerinde kalır.
 * Elle başlatılan siren kilit ekranından susturulur; bu, uygulamayı açmaz.
 *
 * Örtmek ekran okuyucuya yetmez: üstü örtülü öge Android için hâlâ görünürdür. Katman açıkken
 * altındaki her şey hem okunmaz işaretlenir hem çizilmez; işareti yok sayan hizmetler de okuyamaz.
 *
 * Açık pencereleri (`Modal`) örtmek ise mümkün değildir: Android onları bu katmanın üstünde, ayrı
 * pencerede tutar. Kilit durumu `appLockStore` ile bildirilir, `AppModal` pencereyi kendisi gizler.
 */
import React, { useEffect, useLayoutEffect } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import type { useSecurityGate } from '../hooks/useSecurityGate';
import { clearAppLockState, setAppLockState, useAppLockStore } from '../stores/appLockStore';
import { stopSiren, useSirenStore } from '../stores/sirenStore';
import { ModalOwnerContext } from './common/AppModal';
import { ClinicalButton } from './common/ClinicalButton';
import CustomAlert from './common/CustomAlert';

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
  const isGateLocked = isLocked(gate);
  const isCovering = isGateLocked && !isAlarmOpen;
  const isSosOpen = useAppLockStore(state => state.isSosOpen);
  const canAsk = !isAlarmOpen && !isSosOpen;

  // Boyamadan önce: kilit ekranı ile pencerelerin gizlenmesi aynı karede olmalı.
  useLayoutEffect(() => {
    setAppLockState({ isLocked: isGateLocked, isCovering });
  }, [isGateLocked, isCovering]);
  useLayoutEffect(() => clearAppLockState, []);

  useEffect(() => {
    onCanAskChange(canAsk);
    return () => onCanAskChange(false);
  }, [canAsk, onCanAskChange]);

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
  const isAlarmScreen = isAlarm(routeName);

  return (
    <ModalOwnerContext.Provider value={isAlarmScreen ? 'alarm' : 'app'}>
      {children}
      {isLocked(gate) && !isAlarmScreen && (
        <View
          testID="app-lock-screen-cover"
          style={[styles.pinOverlay, { backgroundColor: colors.background }]}
        />
      )}
    </ModalOwnerContext.Provider>
  );
}

function LockCover({ gate }: Pick<AppLockLayerProps, 'gate'>) {
  const { colors } = useTheme();
  const { language } = useLanguage();
  const { showPinEntry, pinInput, setPinInput, securitySettings, handlePinVerify } = gate;
  const { pinError, dismissPinError, showBiometricRetry, retryBiometrics } = gate;

  // Geri tuşu, görünmeyen ekranı ve içindeki yarım işi kapatırdı. Uygulamadan çıkarmak da aynı işi
  // kaybettirir (Android etkinliği kapatır); bu yüzden kilit ekranında geri tuşu bir şey yapmaz.
  // Son eklenen dinleyici önce çalışır: soğuk açılışta gezinmeninki sonra eklendiği için, kilit
  // ekranı belirince yeniden eklenir.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => subscription.remove();
  }, [showPinEntry, showBiometricRetry]);

  if (showBiometricRetry) {
    return (
      <View style={[styles.pinOverlay, { backgroundColor: colors.background }]}>
        <StopSirenButton />
        <View style={styles.pinContainer}>
          <Text style={[styles.pinTitle, { color: colors.text }]}>
            🔒 {language === 'tr' ? 'Uygulama Kilitli' : 'App Locked'}
          </Text>
          <Text style={[styles.pinSubtitle, { color: colors.textMuted }]}>
            {language === 'tr'
              ? 'Devam etmek için parmak izinizi veya yüzünüzü doğrulayın. Telefonunuzda kayıtlı değilse önce telefon ayarlarından ekleyin.'
              : 'Verify your fingerprint or face to continue. If none is saved on your phone, add one in phone settings first.'}
          </Text>
          <TouchableOpacity
            style={[styles.retryButton, { backgroundColor: colors.primary }]}
            onPress={retryBiometrics}
            accessibilityRole="button"
          >
            <Text style={styles.retryButtonText}>
              {language === 'tr' ? 'Parmak iziyle aç' : 'Unlock with fingerprint'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Ayarlar okunurken ya da biyometrik istem açıkken içerik görünmesin.
  if (!showPinEntry) {
    return (
      <View style={[styles.pinOverlay, { backgroundColor: colors.background }]}>
        <StopSirenButton />
        <View style={styles.pinContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.pinOverlay, { backgroundColor: colors.background }]}>
      <StopSirenButton />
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
      {pinError && (
        <ModalOwnerContext.Provider value="lock">
          <CustomAlert
            visible
            type="error"
            title={pinError.title}
            message={pinError.message}
            onClose={dismissPinError}
          />
        </ModalOwnerContext.Provider>
      )}
    </View>
  );
}

/** Acil durum ekranından başlatılan siren kilitliyken de çalar; PIN girmeden susturulabilir. */
function StopSirenButton() {
  const { language } = useLanguage();
  const insets = useSafeAreaInsets();
  const isPlaying = useSirenStore(state => state.isPlaying);
  if (!isPlaying) return null;

  return (
    <ClinicalButton
      title={language === 'tr' ? 'Sireni sustur' : 'Stop siren'}
      variant="danger"
      size="lg"
      icon="volume-mute"
      onPress={stopSiren}
      style={[styles.stopSirenButton, { marginTop: insets.top }]}
    />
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
  // Altındaki kutunun 32 birimlik boşluğunu paylaşır; yoksa küçük ekranda durum çubuğuna taşıyor.
  stopSirenButton: {
    marginBottom: -16,
  },
  retryButton: {
    minHeight: 56,
    minWidth: 220,
    paddingHorizontal: 24,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  retryButtonText: {
    fontSize: 18,
    color: '#fff',
    fontWeight: 'bold',
  },
  pinConfirmText: {
    fontSize: 28,
    color: '#fff',
    fontWeight: 'bold',
  },
});
