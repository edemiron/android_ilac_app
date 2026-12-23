/**
 * NotificationsSection — Alarm Melodisi Seçimi, Canlı Ses Seviyesi Testi, Kritik Hatırlatıcılar & Canlı Kilit Ekranı Testi, Bakıcı ve TTS
 */

import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { SettingsSection, SettingRow } from '../../../components/settings';
import { useAlert } from '../../../contexts/AlertContext';
import { darkColors, lightColors } from '../../../contexts/ThemeContext';
import {
  ALARM_SOUND_LIST,
  getSoundDisplayName,
  previewAlarmSound,
  stopAlarmSound,
} from '../../../utils/alarmSoundManager';
import { useOemShieldStatus } from '../../../hooks/useOemShieldStatus';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../../theme/a11y';
import { pickOnColor } from '../../../theme/contrast';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList, UserSettings, AlarmSoundType } from '../../../types';

// Seçili erteleme çipinin dolgusu Amber #F59E0B; beyaz yazı üstünde 2,1:1 kalırdı → koyu mürekkep.
const AMBER_FILL = '#F59E0B';
const ON_AMBER = pickOnColor(AMBER_FILL);

interface NotificationsSectionProps {
  settings: UserSettings;
  updateSettings: (settings: Partial<UserSettings>) => void;
  pickerState: { showVolumePicker?: boolean; showSoundPicker?: boolean };
  togglePicker: (picker: 'showVolumePicker' | 'showSoundPicker') => void;
  closePicker: (picker: 'showVolumePicker' | 'showSoundPicker') => void;
  isDark: boolean;
  navigation: NativeStackNavigationProp<RootStackParamList>;
  language: string;
  onBatteryPress?: () => void;
  /** Teşhis paneline (Canlı Alarm & Sistem Teşhisi kartı) kaydırır. */
  onGoToDiagnostics?: () => void;
}

const VOLUME_LEVELS = [
  {
    value: 30,
    nameTr: '%30 Düşük Seviye',
    nameEn: '30% Low Volume',
    descTr: 'Gece ve sessiz ortamlar için uygundur',
    descEn: 'Suitable for night & quiet rooms',
    icon: 'volume-low',
    color: '#0284C7',
  },
  {
    value: 50,
    nameTr: '%50 Orta Seviye',
    nameEn: '50% Medium Volume',
    descTr: 'Günlük standart ilaç hatırlatmaları',
    descEn: 'Standard daily reminder volume',
    icon: 'volume-medium',
    color: '#0D9488',
  },
  {
    value: 70,
    nameTr: '%70 Standart Yüksek',
    nameEn: '70% Standard High',
    descTr: 'Gürültülü ortamlar ve TV açıkken',
    descEn: 'Ideal for noisy rooms and activities',
    icon: 'volume-high',
    color: '#F59E0B',
  },
  {
    value: 85,
    nameTr: '%85 Güçlü Ses',
    nameEn: '85% Loud Alert',
    descTr: 'Derin uyuyanlar ve hafif işitme güçlüğü',
    descEn: 'For heavy sleepers & light hearing difficulty',
    icon: 'volume-high',
    color: '#EA580C',
  },
  {
    value: 100,
    nameTr: '%100 Maksimum Ses',
    nameEn: '100% Maximum Volume',
    descTr: 'Kritik alarmlar ve derin uyku modu',
    descEn: 'Critical medical alarms & deep sleep',
    icon: 'notifications',
    color: '#EF4444',
  },
];

export function NotificationsSection({
  settings,
  updateSettings,
  pickerState,
  togglePicker,
  closePicker,
  isDark,
  navigation,
  language,
  onBatteryPress,
  onGoToDiagnostics,
}: NotificationsSectionProps) {
  const isTr = language === 'tr';
  const errorInk = (isDark ? darkColors : lightColors).error;
  const [showCriticalDrawer, setShowCriticalDrawer] = useState(true);
  const [showSnoozeDrawer, setShowSnoozeDrawer] = useState(false);

  // İzin durumu, Teşhis paneliyle AYNI paylaşımlı kaynaktan okunur; bu bölüm
  // daha önce hiç izin okumuyordu ve OS izni yokken bile "koruma var" diyordu.
  const { status: shieldStatus, isResolved: isShieldResolved } = useOemShieldStatus();

  // Uyarı YALNIZCA veri hazır ve izin gerçekten kapalıyken gösterilir
  // (ilk render'da flash etmesin).
  const showFullScreenPermissionWarning =
    isShieldResolved && shieldStatus?.fullScreenIntent === false;

  const { showAlert, hideAlert } = useAlert();
  const fullScreenAlarmEnabled = settings.fullScreenAlarmEnabled !== false;

  /**
   * Tam ekran alarm toggle'ı.
   *
   * Onay diyaloğu YALNIZCA KAPATMA yönünde çıkar — açarken çıkmaz.
   * Vurgulu (dolu) buton bilinçli olarak "Vazgeç": riskli seçim (alarmı
   * kapatmak) yalnızca ince çerçeveli buton olarak sunulur.
   */
  const handleToggleFullScreenAlarm = (nextValue: boolean) => {
    if (nextValue) {
      updateSettings({ fullScreenAlarmEnabled: true });
      return;
    }

    showAlert({
      type: 'warning',
      title: isTr ? 'Tam ekran alarmı kapat?' : 'Turn off full-screen alarm?',
      message: isTr
        ? 'İlaç alarmlarınız artık kilit ekranını uyandırmayacak ve tam ekran açılmayacak.\n\nYalnızca normal bildirim gelecek; telefon sessizde veya Rahatsız Etmeyin modundayken ilaç alarmınız SESSİZ KALABİLİR ve dozu kaçırabilirsiniz.'
        : 'Your medication alarms will no longer wake the lock screen or open full screen.\n\nOnly a normal notification will arrive; while the phone is silent or in Do Not Disturb your alarm MAY STAY SILENT and you could miss a dose.',
      buttons: [
        {
          // style: 'cancel' burada SEMANTİK değil, GÖRSEL bir tercih:
          // ince çerçeveli (vurgusuz) buton. Bu stilde otomatik kapanma
          // olmadığı için hideAlert elle çağrılıyor.
          text: isTr ? 'Yine de kapat' : 'Turn off anyway',
          style: 'cancel',
          onPress: () => {
            hideAlert();
            updateSettings({ fullScreenAlarmEnabled: false });
          },
        },
        {
          // Son ve 'cancel' olmayan buton → vurgulu (dolu) buton.
          text: isTr ? 'Vazgeç' : 'Keep it on',
          style: 'default',
        },
      ],
    });
  };

  const currentSoundId = settings.alarmSound || 'soft_chime';
  const currentSoundName = getSoundDisplayName(currentSoundId, language);
  const currentVolume = settings.alarmVolume || 80;

  // Unmount anında sesi durdur
  useEffect(() => {
    return () => {
      stopAlarmSound();
    };
  }, []);

  const handleSelectSound = (soundId: AlarmSoundType) => {
    updateSettings({ alarmSound: soundId });
    previewAlarmSound(settings.alarmVolume || 80, soundId, 2500);
  };

  const handleSelectVolume = (volume: number) => {
    updateSettings({ alarmVolume: volume });
    previewAlarmSound(volume, currentSoundId, 2000);
  };

  return (
    <SettingsSection
      icon="notifications"
      title={isTr ? 'BİLDİRİMLER VE SESLER' : 'NOTIFICATIONS & AUDIO'}
    >
      {/* 1. Alarm Melodisi Seçimi */}
      <SettingRow
        icon={{ name: 'musical-notes', color: '#0D9488' }}
        label={isTr ? 'Alarm Melodisi' : 'Alarm Melody'}
        value={currentSoundName}
        description={isTr ? 'İlaç vaktinde çalacak melodi' : 'Melody to play at pill time'}
        onPress={() => togglePicker('showSoundPicker')}
        showChevron
        chevronDirection={pickerState.showSoundPicker ? 'up' : 'down'}
      />

      {/* Melodi Seçim Listesi (Belirgin İçe Gömülü Çekmece Kapsülü) */}
      {pickerState.showSoundPicker && (
        <View
          style={[
            styles.drawerContainer,
            {
              backgroundColor: isDark ? 'rgba(15, 23, 42, 0.85)' : '#F0FDFA',
              borderColor: isDark ? 'rgba(13, 148, 136, 0.40)' : 'rgba(13, 148, 136, 0.25)',
            },
          ]}
        >
          {/* Çekmece Başlık Şeridi */}
          <View
            style={[
              styles.drawerHeader,
              {
                backgroundColor: isDark ? 'rgba(13, 148, 136, 0.15)' : 'rgba(13, 148, 136, 0.10)',
                borderBottomColor: isDark ? 'rgba(13, 148, 136, 0.25)' : 'rgba(13, 148, 136, 0.15)',
              },
            ]}
          >
            <Ionicons name="musical-notes" size={13} color="#0D9488" style={{ marginRight: 6 }} />
            <Text style={[styles.drawerHeaderText, { color: isDark ? '#2DD4BF' : '#0F766E' }]}>
              {isTr ? 'SEÇİLEBİLİR İLAÇ MELODİLERİ' : 'SELECTABLE REMINDER MELODIES'}
            </Text>
          </View>

          {ALARM_SOUND_LIST.map((sound, idx) => {
            const isSelected = currentSoundId === sound.id;

            return (
              <TouchableOpacity
                key={sound.id}
                style={[
                  styles.drawerItem,
                  idx > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
                  },
                  isSelected && {
                    backgroundColor: isDark
                      ? 'rgba(13, 148, 136, 0.22)'
                      : 'rgba(13, 148, 136, 0.12)',
                  },
                ]}
                onPress={() => handleSelectSound(sound.id)}
                activeOpacity={0.7}
              >
                <View
                  style={[
                    styles.iconBox,
                    {
                      backgroundColor: isDark ? `${sound.color}25` : `${sound.color}15`,
                      borderColor: `${sound.color}40`,
                    },
                  ]}
                >
                  <Ionicons name={sound.icon as any} size={18} color={sound.color} />
                </View>

                <View style={styles.textCol}>
                  <Text
                    style={[
                      styles.itemTitle,
                      {
                        color: isSelected
                          ? isDark
                            ? '#FFFFFF'
                            : '#0F172A'
                          : isDark
                            ? '#E2E8F0'
                            : '#1E293B',
                        fontWeight: isSelected ? '700' : '600',
                      },
                    ]}
                  >
                    {isTr ? sound.nameTr : sound.nameEn}
                  </Text>
                  <Text style={[styles.itemDesc, { color: isDark ? '#94A3B8' : '#64748B' }]}>
                    {isTr ? sound.descriptionTr : sound.descriptionEn}
                  </Text>
                </View>

                {/* Önizle Butonu & Seçim İkonu */}
                <View style={styles.actionCol}>
                  <TouchableOpacity
                    style={[
                      styles.previewButton,
                      {
                        backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#FFFFFF',
                        borderColor: isDark ? 'rgba(255, 255, 255, 0.15)' : '#CBD5E1',
                      },
                    ]}
                    onPress={() => previewAlarmSound(settings.alarmVolume || 80, sound.id, 2500)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="play" size={12} color="#0D9488" />
                    <Text style={[styles.previewText, { color: '#0D9488' }]}>
                      {isTr ? 'Dinle' : 'Play'}
                    </Text>
                  </TouchableOpacity>

                  {isSelected && <Ionicons name="checkmark-circle" size={20} color="#0D9488" />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* 2. Ses Seviyesi & Canlı Test */}
      <SettingRow
        icon={{ name: 'volume-high', color: '#F59E0B' }}
        label={isTr ? 'Ses Seviyesi & Test' : 'Alarm Volume & Test'}
        value={`%${currentVolume}`}
        description={
          isTr
            ? 'Dokununca canlı ses testi çalar. Hayati işaretli ilaçlarda telefonun alarm sesi en az %80 seviyesine çıkarılır.'
            : 'Plays a live sound test. For medicines marked critical, the phone alarm volume is raised to at least 80%.'
        }
        onPress={() => togglePicker('showVolumePicker')}
        showChevron
        chevronDirection={pickerState.showVolumePicker ? 'up' : 'down'}
      />

      {/* Ses Seviyesi Çekmecesi (Alarm Melodisi ile Birebir Aynı Lüks Tasarım) */}
      {pickerState.showVolumePicker && (
        <View
          style={[
            styles.drawerContainer,
            {
              backgroundColor: isDark ? 'rgba(15, 23, 42, 0.85)' : '#F0FDFA',
              borderColor: isDark ? 'rgba(13, 148, 136, 0.40)' : 'rgba(13, 148, 136, 0.25)',
            },
          ]}
        >
          {/* Çekmece Başlık Şeridi */}
          <View
            style={[
              styles.drawerHeader,
              {
                backgroundColor: isDark ? 'rgba(13, 148, 136, 0.15)' : 'rgba(13, 148, 136, 0.10)',
                borderBottomColor: isDark ? 'rgba(13, 148, 136, 0.25)' : 'rgba(13, 148, 136, 0.15)',
              },
            ]}
          >
            <Ionicons name="volume-high" size={13} color="#0D9488" style={{ marginRight: 6 }} />
            <Text style={[styles.drawerHeaderText, { color: isDark ? '#2DD4BF' : '#0F766E' }]}>
              {isTr ? 'SEÇİLEBİLİR SES SEVİYELERİ' : 'SELECTABLE VOLUME LEVELS'}
            </Text>
          </View>

          {VOLUME_LEVELS.map((vol, idx) => {
            const isSelected = currentVolume === vol.value;

            return (
              <TouchableOpacity
                key={vol.value}
                style={[
                  styles.drawerItem,
                  idx > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
                  },
                  isSelected && {
                    backgroundColor: isDark
                      ? 'rgba(13, 148, 136, 0.22)'
                      : 'rgba(13, 148, 136, 0.12)',
                  },
                ]}
                onPress={() => handleSelectVolume(vol.value)}
                activeOpacity={0.7}
              >
                <View
                  style={[
                    styles.iconBox,
                    {
                      backgroundColor: isDark ? `${vol.color}25` : `${vol.color}15`,
                      borderColor: `${vol.color}40`,
                    },
                  ]}
                >
                  <Ionicons name={vol.icon as any} size={18} color={vol.color} />
                </View>

                <View style={styles.textCol}>
                  <Text
                    style={[
                      styles.itemTitle,
                      {
                        color: isSelected
                          ? isDark
                            ? '#FFFFFF'
                            : '#0F172A'
                          : isDark
                            ? '#E2E8F0'
                            : '#1E293B',
                        fontWeight: isSelected ? '700' : '600',
                      },
                    ]}
                  >
                    {isTr ? vol.nameTr : vol.nameEn}
                  </Text>
                  <Text style={[styles.itemDesc, { color: isDark ? '#94A3B8' : '#64748B' }]}>
                    {isTr ? vol.descTr : vol.descEn}
                  </Text>
                </View>

                {/* Test Butonu & Seçim İkonu */}
                <View style={styles.actionCol}>
                  <TouchableOpacity
                    style={[
                      styles.previewButton,
                      {
                        backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : '#FFFFFF',
                        borderColor: isDark ? 'rgba(255, 255, 255, 0.15)' : '#CBD5E1',
                      },
                    ]}
                    onPress={() => previewAlarmSound(vol.value, currentSoundId, 2000)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="play" size={12} color="#0D9488" />
                    <Text style={[styles.previewText, { color: '#0D9488' }]}>
                      {isTr ? 'Test' : 'Test'}
                    </Text>
                  </TouchableOpacity>

                  {isSelected && <Ionicons name="checkmark-circle" size={20} color="#0D9488" />}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Gizlilik: ilaç adı bildirimde ve kilit ekranında görünmesin */}
      <SettingRow
        icon={{ name: 'eye-off', color: '#6366F1' }}
        label={isTr ? 'Hatırlatmalarda ilaç adını gizle' : 'Hide medicine name in reminders'}
        description={
          isTr
            ? 'Bildirimde ve kilit ekranındaki alarmda ilaç adı ve dozu yazmaz; ad yalnızca telefonun kilidi açıkken uygulamada görünür.'
            : 'The notification and the lock-screen alarm omit the medicine name and dose; the name shows only in the app once the phone is unlocked.'
        }
        rightElement={
          <Switch
            value={settings.hideMedicineNameInReminders === true}
            onValueChange={value => updateSettings({ hideMedicineNameInReminders: value })}
            trackColor={{ false: isDark ? '#334155' : '#CBD5E1', true: '#0F766E' }}
            thumbColor={settings.hideMedicineNameInReminders ? '#FFFFFF' : '#F8FAFC'}
          />
        }
      />

      {/* 3. Kilit ekranında tam ekran alarm (Genişletilebilir Inset Drawer) */}
      <SettingRow
        icon={{ name: 'notifications', color: errorInk }}
        label={isTr ? 'Kilit ekranında tam ekran alarm' : 'Full-screen alarm on lock screen'}
        description={
          fullScreenAlarmEnabled
            ? isTr
              ? 'Açık — ilaç vaktinde kilit ekranı uyanır, tam ekran alarm açılır.'
              : 'On — the lock screen wakes and a full-screen alarm opens at dose time.'
            : isTr
              ? 'Kapalı — yalnızca normal bildirim gelir; sesi ve önceliği sistem bildirim ayarlarına ve Rahatsız Etmeyin durumuna tabidir.'
              : 'Off — only a normal notification arrives; its sound and priority follow system notification settings and Do Not Disturb.'
        }
        onPress={() => setShowCriticalDrawer(!showCriticalDrawer)}
        showChevron
        chevronDirection={showCriticalDrawer ? 'up' : 'down'}
        rightElement={
          <Switch
            value={fullScreenAlarmEnabled}
            onValueChange={handleToggleFullScreenAlarm}
            trackColor={{ false: isDark ? '#334155' : '#CBD5E1', true: '#0F766E' }}
            thumbColor={fullScreenAlarmEnabled ? '#FFFFFF' : '#F8FAFC'}
          />
        }
      />

      {/* İzin Uyarısı — toggle açık olsa bile OS izni yoksa tam ekran alarm açılamaz */}
      {showFullScreenPermissionWarning && (
        <View
          style={[
            styles.permissionWarningRow,
            {
              backgroundColor: isDark ? 'rgba(245, 158, 11, 0.14)' : 'rgba(245, 158, 11, 0.10)',
              borderColor: isDark ? 'rgba(251, 191, 36, 0.35)' : 'rgba(217, 119, 6, 0.25)',
            },
          ]}
        >
          <Ionicons name="warning" size={15} color={isDark ? '#FBBF24' : '#D97706'} />
          <Text style={[styles.permissionWarningText, { color: isDark ? '#FCD34D' : '#B45309' }]}>
            {isTr
              ? 'Tam ekran bildirim izni kapalı — bu ayar açık olsa bile alarm kilit ekranında açılamaz. Ayarlar > Bildirimler > Tam ekran bildirimler.'
              : 'Full-screen notification permission is off — the alarm cannot open on the lock screen even with this setting on. Settings > Notifications > Full-screen notifications.'}
          </Text>
        </View>
      )}

      {/* Kritik Hatırlatıcı Detay & Canlı Kilit Ekranı Test Çekmecesi */}
      {showCriticalDrawer && (
        <View
          style={[
            styles.drawerContainer,
            {
              backgroundColor: isDark ? 'rgba(15, 23, 42, 0.85)' : '#FEF2F2',
              borderColor: isDark ? 'rgba(239, 68, 68, 0.40)' : 'rgba(239, 68, 68, 0.25)',
            },
          ]}
        >
          {/* Çekmece Başlık Şeridi */}
          <View
            style={[
              styles.drawerHeader,
              {
                backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : 'rgba(239, 68, 68, 0.10)',
                borderBottomColor: isDark ? 'rgba(239, 68, 68, 0.25)' : 'rgba(239, 68, 68, 0.15)',
              },
            ]}
          >
            <Ionicons
              name="shield-checkmark"
              size={13}
              color={errorInk}
              style={{ marginRight: 6 }}
            />
            <Text style={[styles.drawerHeaderText, { color: errorInk }]}>
              {isTr
                ? 'KİLİT EKRANI & KRİTİK ALARM KORUMASI'
                : 'LOCK SCREEN & CRITICAL ALARM SHIELD'}
            </Text>
          </View>

          {/* 1. Bilgilendirme Satırı */}
          <View style={styles.drawerItem}>
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: isDark ? '#EF444425' : '#EF444415',
                  borderColor: '#EF444440',
                },
              ]}
            >
              <Ionicons name="heart-circle" size={18} color={errorInk} />
            </View>

            <View style={styles.textCol}>
              <Text
                style={[
                  styles.itemTitle,
                  { color: isDark ? '#FFFFFF' : '#0F172A', fontWeight: '700' },
                ]}
              >
                {isTr ? 'Hayati Doz Kaçırma Koruması' : 'Life-saving Dose Protection'}
              </Text>
              <Text style={[styles.itemDesc, { color: isDark ? '#94A3B8' : '#64748B' }]}>
                {fullScreenAlarmEnabled
                  ? isTr
                    ? 'İlaç vaktinde kilit ekranını uyandırır ve tam ekran acil alarm arayüzünü açar.'
                    : 'Wakes lock screen and opens full-screen emergency alarm.'
                  : isTr
                    ? 'Şu an KAPALI — kilit ekranı uyandırılmaz, tam ekran alarm açılmaz.'
                    : 'Currently OFF — the lock screen is not woken and no full-screen alarm opens.'}
              </Text>
            </View>
          </View>

          {/* 2. Teşhis paneline yönlendirme — test butonu TEK yerde (Ekran A) */}
          <TouchableOpacity
            style={[
              styles.drawerItem,
              {
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
                backgroundColor: isDark ? 'rgba(13, 148, 136, 0.14)' : 'rgba(13, 148, 136, 0.07)',
              },
            ]}
            onPress={onGoToDiagnostics}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: isDark ? '#0D948825' : '#0D948815',
                  borderColor: '#0D948840',
                },
              ]}
            >
              <Ionicons name="pulse" size={18} color={isDark ? '#2DD4BF' : '#0D9488'} />
            </View>

            <View style={styles.textCol}>
              <Text
                style={[
                  styles.itemTitle,
                  { color: isDark ? '#FFFFFF' : '#0F172A', fontWeight: '700' },
                ]}
              >
                {isTr ? 'Alarm çalışıyor mu?' : 'Is the alarm working?'}
              </Text>
              <Text style={[styles.itemDesc, { color: isDark ? '#94A3B8' : '#64748B' }]}>
                {isTr
                  ? 'Teşhis panelinde test edin — süre seçip adım adım sonucu görün.'
                  : 'Test it in the diagnostics panel — pick a delay and see step-by-step results.'}
              </Text>
            </View>

            <Ionicons name="arrow-up-circle" size={22} color={isDark ? '#2DD4BF' : '#0D9488'} />
          </TouchableOpacity>
        </View>
      )}

      {/* 4. Alarm Erteleme (Snooze) Ayarları */}
      <SettingRow
        icon={{ name: 'time', color: '#F59E0B' }}
        label={isTr ? 'Alarm Erteleme (Snooze)' : 'Alarm Snooze'}
        value={`${settings.snoozeDuration || 5} ${isTr ? 'dk' : 'min'} • ${settings.maxSnoozeCount || 3} ${isTr ? 'tekrar' : 'repeats'}`}
        description={
          isTr
            ? 'Alarm çaldığında erteleme süresi ve maksimum sınır'
            : 'Snooze duration and maximum repeat limit'
        }
        onPress={() => setShowSnoozeDrawer(prev => !prev)}
        showChevron
        chevronDirection={showSnoozeDrawer ? 'up' : 'down'}
      />

      {showSnoozeDrawer && (
        <View
          style={[
            styles.drawerContainer,
            {
              backgroundColor: isDark ? 'rgba(15, 23, 42, 0.85)' : '#FFFBEB',
              borderColor: isDark ? 'rgba(245, 158, 11, 0.40)' : 'rgba(245, 158, 11, 0.30)',
            },
          ]}
        >
          <View
            style={[
              styles.drawerHeader,
              {
                backgroundColor: isDark ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.10)',
                borderBottomColor: isDark ? 'rgba(245, 158, 11, 0.25)' : 'rgba(245, 158, 11, 0.15)',
              },
            ]}
          >
            <Ionicons name="time" size={13} color="#F59E0B" style={{ marginRight: 6 }} />
            <Text style={[styles.drawerHeaderText, { color: isDark ? '#FCD34D' : '#92400E' }]}>
              {isTr ? 'ERTELEME & TEKRAR KONTROLÜ' : 'SNOOZE & REPEAT CONTROL'}
            </Text>
          </View>

          {/* Erteleme Süresi */}
          <View style={{ paddingHorizontal: 14, paddingTop: 10, paddingBottom: 6 }}>
            <Text style={[styles.snoozeLabel, { color: isDark ? '#E2E8F0' : '#334155' }]}>
              {isTr ? 'Erteleme Süresi (Dakika):' : 'Snooze Duration (Minutes):'}
            </Text>
            <View style={styles.chipRow}>
              {[5, 10, 15, 20].map(mins => {
                const isSelected = (settings.snoozeDuration || 5) === mins;
                return (
                  <TouchableOpacity
                    key={`dur-${mins}`}
                    onPress={() => updateSettings({ snoozeDuration: mins })}
                    style={[
                      styles.snoozeChip,
                      {
                        backgroundColor: isSelected
                          ? AMBER_FILL
                          : isDark
                            ? 'rgba(255, 255, 255, 0.08)'
                            : 'rgba(0, 0, 0, 0.05)',
                        borderColor: isSelected ? '#D97706' : isDark ? '#334155' : '#CBD5E1',
                      },
                    ]}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        {
                          color: isSelected ? ON_AMBER : isDark ? '#94A3B8' : '#475569',
                          fontWeight: isSelected ? '700' : '500',
                        },
                      ]}
                    >
                      {mins} {isTr ? 'dk' : 'min'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Maksimum Tekrar Hakkı */}
          <View style={{ paddingHorizontal: 14, paddingTop: 6, paddingBottom: 12 }}>
            <Text style={[styles.snoozeLabel, { color: isDark ? '#E2E8F0' : '#334155' }]}>
              {isTr ? 'Maksimum Erteleme Hakkı:' : 'Maximum Repeat Limit:'}
            </Text>
            <View style={styles.chipRow}>
              {[1, 2, 3, 5].map(cnt => {
                const isSelected = (settings.maxSnoozeCount || 3) === cnt;
                return (
                  <TouchableOpacity
                    key={`cnt-${cnt}`}
                    onPress={() => updateSettings({ maxSnoozeCount: cnt })}
                    style={[
                      styles.snoozeChip,
                      {
                        backgroundColor: isSelected
                          ? AMBER_FILL
                          : isDark
                            ? 'rgba(255, 255, 255, 0.08)'
                            : 'rgba(0, 0, 0, 0.05)',
                        borderColor: isSelected ? '#D97706' : isDark ? '#334155' : '#CBD5E1',
                      },
                    ]}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        {
                          color: isSelected ? ON_AMBER : isDark ? '#94A3B8' : '#475569',
                          fontWeight: isSelected ? '700' : '500',
                        },
                      ]}
                    >
                      {cnt} {isTr ? 'kez' : 'times'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      )}

      {/* 5. Aile & Bakıcı Takibi */}
      <SettingRow
        icon={{ name: 'people', color: '#0D9488' }}
        label={isTr ? 'Aile & Bakıcı Takibi' : 'Caregiver Alerts'}
        description={
          isTr ? 'Yakınlarınız için anlık doz bildirimleri' : 'Instant notifications for family'
        }
        onPress={() => navigation.navigate('Caregiver')}
        showChevron
      />

      {/* 6. Sesli Bildirimler (TTS) */}
      <SettingRow
        icon={{ name: 'mic', color: '#6366F1' }}
        label={isTr ? 'Sesli Bildirimler (TTS)' : 'Voice Announcements'}
        description={
          isTr ? 'İlaç isimlerini ve dozları sesli oku' : 'Speak medicine names & dosages'
        }
        onPress={() => navigation.navigate('TtsSettings')}
        showChevron
      />

      {/* 7. Pil & Güç Optimizasyonu */}
      <SettingRow
        icon={{ name: 'battery-charging', color: '#10B981' }}
        label={isTr ? 'Pil & Güç Optimizasyonu' : 'Battery & Power Optimization'}
        description={
          isTr
            ? 'Alarmların kaçmaması için arka plan ve pil rehberi'
            : 'Background power and battery whitelist guide'
        }
        onPress={onBatteryPress}
        showChevron
      />
    </SettingsSection>
  );
}

const styles = StyleSheet.create({
  permissionWarningRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginHorizontal: 12,
    marginTop: 4,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  permissionWarningText: {
    flex: 1,
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
  },
  drawerContainer: {
    marginHorizontal: 12,
    marginVertical: 8,
    borderRadius: 16,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  drawerHeaderText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '800',
    letterSpacing: 0.3,
    flexShrink: 1,
  },
  drawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    borderWidth: 1,
  },
  textCol: {
    flex: 1,
    marginRight: 8,
  },
  itemTitle: {
    fontSize: 14,
    marginBottom: 2,
  },
  itemDesc: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  actionCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  previewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    gap: 4,
  },
  previewText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '700',
  },
  snoozeLabel: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
    marginBottom: 6,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
  },
  snoozeChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontSize: MIN_FONT_SIZE,
  },
});
