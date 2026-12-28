/**
 * EmergencySosModal.tsx — Acil Durum & SOS Yardım Merkezi Modalı (Sprint 104)
 *
 * Hayat kurtarıcı tek dokunuşla 112 Acil Çağrı, bağlı tüm bakıcılara anında
 * yüksek öncelikli canlı alarm ve konum gönderme, acil arama ve panik sireni.
 */

import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  ActivityIndicator,
  Vibration,
  ScrollView,
  AccessibilityInfo,
  findNodeHandle,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppModal } from './AppModal';
import { sendEmergencySosToCaregivers } from '../../services/caregiverService';
import { playAlarmSound, stopAlarmSound } from '../../utils/alarmSoundManager';
import { getTelUri } from '../../utils/phoneHelpers';
import type { ThemeColors } from '../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../theme/a11y';
import { pickOnColor } from '../../theme/contrast';
import { getMenuColors, MENU } from '../../theme/menu';
import { layout, spacing } from '../../theme/tokens';
import { ClinicalButton } from './ClinicalButton';
import { useAlert } from '../../contexts/AlertContext';

interface SosRowProps {
  icon: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
  accessibilityLabel: string;
  accessibilityState?: { busy?: boolean; disabled?: boolean; selected?: boolean };
  disabled?: boolean;
  busy?: boolean;
  /** Yalnız acil durum sürerken (siren çalıyor) kırmızı. */
  urgent?: boolean;
  colors: ThemeColors;
}

/** Menü satırı ölçülerinde eylem satırı: çıplak tek ton ikon, etiket, isteğe bağlı ikinci satır. */
function SosRow({
  icon,
  title,
  subtitle,
  onPress,
  accessibilityLabel,
  accessibilityState,
  disabled,
  busy,
  urgent,
  colors,
}: SosRowProps) {
  const menu = getMenuColors(colors);
  const ink = urgent ? menu.danger : menu.label;
  return (
    <TouchableOpacity
      style={styles.row}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityState={accessibilityState}
      accessibilityLabel={accessibilityLabel}
    >
      <View style={styles.rowIcon}>
        {busy ? (
          <ActivityIndicator size="small" color={menu.icon} />
        ) : (
          <Ionicons name={icon} size={MENU.icon.row} color={urgent ? menu.danger : menu.icon} />
        )}
      </View>
      <View style={styles.rowTexts}>
        <Text style={[styles.rowTitle, { color: ink }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.rowSubtitle, { color: menu.secondaryText }]}>{subtitle}</Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

interface EmergencySosModalProps {
  visible: boolean;
  onClose: () => void;
  userId?: string;
  userName?: string;
  caregiverPhone?: string;
  onNavigateToPharmacy?: () => void;
  colors: ThemeColors;
  language: 'tr' | 'en';
}

export function EmergencySosModal({
  visible,
  onClose,
  userId,
  userName,
  caregiverPhone,
  onNavigateToPharmacy,
  colors,
  language,
}: EmergencySosModalProps) {
  // Modal statusBarTranslucent: kart kısa pencerede durum/gezinme çubuğunun altına
  // girmesin diye üst/alt boşluğa güvenli alan eklenir.
  const { showAlert } = useAlert();
  const insets = useSafeAreaInsets();
  const [sendingSos, setSendingSos] = useState(false);
  const [sosSent, setSosSent] = useState(false);
  const [sirenActive, setSirenActive] = useState(false);

  const isTr = language === 'tr';
  const titleRef = useRef<Text>(null);

  // Pencere açılınca TalkBack odağı başlığa taşınır; kullanıcı arkadaki ekranda
  // kalmaz ve ne açıldığını duyar.
  const focusTitle = () => {
    const node = titleRef.current ? findNodeHandle(titleRef.current) : null;
    if (node) AccessibilityInfo.setAccessibilityFocus(node);
  };

  const handleCall112 = async () => {
    // Acil çağrı: arama ekranı HİÇBİR yolda sessizce başarısız olmamalı. İlk
    // deneme (canOpenURL/openURL) hata verirse doğrudan openURL bir kez daha
    // denenir; o da olmazsa kullanıcıya numarayı elle çevirmesi söylenir.
    const showCannotDial = () =>
      showAlert({
        type: 'error',
        title: isTr ? 'Arama Başlatılamadı' : 'Cannot Dial',
        message: isTr
          ? 'Lütfen telefonunuzun tuş takımından doğrudan 112 numarasını arayınız.'
          : 'Please dial emergency services directly from your phone keypad.',
      });
    const telUrl = 'tel:112';
    try {
      const supported = await Linking.canOpenURL(telUrl);
      if (supported) {
        await Linking.openURL(telUrl);
      } else {
        showCannotDial();
      }
    } catch {
      try {
        await Linking.openURL(telUrl);
      } catch {
        showCannotDial();
      }
    }
  };

  const handleCallCaregiver = async () => {
    if (!caregiverPhone) {
      showAlert({
        type: 'warning',
        title: isTr ? 'Kayıtlı Numara Yok' : 'No Phone Number',
        message: isTr
          ? 'Henüz bir bakıcı telefon numarası kaydedilmemiş. Ayarlar ekranından numara ekleyebilirsiniz.'
          : 'No caregiver phone number registered yet.',
      });
      return;
    }
    try {
      const telUrl = getTelUri(caregiverPhone);
      await Linking.openURL(telUrl);
    } catch {
      showAlert({
        type: 'error',
        title: isTr ? 'Hata' : 'Error',
        message: isTr ? 'Arama başlatılamadı.' : 'Could not start call.',
      });
    }
  };

  const handleSendSosToCaregivers = async () => {
    if (!userId) {
      showAlert({
        type: 'warning',
        title: isTr ? 'Giriş Gerekli' : 'Login Required',
        message: isTr
          ? 'Bakıcılara SOS göndermek için oturum açmalısınız.'
          : 'Please log in to send SOS.',
      });
      return;
    }

    try {
      setSendingSos(true);
      setSosSent(false);
      const res = await sendEmergencySosToCaregivers(
        userId,
        userName || 'Hasta',
        isTr
          ? 'Acil Durum: Hasta SOS butonuna basarak yardım talep etti!'
          : 'Emergency SOS: Patient triggered the emergency alert!'
      );

      if (res.success) {
        setSosSent(true);
        Vibration.vibrate([0, 500, 200, 500]);
        showAlert({
          type: 'success',
          title: isTr ? '🚨 SOS Bildirimi İletildi' : '🚨 SOS Alert Dispatched',
          message: isTr
            ? `${res.sentCount} bağlı bakıcınıza yüksek öncelikli acil durum alarmı ve bildirimi gönderildi.`
            : `Emergency SOS dispatched to ${res.sentCount} caregiver(s).`,
        });
      } else if (res.reason === 'unconfirmed') {
        showAlert({
          type: 'error',
          title: isTr ? 'SOS Ulaşmamış Olabilir' : 'SOS May Not Have Been Delivered',
          message: isTr
            ? "Acil bildirimin yakınlarınıza ulaştığı doğrulanamadı. İnternet bağlantınız kopmuş olabilir. Beklemeyin: 112'yi ya da bir yakınınızı telefonla arayın."
            : 'We could not confirm that your alert reached your caregivers. You may be offline. Do not wait: call emergency services or a relative.',
          buttons: [
            { text: isTr ? 'Kapat' : 'Close', style: 'cancel' },
            { text: isTr ? "112'yi Ara" : 'Call 112', onPress: handleCall112 },
          ],
        });
      } else {
        showAlert({
          type: 'warning',
          title: isTr ? 'Uyarı' : 'Notice',
          message: res.error || (isTr ? 'Çağrı gönderilemedi.' : 'Could not dispatch SOS.'),
        });
      }
    } catch (err: any) {
      showAlert({
        type: 'error',
        title: isTr ? 'Hata' : 'Error',
        message: err?.message || (isTr ? 'İletim başarısız.' : 'Failed to deliver.'),
      });
    } finally {
      setSendingSos(false);
    }
  };

  // Modal kapandığında veya unmount olduğunda çalan sireni ve titreşimi temizle
  useEffect(() => {
    if (!visible && sirenActive) {
      stopAlarmSound().catch(() => {});
      Vibration.cancel();
      setSirenActive(false);
    }
  }, [visible, sirenActive]);

  useEffect(() => {
    return () => {
      stopAlarmSound().catch(() => {});
      Vibration.cancel();
    };
  }, []);

  const handleToggleSiren = () => {
    if (sirenActive) {
      stopAlarmSound().catch(() => {});
      Vibration.cancel();
      setSirenActive(false);
    } else {
      setSirenActive(true);
      // 1. Yüksek sesli acil siren sesini loop olarak çal (%100 ses seviyesi)
      playAlarmSound(100, 'urgent_alert', true).catch(err => {
        console.error('[EmergencySosModal] Siren sesi çalma hatası:', err);
      });
      // 2. Agresif acil durum titreşim paterni: [bekle, titre, bekle, titre...]
      Vibration.vibrate([0, 800, 300, 800, 300, 800, 300, 1000], true);
      showAlert({
        type: 'warning',
        title: isTr ? '🔊 Panik Sireni Aktif' : '🔊 Panic Siren Active',
        message: isTr
          ? 'Cihaz çevredeki insanların dikkatini çekmek için yüksek sesli siren ve acil durum sinyali veriyor.'
          : 'Device is emitting a loud emergency siren and vibration alert.',
        buttons: [
          {
            text: isTr ? 'Sireni Sustur' : 'Stop Siren',
            onPress: () => {
              stopAlarmSound().catch(() => {});
              Vibration.cancel();
              setSirenActive(false);
            },
          },
        ],
        cancelable: false,
      });
    }
  };

  const handleClose = () => {
    if (sirenActive) {
      stopAlarmSound().catch(() => {});
      Vibration.cancel();
      setSirenActive(false);
    }
    setSosSent(false);
    onClose();
  };

  const menu = getMenuColors(colors);
  const onDanger = pickOnColor(menu.danger);

  // Kabuk bilerek ModalSheet değil: açılışta TalkBack odağını başlığa taşıyan onShow ve kalıcı
  // kaydırma çubuğu ModalSheet'te yok. Görünüm (alttan sheet, tutamaç, yarıçap) aynı ölçülerde.
  return (
    <AppModal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
      onShow={focusTitle}
      statusBarTranslucent
    >
      <View style={[styles.overlay, { paddingTop: 20 + insets.top }]}>
        <ScrollView
          style={[styles.sheet, { backgroundColor: colors.card }]}
          contentContainerStyle={[
            styles.sheetContent,
            { paddingBottom: Math.max(insets.bottom, 12) + 12 },
          ]}
          bounces={false}
          showsVerticalScrollIndicator
          persistentScrollbar
        >
          <View style={[styles.handle, { backgroundColor: menu.outline }]} />

          <Text
            ref={titleRef}
            style={[styles.title, { color: menu.label }]}
            accessibilityRole="header"
          >
            {isTr ? 'Acil durum ve SOS merkezi' : 'Emergency SOS center'}
          </Text>
          <Text style={[styles.subtitle, { color: menu.secondaryText }]}>
            {isTr
              ? 'Gerektiğinde hemen yardım çağırın ya da yakınlarınıza haber verin.'
              : 'Quickly call for emergency assistance or alert caregivers.'}
          </Text>

          {/* 1. 112: bu pencerenin tek dolgulu kırmızı düğmesi (acil eylem). */}
          <TouchableOpacity
            style={[styles.btn112, { backgroundColor: menu.danger }]}
            onPress={handleCall112}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={
              isTr ? '112 Acil Çağrı Merkezini ara' : 'Call emergency services, 112'
            }
          >
            <Ionicons name="call" size={MENU.icon.row} color={onDanger} />
            <View style={styles.rowTexts}>
              <Text style={[styles.btn112Title, { color: onDanger }]}>
                {isTr ? '112 Acil Çağrı Merkezi' : 'Call emergency (112 / 911)'}
              </Text>
              <Text style={[styles.rowSubtitle, { color: onDanger }]}>
                {isTr
                  ? 'Ambulans, itfaiye, polis (ücretsiz ve anında)'
                  : 'Direct emergency dispatch call'}
              </Text>
            </View>
          </TouchableOpacity>

          {/* 2. Bakıcılara Canlı SOS Bildirimi Gönder */}
          <SosRow
            colors={colors}
            icon={sosSent ? 'checkmark-circle' : 'radio-outline'}
            busy={sendingSos}
            disabled={sendingSos}
            onPress={handleSendSosToCaregivers}
            accessibilityState={{ busy: sendingSos, disabled: sendingSos }}
            accessibilityLabel={
              sendingSos
                ? isTr
                  ? 'Yakınlarıma acil bildirim gönderiliyor'
                  : 'Sending SOS to caregivers'
                : sosSent
                  ? isTr
                    ? 'Yakınlarınıza acil bildirim iletildi'
                    : 'SOS sent to caregivers'
                  : isTr
                    ? 'Yakınlarıma acil bildirim gönder'
                    : 'Broadcast SOS to caregivers'
            }
            title={
              sosSent
                ? isTr
                  ? 'Yakınlarınıza acil bildirim iletildi'
                  : 'SOS sent to caregivers'
                : isTr
                  ? 'Yakınlarıma acil bildirim gönder'
                  : 'Broadcast SOS to caregivers'
            }
            subtitle={
              isTr
                ? 'Tüm bağlı yakınlarınızın telefonuna sesli acil uyarı gider'
                : 'Sends high-priority alarm notification to all active caregivers'
            }
          />

          {/* 3. Kayıtlı Yakını / Bakıcıyı Ara */}
          {caregiverPhone && (
            <SosRow
              colors={colors}
              icon="person-outline"
              onPress={handleCallCaregiver}
              accessibilityLabel={
                isTr ? 'Kayıtlı yakınını veya bakıcıyı ara' : 'Call caregiver directly'
              }
              title={isTr ? 'Kayıtlı yakınını ya da bakıcıyı ara' : 'Call caregiver directly'}
              subtitle={caregiverPhone}
            />
          )}

          {/* 4. Nöbetçi Eczane ve Panik Sireni */}
          {onNavigateToPharmacy && (
            <SosRow
              colors={colors}
              icon="medical-outline"
              onPress={() => {
                handleClose();
                onNavigateToPharmacy();
              }}
              accessibilityLabel={isTr ? 'Nöbetçi eczaneleri göster' : 'Show on-duty pharmacies'}
              title={isTr ? 'Nöbetçi eczane' : 'On-duty pharmacy'}
            />
          )}

          <SosRow
            colors={colors}
            icon={sirenActive ? 'volume-high' : 'volume-mute-outline'}
            urgent={sirenActive}
            onPress={handleToggleSiren}
            accessibilityState={{ selected: sirenActive }}
            accessibilityLabel={
              sirenActive
                ? isTr
                  ? 'Sireni durdur'
                  : 'Stop siren'
                : isTr
                  ? 'Sesli siren çal'
                  : 'Play audible siren'
            }
            title={
              sirenActive
                ? isTr
                  ? 'Sireni durdur'
                  : 'Stop siren'
                : isTr
                  ? 'Sesli siren çal'
                  : 'Audible siren'
            }
          />

          {/* Kapat / İptal */}
          <ClinicalButton
            title={isTr ? 'Kapat, yanlışlıkla bastım' : 'Close, false alarm'}
            variant="secondary"
            onPress={handleClose}
            fullWidth
            style={styles.closeBtn}
          />
        </ScrollView>
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: layout.readableContentMaxWidth,
    borderTopLeftRadius: MENU.radius.sheet,
    borderTopRightRadius: MENU.radius.sheet,
    // ScrollView varsayılan flexGrow:1 taşır; sheet kısa içerikte ekranı doldurmasın.
    flexGrow: 0,
    maxHeight: '92%',
  },
  sheetContent: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  btn112: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: MENU.row.list,
    borderRadius: MENU.radius.action,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.sm,
  },
  btn112Title: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: MENU.row.sheet,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: MENU.radius.action,
  },
  rowIcon: {
    width: MENU.icon.row,
    alignItems: 'center',
  },
  rowTexts: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '500',
  },
  rowSubtitle: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  closeBtn: {
    marginTop: spacing.md,
  },
});
