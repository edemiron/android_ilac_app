/**
 * MedicineAddedCelebrationModal — İlaç Başarıyla Kaydedildi Kutlama Modalı
 *
 * Kullanıcı yeni ilaç eklediğinde veya güncellediğinde;
 * animasyonlu onay rozeti, ilk doz hatırlatma saati ve
 * tatmin edici haptik titreşim eşliğinde görsel bir onay deneyimi sunar.
 */

import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Linking, Share } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import type { ThemeColors } from '../../contexts/ThemeContext';
import { useReduceMotion } from '../../hooks/useReduceMotion';
import { MIN_FONT_SIZE } from '../../theme/a11y';
import { getMenuColors, MENU } from '../../theme/menu';
import { ClinicalButton } from '../common/ClinicalButton';
import { ModalSheet } from '../common/ModalSheet';

export interface CelebrationData {
  visible: boolean;
  medicineName: string;
  dosageAmount?: string;
  medicineForm?: string;
  frequency?: number;
  firstReminderTime?: string;
  isTomorrow?: boolean;
  isEditing?: boolean;
}

interface Props {
  data: CelebrationData;
  onDismiss: () => void;
  colors: ThemeColors;
  language: 'tr' | 'en';
}

export function MedicineAddedCelebrationModal({ data, onDismiss, colors, language }: Props) {
  const isTr = language === 'tr';
  const scaleAnim = useRef(new Animated.Value(0.3)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const reduceMotion = useReduceMotion();
  const menu = getMenuColors(colors);

  // Haptik titreşim: animasyon tercihinden bağımsız, yalnız açılışta bir kez.
  useEffect(() => {
    if (data.visible) {
      ReactNativeHapticFeedback.trigger('notificationSuccess');
    }
  }, [data.visible]);

  useEffect(() => {
    if (!data.visible) {
      scaleAnim.setValue(0.3);
      opacityAnim.setValue(0);
      return;
    }

    // Sistemde "hareketi azalt" açıksa dekoratif hareket yok; rozet doğrudan görünür.
    if (reduceMotion) {
      scaleAnim.setValue(1);
      opacityAnim.setValue(1);
      return;
    }

    // Giriş animasyonu
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 250,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();

    // Nabız (pulse) animasyonu — sonsuz döngü, cleanup'ta durdurulur.
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.12,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();

    return () => {
      loop.stop();
      pulseAnim.setValue(1);
    };
  }, [data.visible, reduceMotion, scaleAnim, opacityAnim, pulseAnim]);

  const handleShareWithFamily = async () => {
    try {
      ReactNativeHapticFeedback.trigger('impactMedium');
      const medInfo = `${data.medicineName}${data.dosageAmount ? ` (${data.dosageAmount})` : ''}`;
      const label = data.isEditing
        ? isTr
          ? 'Sonraki doz'
          : 'Next dose'
        : isTr
          ? 'İlk doz'
          : 'First dose';
      const dayLabel = data.isTomorrow ? (isTr ? 'yarın' : 'tomorrow') : isTr ? 'bugün' : 'today';
      const timeInfo = data.firstReminderTime
        ? isTr
          ? ` ${label} saati: ${dayLabel} ${data.firstReminderTime}.`
          : ` ${label} time: ${dayLabel} ${data.firstReminderTime}.`
        : '';

      const actionText = data.isEditing
        ? isTr
          ? 'ilacımın kullanım saatlerini güncelledim'
          : 'updated my medicine schedule'
        : isTr
          ? 'ilacımı takvime ekledim'
          : 'added to my Medicine Reminder app';

      const message = isTr
        ? `🔔 Merhaba! İlaç Hatırlatıcı uygulamasında "${medInfo}" ${actionText}.${timeInfo}\n\nDozlarımı ve tedavi durumumu canlı takip edebilmek için uygulamayı indirip refakatçi olarak bağlanabilirsin: https://ilachatirlatici.app`
        : `🔔 Hello! I just ${actionText} for "${medInfo}".${timeInfo}\n\nYou can track my doses and health status by downloading the app: https://ilachatirlatici.app`;

      const whatsappUrl = `whatsapp://send?text=${encodeURIComponent(message)}`;
      const canOpen = await Linking.canOpenURL(whatsappUrl);
      if (canOpen) {
        await Linking.openURL(whatsappUrl);
      } else {
        await Share.share({
          message,
          title: isTr ? 'İlaç Takibi Paylaşımı' : 'Medicine Tracking Share',
        });
      }
    } catch {
      // sessizce devam et
    } finally {
      onDismiss();
    }
  };

  if (!data.visible) return null;

  const title = data.isEditing
    ? isTr
      ? 'İlaç güncellendi'
      : 'Medicine updated'
    : isTr
      ? 'İlaç başarıyla eklendi'
      : 'Medicine added';

  const dayText = data.isTomorrow ? (isTr ? 'yarın' : 'tomorrow') : isTr ? 'bugün' : 'today';
  const reminderText = data.isEditing
    ? isTr
      ? `Sonraki doz ${dayText} saat ${data.firstReminderTime}'de`
      : `Next dose ${dayText} at ${data.firstReminderTime}`
    : isTr
      ? `İlk doz ${dayText} saat ${data.firstReminderTime}'de`
      : `First dose ${dayText} at ${data.firstReminderTime}`;

  // Dışa dokunmak ve geri tuşu kapatır (eski davranış); ayrı kapat düğmesi yok, "Harika" kapatır.
  return (
    <ModalSheet
      visible={data.visible}
      title={title}
      showCloseButton={false}
      scrollable
      closeLabel={isTr ? 'Kapat' : 'Close'}
      onClose={onDismiss}
      actions={
        <>
          {/* Aileye / bakıcıya paylaşım */}
          <ClinicalButton
            title={isTr ? 'Aileye veya bakıcıya bildir' : 'Share with family or caregiver'}
            variant="secondary"
            icon="logo-whatsapp"
            fullWidth
            onPress={handleShareWithFamily}
            testID="share-with-family-btn"
          />
          <ClinicalButton
            title={isTr ? 'Harika!' : 'Great!'}
            accessibilityLabel={isTr ? 'Harika, kapat' : 'Great, close'}
            fullWidth
            onPress={onDismiss}
            testID="confirm-celebration-btn"
          />
        </>
      }
    >
      <View style={styles.content}>
        {/* Onay rozeti: tek ton (vurgu rengi), giriş ve nabız animasyonu korunur */}
        <Animated.View
          style={[
            styles.badgeContainer,
            { opacity: opacityAnim, transform: [{ scale: scaleAnim }] },
          ]}
        >
          <Animated.View
            style={[
              styles.pulseRing,
              { backgroundColor: menu.selectedSurface, transform: [{ scale: pulseAnim }] },
            ]}
          />
          <Ionicons name="checkmark-circle" size={56} color={menu.eyeFill} />
        </Animated.View>

        {/* İlaç özeti */}
        <View style={[styles.summaryBadge, { backgroundColor: colors.background }]}>
          <Ionicons
            name="medkit-outline"
            size={MENU.icon.row}
            color={menu.icon}
            style={styles.summaryIcon}
          />
          <Text style={[styles.summaryText, { color: menu.label }]}>
            {data.medicineName}
            {data.dosageAmount ? ` (${data.dosageAmount})` : ''}
          </Text>
        </View>

        {/* Hatırlatma saati */}
        {data.firstReminderTime ? (
          <View style={styles.reminderRow}>
            <Ionicons name="alarm-outline" size={MENU.icon.row} color={menu.icon} />
            <Text style={[styles.reminderText, { color: menu.label }]}>{reminderText}</Text>
          </View>
        ) : null}
      </View>
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
  },
  badgeContainer: {
    width: 90,
    height: 90,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  pulseRing: {
    position: 'absolute',
    width: 88,
    height: 88,
    borderRadius: 44,
  },
  summaryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: MENU.radius.action,
    marginBottom: 12,
  },
  summaryIcon: {
    marginRight: 8,
  },
  summaryText: {
    flexShrink: 1,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
  },
  reminderText: {
    flexShrink: 1,
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
  },
});
