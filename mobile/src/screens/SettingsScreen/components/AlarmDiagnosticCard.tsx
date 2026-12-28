/**
 * AlarmDiagnosticCard.tsx — alarm durum kartı.
 *
 * Başlık yalnız bildiğini söyler ("Alarm izinleri tamam" / "Alarmda düzeltilecek şey var"): alarmın
 * gerçekten çaldığını ancak test alarmı gösterir. Altında izinler liste satırı olarak, 14 günlük plan özeti ve kilit ekranı test alarmı durur.
 */

import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  NativeModules,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { SettingRow } from '../../../components/settings';
import { Chip } from '../../../components/common/Chip';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { useTheme, type ThemeColors } from '../../../contexts/ThemeContext';
import { useMedicineStore } from '../../../stores/medicineStore';
import { openNotificationSettings } from '../../../utils/notifications/permissions';
import { getRollingHorizonSummary } from '../../../utils/notifications/rollingHorizonScheduler';
import { TEST_ALARM_DURATIONS, type TestAlarmStep } from '../../../utils/notifications/testAlarm';
import { useOemShieldStatus } from '../../../hooks/useOemShieldStatus';
import { useLockScreenAlarmTest } from '../../../hooks/useLockScreenAlarmTest';
import { useAlert } from '../../../contexts/AlertContext';
import { formatTimeDisplay } from '../../../utils/timeCalculator';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';
import { spacing } from '../../../theme/tokens';
import type { Medicine, ReminderTime } from '../../../types';

interface AlarmDiagnosticCardProps {
  language: string;
  colors?: ThemeColors;
  medicines?: Medicine[];
  reminderTimes?: ReminderTime[];
  onBatteryPress?: () => void;
}

/**
 * Store'dan anlik goruntu okur. HOOK DEGIL — `getState()` bir abonelik
 * kurmaz, bu yuzden kosullu cagrilabilir. Testlerde store mock'lari farkli
 * sekillerde geldigi icin savunmaci.
 */
function readMedicineStoreSnapshot(): {
  medicines: Medicine[];
  reminderTimes: ReminderTime[];
} {
  try {
    const getState = (useMedicineStore as { getState?: () => unknown } | undefined)?.getState;
    if (typeof getState !== 'function') {
      return { medicines: [], reminderTimes: [] };
    }
    const state = getState() as
      | { medicines?: Medicine[]; reminderTimes?: ReminderTime[] }
      | undefined;
    return {
      medicines: state?.medicines ?? [],
      reminderTimes: state?.reminderTimes ?? [],
    };
  } catch {
    return { medicines: [], reminderTimes: [] };
  }
}

export function AlarmDiagnosticCard({
  language,
  colors: propColors,
  medicines: propMedicines,
  reminderTimes: propReminderTimes,
  onBatteryPress,
}: AlarmDiagnosticCardProps) {
  const isTr = language === 'tr';
  const theme = useTheme();
  const colors = propColors || theme.colors;
  const menu = getMenuColors(colors);
  const alertContext = useAlert();
  const showInfo = alertContext?.showInfo ?? (() => {});
  const showError = alertContext?.showError ?? (() => {});
  const showAlert = alertContext?.showAlert ?? (() => {});

  // v1.7.1: burada eskiden kosullu olarak `useMedicineStore()` cagriliyordu
  // (try/if icinde) — bu bir HOOK cagrisi oldugu icin React'in hook sirasi
  // kuralini ihlal ediyordu (`react-hooks/rules-of-hooks`). Store'dan yalnizca
  // anlik goruntu okumak istiyoruz; `getState()` hook DEGIL, bu yuzden
  // modul seviyesindeki saf yardimciya tasindi.
  const { medicines: storeMeds, reminderTimes: storeTimes } = readMedicineStoreSnapshot();

  const medicines = propMedicines ?? storeMeds;
  const reminderTimes = propReminderTimes ?? storeTimes;
  // Test "armed" durumu ve zamanlayıcı artık testAlarm motorunda (tek kaynak);
  // burada yalnızca kullanıcının seçtiği süre tutulur.
  const alarmTest = useLockScreenAlarmTest(isTr ? 'tr' : 'en');
  const [selectedSeconds, setSelectedSeconds] = useState<number>(TEST_ALARM_DURATIONS[0]);

  // İzin/kalkan durumu TEK paylaşımlı kaynaktan okunur (bkz. useOemShieldStatus).
  // Lokal state tutulmuyordu: kullanıcı izni sistem ayarlarından verip geri
  // döndüğünde eski değer ekranda kalıyordu.
  const {
    status: shieldStatus,
    isResolved: isShieldResolved,
    isRefreshing,
    refresh: refreshShieldStatus,
    notifySettingsOpened: notifyShieldSettingsOpened,
  } = useOemShieldStatus();

  // Veri hazır olmadan önce hiçbir rozet "izin yok" demez; nötr kalır.
  const exactAlarmGranted = isShieldResolved ? (shieldStatus?.exactAlarm ?? null) : null;
  const batteryIgnored = isShieldResolved
    ? (shieldStatus?.batteryOptimizationIgnored ?? null)
    : null;
  const fullScreenIntentGranted = isShieldResolved
    ? (shieldStatus?.fullScreenIntent ?? null)
    : null;
  const notificationsOff = isShieldResolved && shieldStatus?.notifications === false;
  const isXiaomi = isShieldResolved && shieldStatus?.oem === 'xiaomi';
  const showLockScreenPermissionRow =
    isShieldResolved && (isXiaomi || fullScreenIntentGranted === false);

  // Sonuç cümlesi: bilinen bir izin kapalıysa "düzeltilecek şey var"; veri gelmeden hüküm verilmez.
  const hasProblem =
    notificationsOff ||
    exactAlarmGranted === false ||
    batteryIgnored === false ||
    fullScreenIntentGranted === false;
  const headline = !isShieldResolved
    ? isTr
      ? 'Alarm durumu kontrol ediliyor…'
      : 'Checking alarm status…'
    : hasProblem
      ? isTr
        ? 'Alarmda düzeltilecek şey var'
        : 'The alarm needs attention'
      : isTr
        ? 'Alarm izinleri tamam'
        : 'Alarm permissions are set';
  const checking = isTr ? 'Kontrol ediliyor…' : 'Checking…';
  const on = isTr ? 'Açık' : 'On';

  // 14 günlük kayar ufuk özeti
  const summary = getRollingHorizonSummary(medicines, reminderTimes);

  const proceedToLockScreenPermission = async () => {
    try {
      // Dönüşteki ilk 'active' olayında zorunlu yenileme yapılsın.
      notifyShieldSettingsOpened();
      if (NativeModules.AlarmModule?.openOEMPopupSettings) {
        await NativeModules.AlarmModule.openOEMPopupSettings();
      }
    } catch (_e) {
      showError(
        isTr ? 'Ayar açılamadı' : 'Could not open settings',
        isTr
          ? 'Lütfen Ayarlar > Uygulamalar > İlaç Hatırlatıcı > Diğer İzinler menüsünden Kilit Ekranında Göster iznini açın.'
          : 'Please open Show on Lock Screen permission from App Info.'
      );
    }
  };

  const handleOpenNotificationSettings = async () => {
    notifyShieldSettingsOpened();
    await openNotificationSettings();
  };

  const handleOpenLockScreenPermission = () => {
    showAlert({
      type: 'info',
      title: isTr ? 'Kilit ekranı izni' : 'Lock screen permission',
      message: isTr
        ? 'Açılan sistem ayarları sayfasında:\n\n1. "Diğer İzinler" bölümüne dokunun.\n2. "Kilit ekranında göster" ve "Arka planda açılır pencereler" izinlerini etkinleştirin.\n\nBöylece telefonunuz kilitliyken alarmlarınız güvenle tam ekran çalacaktır.'
        : 'In the system settings page:\n\n1. Tap "Other Permissions".\n2. Enable "Show on Lock Screen" and "Display pop-up windows while running in the background".',
      buttons: [
        { text: isTr ? 'Vazgeç' : 'Cancel', style: 'cancel' },
        {
          text: isTr ? 'Ayarları aç' : 'Open settings',
          onPress: proceedToLockScreenPermission,
        },
      ],
    });
  };

  const handleTestAlarm = async () => {
    if (alarmTest.isBusy) return;

    // Ayarlar motorda store'dan okunur; buradan partial ayar GEÇİLMEZ.
    const result = await alarmTest.run(selectedSeconds);

    if (result.ok) {
      showInfo(
        isTr ? 'Test alarmı kuruldu' : 'Test alarm armed',
        isTr
          ? `${selectedSeconds} saniye sonra çalacak. Şimdi güç tuşuyla ekranı kilitleyin.`
          : `Fires in ${selectedSeconds} seconds. Lock your screen with the power button now.`
      );
      return;
    }

    const reasonText = (() => {
      switch (result.reason) {
        case 'notifications-denied':
          return isTr
            ? 'Bildirim izni kapalı. Ayarlar > Bildirimler bölümünden izin verin.'
            : 'Notification permission is off. Grant it in Settings > Notifications.';
        case 'exact-alarm-denied':
          return isTr
            ? 'Kesin alarm izni kapalı. Alarm tam zamanında çalamaz.'
            : 'Exact alarm permission is off. The alarm cannot fire on time.';
        default:
          return isTr ? 'Test alarmı kurulamadı.' : 'Could not arm the test alarm.';
      }
    })();

    showError(isTr ? 'Test başlatılamadı' : 'Test could not start', reasonText);
  };

  const stepTone = (status: TestAlarmStep['status']) => {
    if (status === 'ok') return { icon: 'checkmark-circle', color: colors.successText };
    if (status === 'warn') return { icon: 'alert-circle', color: colors.warningText };
    return { icon: 'close-circle', color: colors.error };
  };

  const secondsLabel = (sec: number) => `${sec} ${isTr ? 'sn' : 's'}`;
  const armedSeconds = alarmTest.seconds ?? selectedSeconds;

  return (
    <View style={[styles.card, { backgroundColor: menu.groupSurface, borderColor: menu.hairline }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: menu.label }]} accessibilityRole="header">
          {headline}
        </Text>

        <TouchableOpacity
          onPress={() => {
            void refreshShieldStatus();
          }}
          style={styles.refreshButton}
          accessibilityRole="button"
          accessibilityLabel={isTr ? 'Yenile' : 'Refresh'}
        >
          {isRefreshing ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Ionicons name="sync" size={MENU.icon.header} color={menu.icon} />
          )}
        </TouchableOpacity>
      </View>

      {/* İzinler: ad + şimdiki durum; kapalıysa ne yapılacağı. */}
      {notificationsOff && (
        <SettingRow
          icon="notifications-off"
          label={isTr ? 'Bildirim izni' : 'Notification permission'}
          description={
            isTr
              ? 'Kapalı. İlaç hatırlatmaları görünmez; açmak için dokunun.'
              : 'Off. Medicine reminders will not appear; tap to turn on.'
          }
          onPress={() => {
            void handleOpenNotificationSettings();
          }}
          showChevron
        />
      )}
      <SettingRow
        icon="alarm"
        label={isTr ? 'Tam zamanında alarm izni' : 'Exact alarm permission'}
        description={
          exactAlarmGranted === null
            ? checking
            : exactAlarmGranted
              ? on
              : isTr
                ? 'Kapalı. Alarm tam saatinde çalmayabilir; telefon ayarlarından izin verin.'
                : 'Off. The alarm may not ring on time; allow it in the phone settings.'
        }
      />

      <SettingRow
        icon="battery-half"
        label={isTr ? 'Pil kısıtlamasından muafiyet' : 'Battery restriction exemption'}
        description={
          batteryIgnored === null
            ? checking
            : batteryIgnored
              ? on
              : isTr
                ? 'Kapalı. Alarm gecikebilir; düzeltmek için dokunun.'
                : 'Off. Alarms may be late; tap to fix.'
        }
        onPress={onBatteryPress}
        showChevron
      />

      {/* Xiaomi / Android 14 kilit ekranı ve tam ekran izni */}
      {showLockScreenPermissionRow && (
        <SettingRow
          icon="lock-open"
          label={isTr ? 'Kilit ekranında gösterme izni' : 'Show on lock screen permission'}
          description={
            fullScreenIntentGranted === false
              ? isTr
                ? 'Kapalı. Sistem ayarlarını açmak için dokunun.'
                : 'Off. Tap to open system settings.'
              : isTr
                ? 'Telefon ayarından kontrol edin; açmak için dokunun.'
                : 'Check it in the phone settings; tap to open.'
          }
          onPress={handleOpenLockScreenPermission}
          showChevron
        />
      )}

      <View style={[styles.inset, { borderTopColor: menu.hairline }]}>
        {/* 14 günlük plan ve sonraki alarm */}
        <View style={styles.summaryRow}>
          <View style={styles.summaryStat}>
            <Text style={[styles.statNumber, { color: menu.label }]}>
              {summary.totalPlannedDoses}
            </Text>
            <Text style={[styles.statLabel, { color: menu.secondaryText }]}>
              {isTr ? '14 günde planlanan doz' : 'Doses planned in 14 days'}
            </Text>
          </View>

          <View style={styles.summaryStat}>
            <Text style={[styles.statNumber, { color: menu.label }]}>
              {summary.activeMedicinesCount}
            </Text>
            <Text style={[styles.statLabel, { color: menu.secondaryText }]}>
              {isTr ? 'Etkin ilaç' : 'Active medicines'}
            </Text>
          </View>
        </View>

        <Text style={[styles.nextDoseText, { color: menu.secondaryText }]}>
          {summary.nextDose ? (
            <>
              {isTr ? 'Sonraki alarm:' : 'Next alarm:'}{' '}
              <Text style={[styles.nextDoseValue, { color: menu.label }]}>
                {formatTimeDisplay(summary.nextDose.time)} — {summary.nextDose.medicineName}
              </Text>
            </>
          ) : isTr ? (
            'Bugün için bekleyen başka doz yok'
          ) : (
            'No more pending doses today'
          )}
        </Text>
      </View>

      <View style={[styles.inset, { borderTopColor: menu.hairline }]}>
        {/* Kilit ekranı alarm testi — süre seçimi + tek düğme + adım adım sonuç */}
        <Text style={[styles.groupLabel, { color: menu.label }]}>
          {isTr ? 'Test alarmı ne zaman çalsın?' : 'When should the test alarm ring?'}
        </Text>
        <View
          style={styles.durationRow}
          accessibilityRole="radiogroup"
          accessibilityLabel={isTr ? 'Test süresi' : 'Test delay'}
        >
          {TEST_ALARM_DURATIONS.map(sec => (
            <Chip
              key={sec}
              role="radio"
              label={secondsLabel(sec)}
              accessibilityLabel={isTr ? `${sec} saniye sonra` : `In ${sec} seconds`}
              selected={selectedSeconds === sec}
              onPress={() => setSelectedSeconds(sec)}
              disabled={alarmTest.isBusy}
            />
          ))}
        </View>

        <ClinicalButton
          title={
            alarmTest.isRunning
              ? isTr
                ? 'İzinler kontrol ediliyor…'
                : 'Checking permissions…'
              : alarmTest.isArmed
                ? isTr
                  ? `Kuruldu, ${secondsLabel(armedSeconds)} içinde çalacak. Ekranı kilitleyin.`
                  : `Armed, rings in ${secondsLabel(armedSeconds)}. Lock your screen.`
                : isTr
                  ? `${selectedSeconds} saniye sonra test alarmı çal`
                  : `Ring a test alarm in ${selectedSeconds} seconds`
          }
          icon={alarmTest.isArmed ? 'checkmark-circle-outline' : 'flash-outline'}
          onPress={handleTestAlarm}
          disabled={alarmTest.isBusy}
          textStyle={styles.testButtonText}
        />

        {/* Adım adım sonuç çıktısı */}
        {alarmTest.lastResult && (
          <View style={styles.stepsBox}>
            {alarmTest.lastResult.steps.map(step => {
              const tone = stepTone(step.status);
              return (
                <View key={step.id} style={styles.stepRow}>
                  <Ionicons name={tone.icon} size={MENU.icon.glyph + 4} color={tone.color} />
                  <View style={styles.stepTextCol}>
                    <Text style={[styles.stepTitle, { color: menu.label }]}>{step.title}</Text>
                    {step.detail ? (
                      <Text style={[styles.stepDetail, { color: menu.secondaryText }]}>
                        {step.detail}
                      </Text>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.xl,
    borderRadius: MENU.radius.group,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  title: {
    flex: 1,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
  },
  // 48dp dokunma kabi; negatif margin basligi kartin kenarina hizali tutar
  refreshButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    margin: -12,
  },
  inset: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    gap: spacing.sm,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  // Esit genislikli sutunlar: uzun etiketler (buyuk yazida) komsusuna tasmaz, sarilir.
  summaryStat: {
    flex: 1,
  },
  statNumber: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  nextDoseText: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  nextDoseValue: {
    fontWeight: '700',
  },
  groupLabel: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  durationRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  // Uzun başlık düğmenin içinde sarar (büyük yazıda taşmaz).
  testButtonText: {
    flexShrink: 1,
  },
  stepsBox: {
    marginTop: spacing.xs,
    gap: spacing.sm,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  stepTextCol: {
    flex: 1,
  },
  stepTitle: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
  },
  stepDetail: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
});
