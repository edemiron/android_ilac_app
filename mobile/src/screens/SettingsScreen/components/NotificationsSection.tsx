/**
 * NotificationsSection — "Alarm ve ses" bölümü: melodi, ses seviyesi, kilit ekranı alarmı,
 * erteleme, ilaç adını gizleme, sesli bildirimler ve pil ayarı.
 *
 * Seçimler alt sayfada (sheet) yapılır ve dokununca hemen kaydedilir; satırın ikinci satırı
 * şimdiki değeri söyler.
 */

import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { SettingsSection, SettingRow } from '../../../components/settings';
import { Chip } from '../../../components/common/Chip';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { ModalSheet } from '../../../components/common/ModalSheet';
import { OptionSheet } from '../../../components/common/OptionSheet';
import { useAlert } from '../../../contexts/AlertContext';
import { useTheme } from '../../../contexts/ThemeContext';
import {
  ALARM_SOUND_LIST,
  getSoundDisplayName,
  previewAlarmSound,
  stopAlarmSound,
} from '../../../utils/alarmSoundManager';
import { useOemShieldStatus } from '../../../hooks/useOemShieldStatus';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';
import { spacing } from '../../../theme/tokens';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList, UserSettings, AlarmSoundType } from '../../../types';

interface NotificationsSectionProps {
  settings: UserSettings;
  updateSettings: (settings: Partial<UserSettings>) => void;
  pickerState: { showVolumePicker?: boolean; showSoundPicker?: boolean };
  togglePicker: (picker: 'showVolumePicker' | 'showSoundPicker') => void;
  closePicker: (picker: 'showVolumePicker' | 'showSoundPicker') => void;
  navigation: NativeStackNavigationProp<RootStackParamList>;
  language: string;
  onBatteryPress?: () => void;
  /** Alarm durum kartına kaydırır (test düğmesi yalnız oradadır). */
  onGoToDiagnostics?: () => void;
}

const VOLUME_LEVELS = [
  {
    value: 30,
    nameTr: '%30, düşük',
    nameEn: '30%, low',
    descTr: 'Gece ve sessiz ortamlar için',
    descEn: 'For night and quiet rooms',
  },
  {
    value: 50,
    nameTr: '%50, orta',
    nameEn: '50%, medium',
    descTr: 'Günlük hatırlatmalar için',
    descEn: 'For everyday reminders',
  },
  {
    value: 70,
    nameTr: '%70, yüksek',
    nameEn: '70%, high',
    descTr: 'Gürültülü ortamlar ve televizyon açıkken',
    descEn: 'For noisy rooms and while the TV is on',
  },
  {
    // Uygulamanın varsayılanı: listede olmazsa hiçbir seçenek seçili görünmez.
    value: 80,
    nameTr: '%80, standart',
    nameEn: '80%, standard',
    descTr: 'Çoğu ev ve iş ortamı için',
    descEn: 'For most homes and workplaces',
  },
  {
    value: 85,
    nameTr: '%85, güçlü',
    nameEn: '85%, loud',
    descTr: 'Derin uyuyanlar ve hafif işitme güçlüğü için',
    descEn: 'For heavy sleepers and mild hearing difficulty',
  },
  {
    value: 100,
    nameTr: '%100, en yüksek',
    nameEn: '100%, maximum',
    descTr: 'Hayati alarmlar ve derin uyku için',
    descEn: 'For critical alarms and deep sleep',
  },
];

const SNOOZE_DURATIONS = [5, 10, 15, 20];
const SNOOZE_COUNTS = [1, 2, 3, 5];
const SOUND_PREVIEW_MS = 2500;
const VOLUME_PREVIEW_MS = 2000;

export function NotificationsSection({
  settings,
  updateSettings,
  pickerState,
  togglePicker,
  closePicker,
  navigation,
  language,
  onBatteryPress,
  onGoToDiagnostics,
}: NotificationsSectionProps) {
  const isTr = language === 'tr';
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const [showLockSheet, setShowLockSheet] = useState(false);
  const [showSnoozeSheet, setShowSnoozeSheet] = useState(false);
  // Şu an çalan önizleme (melodi kimliği ya da ses yüzdesi); süre dolunca ya da sayfa kapanınca boşalır.
  const [previewing, setPreviewing] = useState<string | number | null>(null);
  const previewTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // İzin durumu, alarm durum kartıyla AYNI paylaşımlı kaynaktan okunur.
  const { status: shieldStatus, isResolved: isShieldResolved } = useOemShieldStatus();

  // Uyarı YALNIZCA veri hazır ve izin gerçekten kapalıyken gösterilir
  // (ilk render'da flash etmesin).
  const showFullScreenPermissionWarning =
    isShieldResolved && shieldStatus?.fullScreenIntent === false;
  const batteryIgnored = isShieldResolved ? shieldStatus?.batteryOptimizationIgnored : undefined;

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
  const snoozeDuration = settings.snoozeDuration || 5;
  const maxSnoozeCount = settings.maxSnoozeCount || 3;

  const clearPreviewTimer = () => {
    if (previewTimer.current) clearTimeout(previewTimer.current);
    previewTimer.current = null;
  };

  // Unmount anında sesi durdur
  useEffect(() => {
    return () => {
      if (previewTimer.current) clearTimeout(previewTimer.current);
      stopAlarmSound();
    };
  }, []);

  const markPreviewing = (key: string | number, durationMs: number) => {
    clearPreviewTimer();
    setPreviewing(key);
    previewTimer.current = setTimeout(() => setPreviewing(null), durationMs);
  };

  const previewSound = (soundId: AlarmSoundType) => {
    previewAlarmSound(settings.alarmVolume || 80, soundId, SOUND_PREVIEW_MS);
    markPreviewing(soundId, SOUND_PREVIEW_MS);
  };

  const previewVolume = (volume: number) => {
    previewAlarmSound(volume, currentSoundId, VOLUME_PREVIEW_MS);
    markPreviewing(volume, VOLUME_PREVIEW_MS);
  };

  const handleSelectSound = (soundId: AlarmSoundType) => {
    updateSettings({ alarmSound: soundId });
    previewSound(soundId);
  };

  const handleSelectVolume = (volume: number) => {
    updateSettings({ alarmVolume: volume });
    previewVolume(volume);
  };

  // Sayfa kapanınca çalan önizleme susar.
  const closeSoundSheet = (picker: 'showSoundPicker' | 'showVolumePicker') => {
    clearPreviewTimer();
    setPreviewing(null);
    stopAlarmSound();
    closePicker(picker);
  };

  /** Seçmeden dinleme düğmesi; çalarken hoparlör ikonu gösterir. */
  const previewButton = (key: string | number, name: string, onPress: () => void) => (
    <TouchableOpacity
      style={styles.previewButton}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={isTr ? `${name}: dinle` : `Play ${name}`}
      accessibilityState={{ busy: previewing === key }}
    >
      <Ionicons
        name={previewing === key ? 'volume-high' : 'play-outline'}
        size={MENU.icon.header}
        color={previewing === key ? colors.primaryText : menu.icon}
      />
    </TouchableOpacity>
  );

  const permissionWarning = showFullScreenPermissionWarning ? (
    <View style={styles.warningRow}>
      <Ionicons name="warning-outline" size={MENU.icon.header} color={colors.warningText} />
      <Text style={[styles.warningText, { color: menu.label }]}>
        {isTr
          ? 'Tam ekran bildirim izni kapalı. Bu ayar açık olsa bile alarm kilit ekranında açılamaz. Telefonda: Ayarlar > Bildirimler > Tam ekran bildirimler.'
          : 'Full-screen notification permission is off. The alarm cannot open on the lock screen even with this setting on. On the phone: Settings > Notifications > Full-screen notifications.'}
      </Text>
    </View>
  ) : null;

  return (
    <>
      <SettingsSection title={isTr ? 'Alarm ve ses' : 'Alarm and sound'}>
        <SettingRow
          icon="musical-notes"
          label={isTr ? 'Alarm melodisi' : 'Alarm melody'}
          description={currentSoundName}
          onPress={() => togglePicker('showSoundPicker')}
          showChevron
        />

        <SettingRow
          icon="volume-high"
          label={isTr ? 'Ses seviyesi' : 'Volume'}
          description={`%${currentVolume}`}
          onPress={() => togglePicker('showVolumePicker')}
          showChevron
        />

        {/* Satır ayrıntı sayfasını açar; anahtar ayrı çalışır (kapatırken onay sorar). */}
        <SettingRow
          icon="phone-portrait"
          label={isTr ? 'Kilit ekranında tam ekran alarm' : 'Full-screen alarm on lock screen'}
          description={
            fullScreenAlarmEnabled
              ? isTr
                ? 'İlaç vaktinde ekran uyanır'
                : 'The screen wakes at dose time'
              : isTr
                ? 'Yalnız bildirim gelir'
                : 'Only a notification arrives'
          }
          onPress={() => setShowLockSheet(true)}
          rightElement={
            <Switch value={fullScreenAlarmEnabled} onValueChange={handleToggleFullScreenAlarm} />
          }
        />

        {/* İzin uyarısı — anahtar açık olsa bile OS izni yoksa tam ekran alarm açılamaz */}
        {permissionWarning}

        <SettingRow
          icon="time"
          label={isTr ? 'Erteleme' : 'Snooze'}
          description={
            isTr
              ? `${snoozeDuration} dk, en çok ${maxSnoozeCount} kez`
              : `${snoozeDuration} min, up to ${maxSnoozeCount} times`
          }
          onPress={() => setShowSnoozeSheet(true)}
          showChevron
        />

        {/* Gizlilik: ilaç adı bildirimde ve kilit ekranında görünmesin */}
        <SettingRow
          icon="eye-off"
          label={isTr ? 'Hatırlatmalarda ilaç adını gizle' : 'Hide medicine name in reminders'}
          description={
            settings.hideMedicineNameInReminders === true
              ? isTr
                ? 'Bildirimde ve kilit ekranında ad ve doz yazmaz'
                : 'Name and dose are left out of notifications and the lock screen'
              : isTr
                ? 'Bildirimde ilaç adı ve dozu görünür'
                : 'Notifications show the medicine name and dose'
          }
          rightElement={
            <Switch
              value={settings.hideMedicineNameInReminders === true}
              onValueChange={value => updateSettings({ hideMedicineNameInReminders: value })}
            />
          }
        />

        <SettingRow
          icon="mic"
          label={isTr ? 'Sesli bildirimler' : 'Voice announcements'}
          description={
            settings.ttsEnabled
              ? isTr
                ? 'Açık, ilaç adı sesli okunur'
                : 'On, the medicine name is read aloud'
              : isTr
                ? 'Kapalı'
                : 'Off'
          }
          onPress={() => navigation.navigate('TtsSettings')}
          showChevron
        />

        <SettingRow
          icon="battery-charging"
          label={isTr ? 'Pil ve güç ayarı' : 'Battery and power'}
          description={
            batteryIgnored === true
              ? isTr
                ? 'Pil kısıtlaması yok'
                : 'No battery restriction'
              : batteryIgnored === false
                ? isTr
                  ? 'Pil kısıtlaması var, alarm gecikebilir'
                  : 'Battery restricted, alarms may be late'
                : isTr
                  ? 'Telefonunuza özel adımlar'
                  : 'Steps for your phone'
          }
          onPress={onBatteryPress}
          showChevron
        />
      </SettingsSection>

      <OptionSheet
        visible={pickerState.showSoundPicker === true}
        title={isTr ? 'Alarm melodisi' : 'Alarm melody'}
        message={
          isTr ? 'Dokununca seçilir ve kısaca çalar.' : 'Tap to select and hear a short sample.'
        }
        options={ALARM_SOUND_LIST.map(sound => {
          const name = isTr ? sound.nameTr : sound.nameEn;
          return {
            key: sound.id,
            label: name,
            description: isTr ? sound.descriptionTr : sound.descriptionEn,
            trailing: previewButton(sound.id, name, () => previewSound(sound.id)),
          };
        })}
        value={currentSoundId}
        onSelect={handleSelectSound}
        onClose={() => closeSoundSheet('showSoundPicker')}
        closeOnSelect={false}
        doneLabel={isTr ? 'Tamam' : 'Done'}
        closeLabel={isTr ? 'Kapat' : 'Close'}
      />

      <OptionSheet
        visible={pickerState.showVolumePicker === true}
        title={isTr ? 'Ses seviyesi' : 'Volume'}
        message={
          isTr
            ? 'Dokununca seçilir ve bu seviyede çalar. Hayati işaretli ilaçlarda telefonun alarm sesi en az %80 seviyesine çıkarılır.'
            : 'Tap to select and hear it at that level. For medicines marked critical, the phone alarm volume is raised to at least 80%.'
        }
        options={VOLUME_LEVELS.map(vol => {
          const name = isTr ? vol.nameTr : vol.nameEn;
          return {
            key: vol.value,
            label: name,
            description: isTr ? vol.descTr : vol.descEn,
            trailing: previewButton(vol.value, name, () => previewVolume(vol.value)),
          };
        })}
        value={currentVolume}
        onSelect={handleSelectVolume}
        onClose={() => closeSoundSheet('showVolumePicker')}
        closeOnSelect={false}
        doneLabel={isTr ? 'Tamam' : 'Done'}
        closeLabel={isTr ? 'Kapat' : 'Close'}
      />

      <ModalSheet
        visible={showLockSheet}
        title={isTr ? 'Kilit ekranında tam ekran alarm' : 'Full-screen alarm on lock screen'}
        onClose={() => setShowLockSheet(false)}
        closeLabel={isTr ? 'Kapat' : 'Close'}
        scrollable
        actions={
          <>
            {/* Test düğmesi tek yerde: alarm durum kartı. */}
            <ClinicalButton
              title={isTr ? 'Alarmı test et' : 'Test the alarm'}
              icon="pulse-outline"
              onPress={() => {
                setShowLockSheet(false);
                onGoToDiagnostics?.();
              }}
            />
            <ClinicalButton
              title={isTr ? 'Tamam' : 'Done'}
              variant="secondary"
              onPress={() => setShowLockSheet(false)}
            />
          </>
        }
      >
        {/* Listedeki satır bu sayfayı açar; ekran okuyucu anahtara burada ulaşır. */}
        <SettingRow
          icon="phone-portrait"
          label={isTr ? 'Tam ekran alarm' : 'Full-screen alarm'}
          rightElement={
            <Switch
              value={fullScreenAlarmEnabled}
              onValueChange={nextValue => {
                // Kapatma onayı ayrı pencerede sorulur; üst üste iki pencere kalmasın.
                if (!nextValue) setShowLockSheet(false);
                handleToggleFullScreenAlarm(nextValue);
              }}
            />
          }
        />
        <Text style={[styles.sheetText, { color: menu.label }]}>
          {fullScreenAlarmEnabled
            ? isTr
              ? 'Açık. İlaç vaktinde kilit ekranı uyanır ve tam ekran alarm açılır; böylece doz kaçmaz.'
              : 'On. At dose time the lock screen wakes and a full-screen alarm opens, so a dose is not missed.'
            : isTr
              ? 'Kapalı. Kilit ekranı uyandırılmaz, tam ekran alarm açılmaz. Yalnız normal bildirim gelir; sesi ve önceliği telefonun bildirim ayarlarına ve Rahatsız Etmeyin durumuna bağlıdır.'
              : 'Off. The lock screen is not woken and no full-screen alarm opens. Only a normal notification arrives; its sound and priority follow the phone notification settings and Do Not Disturb.'}
        </Text>
        {permissionWarning}
        <Text style={[styles.sheetText, { color: menu.secondaryText }]}>
          {isTr
            ? 'Alarmın çalışıp çalışmadığını alarm durum kartında deneyebilirsiniz: süre seçin, sonucu adım adım görün.'
            : 'You can check that the alarm works in the alarm status card: pick a delay and see the result step by step.'}
        </Text>
      </ModalSheet>

      <ModalSheet
        visible={showSnoozeSheet}
        title={isTr ? 'Erteleme' : 'Snooze'}
        onClose={() => setShowSnoozeSheet(false)}
        closeLabel={isTr ? 'Kapat' : 'Close'}
        scrollable
        actions={
          <ClinicalButton
            title={isTr ? 'Tamam' : 'Done'}
            onPress={() => setShowSnoozeSheet(false)}
          />
        }
      >
        <Text style={[styles.groupLabel, { color: menu.label }]}>
          {isTr ? 'Erteleme süresi' : 'Snooze duration'}
        </Text>
        <View
          style={styles.chipRow}
          accessibilityRole="radiogroup"
          accessibilityLabel={isTr ? 'Erteleme süresi' : 'Snooze duration'}
        >
          {SNOOZE_DURATIONS.map(mins => (
            <Chip
              key={`dur-${mins}`}
              role="radio"
              label={`${mins} ${isTr ? 'dk' : 'min'}`}
              selected={snoozeDuration === mins}
              onPress={() => updateSettings({ snoozeDuration: mins })}
            />
          ))}
        </View>

        <Text style={[styles.groupLabel, styles.groupLabelNext, { color: menu.label }]}>
          {isTr ? 'En çok kaç kez ertelenebilir' : 'How many times it can be snoozed'}
        </Text>
        <View
          style={styles.chipRow}
          accessibilityRole="radiogroup"
          accessibilityLabel={
            isTr ? 'En çok kaç kez ertelenebilir' : 'How many times it can be snoozed'
          }
        >
          {SNOOZE_COUNTS.map(cnt => (
            <Chip
              key={`cnt-${cnt}`}
              role="radio"
              label={`${cnt} ${isTr ? 'kez' : cnt === 1 ? 'time' : 'times'}`}
              selected={maxSnoozeCount === cnt}
              onPress={() => updateSettings({ maxSnoozeCount: cnt })}
            />
          ))}
        </View>
      </ModalSheet>
    </>
  );
}

const styles = StyleSheet.create({
  warningRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  warningText: {
    flex: 1,
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  previewButton: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetText: {
    fontSize: 16,
    lineHeight: 22,
    marginBottom: spacing.md,
  },
  groupLabel: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    marginBottom: spacing.sm,
  },
  groupLabelNext: {
    marginTop: spacing.lg,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
