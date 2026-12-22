/**
 * EmergencySosModal.tsx — Acil Durum & SOS Yardım Merkezi Modalı (Sprint 104)
 *
 * Hayat kurtarıcı tek dokunuşla 112 Acil Çağrı, bağlı tüm bakıcılara anında
 * yüksek öncelikli canlı alarm ve konum gönderme, acil arama ve panik sireni.
 */

import { useState, useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  ActivityIndicator,
  Alert,
  Vibration,
  Platform,
  ScrollView,
  AccessibilityInfo,
  findNodeHandle,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { sendEmergencySosToCaregivers } from '../../services/caregiverService';
import { playAlarmSound, stopAlarmSound } from '../../utils/alarmSoundManager';
import { getTelUri } from '../../utils/phoneHelpers';
import type { ThemeColors } from '../../contexts/ThemeContext';
import { pickOnColor } from '../../theme/contrast';

// SOS kırmızı dolgusu ve 'gönderildi' yeşil dolgusu; üstlerindeki yazı/ikon
// rengi dolgudan kontrastla türetilir (kırmızıda beyaz 4,83:1, yeşilde koyu mürekkep).
const SOS_RED = '#DC2626';
const ON_SOS_RED = pickOnColor(SOS_RED);
const SOS_SENT_GREEN = '#10B981';
const ON_SOS_SENT_GREEN = pickOnColor(SOS_SENT_GREEN);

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
      Alert.alert(
        isTr ? 'Arama Başlatılamadı' : 'Cannot Dial',
        isTr
          ? 'Lütfen telefonunuzun tuş takımından doğrudan 112 numarasını arayınız.'
          : 'Please dial emergency services directly from your phone keypad.'
      );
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
      Alert.alert(
        isTr ? 'Kayıtlı Numara Yok' : 'No Phone Number',
        isTr
          ? 'Henüz bir bakıcı telefon numarası kaydedilmemiş. Ayarlar ekranından numara ekleyebilirsiniz.'
          : 'No caregiver phone number registered yet.'
      );
      return;
    }
    try {
      const telUrl = getTelUri(caregiverPhone);
      await Linking.openURL(telUrl);
    } catch {
      Alert.alert(isTr ? 'Hata' : 'Error', isTr ? 'Arama başlatılamadı.' : 'Could not start call.');
    }
  };

  const handleSendSosToCaregivers = async () => {
    if (!userId) {
      Alert.alert(
        isTr ? 'Giriş Gerekli' : 'Login Required',
        isTr ? 'Bakıcılara SOS göndermek için oturum açmalısınız.' : 'Please log in to send SOS.'
      );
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
        Alert.alert(
          isTr ? '🚨 SOS Bildirimi İletildi' : '🚨 SOS Alert Dispatched',
          isTr
            ? `${res.sentCount} bağlı bakıcınıza yüksek öncelikli acil durum alarmı ve bildirimi gönderildi.`
            : `Emergency SOS dispatched to ${res.sentCount} caregiver(s).`
        );
      } else if (res.reason === 'unconfirmed') {
        Alert.alert(
          isTr ? 'SOS Ulaşmamış Olabilir' : 'SOS May Not Have Been Delivered',
          isTr
            ? "Acil bildirimin yakınlarınıza ulaştığı doğrulanamadı. İnternet bağlantınız kopmuş olabilir. Beklemeyin: 112'yi ya da bir yakınınızı telefonla arayın."
            : 'We could not confirm that your alert reached your caregivers. You may be offline. Do not wait: call emergency services or a relative.',
          [
            { text: isTr ? 'Kapat' : 'Close', style: 'cancel' },
            { text: isTr ? "112'yi Ara" : 'Call 112', onPress: handleCall112 },
          ]
        );
      } else {
        Alert.alert(
          isTr ? 'Uyarı' : 'Notice',
          res.error || (isTr ? 'Çağrı gönderilemedi.' : 'Could not dispatch SOS.')
        );
      }
    } catch (err: any) {
      Alert.alert(
        isTr ? 'Hata' : 'Error',
        err?.message || (isTr ? 'İletim başarısız.' : 'Failed to deliver.')
      );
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
      Alert.alert(
        isTr ? '🔊 Panik Sireni Aktif' : '🔊 Panic Siren Active',
        isTr
          ? 'Cihaz çevredeki insanların dikkatini çekmek için yüksek sesli siren ve acil durum sinyali veriyor.'
          : 'Device is emitting a loud emergency siren and vibration alert.',
        [
          {
            text: isTr ? 'Sireni Sustur' : 'Stop Siren',
            onPress: () => {
              stopAlarmSound().catch(() => {});
              Vibration.cancel();
              setSirenActive(false);
            },
          },
        ]
      );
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

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
      onShow={focusTitle}
      statusBarTranslucent
    >
      <View
        style={[styles.overlay, { paddingTop: 20 + insets.top, paddingBottom: 20 + insets.bottom }]}
      >
        <ScrollView
          style={[styles.card, { backgroundColor: colors.card, borderColor: '#EF4444' }]}
          contentContainerStyle={styles.cardContent}
          bounces={false}
          showsVerticalScrollIndicator
          persistentScrollbar
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.badge}>
              <Ionicons name="warning" size={24} color={ON_SOS_RED} />
            </View>
            <View style={styles.headerTextContainer}>
              <Text
                ref={titleRef}
                style={[styles.title, { color: colors.error }]}
                accessibilityRole="header"
              >
                {isTr ? 'Acil Durum & SOS Merkezi' : 'Emergency SOS Center'}
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                {isTr
                  ? 'Gerektiğinde hemen yardım çağırın veya yakınlarınıza haber verin.'
                  : 'Quickly call for emergency assistance or alert caregivers.'}
              </Text>
            </View>
          </View>

          {/* 1. 112 Acil Yardım Çağır (Büyük Kırmızı Buton) */}
          <TouchableOpacity
            style={styles.btn112}
            onPress={handleCall112}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={
              isTr ? '112 Acil Çağrı Merkezini ara' : 'Call emergency services, 112'
            }
          >
            <View style={styles.btn112IconWrapper}>
              <Ionicons name="call" size={28} color={ON_SOS_RED} />
            </View>
            <View style={styles.btn112Content}>
              <Text style={styles.btn112Title}>
                {isTr ? '112 Acil Çağrı Merkezi' : 'Call Emergency (112 / 911)'}
              </Text>
              <Text style={styles.btn112Subtitle}>
                {isTr
                  ? 'Ambulans, İtfaiye, Polis (Ücretsiz & Anında)'
                  : 'Direct emergency dispatch call'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={24} color={ON_SOS_RED} />
          </TouchableOpacity>

          {/* 2. Bakıcılara Canlı SOS Bildirimi Gönder */}
          <TouchableOpacity
            style={[
              styles.actionBtn,
              {
                backgroundColor: sosSent ? '#059669' : colors.background,
                borderColor: sosSent ? '#10B981' : '#F87171',
              },
            ]}
            onPress={handleSendSosToCaregivers}
            disabled={sendingSos}
            activeOpacity={0.8}
            accessibilityRole="button"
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
          >
            <View
              style={[
                styles.actionIconBadge,
                { backgroundColor: sosSent ? SOS_SENT_GREEN : '#FEE2E2' },
              ]}
            >
              {sendingSos ? (
                <ActivityIndicator size="small" color="#DC2626" />
              ) : (
                <Ionicons
                  name={sosSent ? 'checkmark-circle' : 'radio-outline'}
                  size={24}
                  color={sosSent ? ON_SOS_SENT_GREEN : SOS_RED}
                />
              )}
            </View>
            <View style={styles.actionContent}>
              <Text style={[styles.actionTitle, { color: colors.text }]}>
                {sosSent
                  ? isTr
                    ? '✅ Yakınlarınıza Acil Bildirim İletildi'
                    : '✅ SOS Sent to Caregivers'
                  : isTr
                    ? 'Yakınlarıma Acil Bildirim Gönder'
                    : 'Broadcast SOS to Caregivers'}
              </Text>
              <Text style={[styles.actionSubtitle, { color: colors.textSecondary }]}>
                {isTr
                  ? 'Tüm bağlı yakınlarınızın telefonuna sesli acil uyarı gider'
                  : 'Sends high-priority alarm notification to all active caregivers'}
              </Text>
            </View>
          </TouchableOpacity>

          {/* 3. Kayıtlı Yakını / Bakıcıyı Ara */}
          {caregiverPhone && (
            <TouchableOpacity
              style={[
                styles.actionBtn,
                { backgroundColor: colors.background, borderColor: colors.border },
              ]}
              onPress={handleCallCaregiver}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={
                isTr ? 'Kayıtlı yakınını veya bakıcıyı ara' : 'Call caregiver directly'
              }
            >
              <View style={[styles.actionIconBadge, { backgroundColor: '#E0F2FE' }]}>
                <Ionicons name="person" size={22} color="#0284C7" />
              </View>
              <View style={styles.actionContent}>
                <Text style={[styles.actionTitle, { color: colors.text }]}>
                  {isTr ? 'Kayıtlı Yakınını / Bakıcıyı Ara' : 'Call Caregiver Directly'}
                </Text>
                <Text style={[styles.actionSubtitle, { color: colors.textSecondary }]}>
                  {caregiverPhone}
                </Text>
              </View>
            </TouchableOpacity>
          )}

          {/* 4. Alt Hızlı Butonlar: Nöbetçi Eczane & Panik Sireni */}
          <View style={styles.quickActionsRow}>
            {onNavigateToPharmacy && (
              <TouchableOpacity
                style={[
                  styles.quickBtn,
                  { backgroundColor: colors.background, borderColor: colors.border },
                ]}
                onPress={() => {
                  handleClose();
                  onNavigateToPharmacy();
                }}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={isTr ? 'Nöbetçi eczaneleri göster' : 'Show on-duty pharmacies'}
              >
                <Ionicons name="medical" size={20} color="#10B981" style={{ marginRight: 6 }} />
                <Text style={[styles.quickBtnText, { color: colors.text }]}>
                  {isTr ? 'Nöbetçi Eczane' : 'Pharmacy'}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.quickBtn,
                {
                  backgroundColor: sirenActive ? '#FEF2F2' : colors.background,
                  borderColor: sirenActive ? '#EF4444' : colors.border,
                },
              ]}
              onPress={handleToggleSiren}
              activeOpacity={0.8}
              accessibilityRole="button"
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
            >
              <Ionicons
                name={sirenActive ? 'volume-high' : 'volume-mute-outline'}
                size={20}
                color="#DC2626"
                style={{ marginRight: 6 }}
              />
              <Text style={[styles.quickBtnText, { color: sirenActive ? '#DC2626' : colors.text }]}>
                {sirenActive
                  ? isTr
                    ? 'Sireni Durdur'
                    : 'Stop Siren'
                  : isTr
                    ? 'Sesli Siren Çal'
                    : 'Audible Siren'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Kapat / İptal Butonu */}
          <TouchableOpacity
            style={[styles.closeBtn, { borderColor: colors.border }]}
            onPress={handleClose}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={isTr ? 'Kapat, yanlışlıkla bastım' : 'Close, false alarm'}
          >
            <Text style={[styles.closeBtnText, { color: colors.textSecondary }]}>
              {isTr ? 'Kapat / Yanlışlıkla Bastım' : 'Close / False Alarm'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 24,
    borderWidth: 2,
    // ScrollView varsayılan flexGrow:1 taşır; kart kısa içerikte ekranı doldurmasın.
    flexGrow: 0,
    maxHeight: '92%',
    ...Platform.select({
      ios: {
        shadowColor: '#EF4444',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.35,
        shadowRadius: 12,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  cardContent: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 18,
  },
  badge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: SOS_RED,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  headerTextContainer: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  btn112: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: SOS_RED,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  btn112IconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  btn112Content: {
    flex: 1,
  },
  btn112Title: {
    color: ON_SOS_RED,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 2,
  },
  btn112Subtitle: {
    color: ON_SOS_RED,
    fontSize: 14,
    fontWeight: '500',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 14,
    marginBottom: 10,
  },
  actionIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  actionSubtitle: {
    fontSize: 14,
    lineHeight: 18,
  },
  quickActionsRow: {
    flexDirection: 'row',
    // Büyük yazı ölçeğinde iki düğme alt alta insin (taşma/kesilme yok).
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
    marginBottom: 14,
  },
  quickBtn: {
    flexGrow: 1,
    flexBasis: '45%',
    minHeight: 48,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  quickBtnText: {
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'center',
  },
  closeBtn: {
    minHeight: 48,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
