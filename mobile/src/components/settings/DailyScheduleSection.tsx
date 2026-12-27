import React from 'react';
import { Switch } from 'react-native';
import { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { SettingsSection } from './SettingsSection';
import { SettingRow } from './SettingRow';
import { useLanguage } from '../../contexts/LanguageContext';
import { Settings } from './types';
import { WheelTimePickerModal } from '../common/WheelTimePickerModal';
import { configureLayoutAnimation } from '../../utils/reduceMotion';

type TimeChangeHandler = (event: DateTimePickerEvent, date?: Date) => void;

interface DailyScheduleSectionProps {
  settings: Settings;
  showWakeUpPicker: boolean;
  showSleepPicker: boolean;
  showQuietStartPicker: boolean;
  showQuietEndPicker: boolean;
  onSettingChange: (updates: Partial<Settings>) => void;
  onWakeUpPress: () => void;
  onSleepPress: () => void;
  onQuietStartPress: () => void;
  onQuietEndPress: () => void;
  onWakeUpChange: TimeChangeHandler;
  onSleepChange: TimeChangeHandler;
  onQuietStartChange: TimeChangeHandler;
  onQuietEndChange: TimeChangeHandler;
  formatTimeDisplay: (time: string) => string;
}

/** Tekerlek seçicinin sonucunu eski DateTimePicker olay biçimine çevirir (handler'lar onu bekler). */
function TimePicker({
  visible,
  initialTime,
  title,
  onChange,
}: {
  visible: boolean;
  initialTime: string;
  title: string;
  onChange: TimeChangeHandler;
}) {
  return (
    <WheelTimePickerModal
      visible={visible}
      initialTime={initialTime}
      title={title}
      onConfirm={(_timeStr, h, m) => {
        const d = new Date();
        d.setHours(h, m, 0, 0);
        onChange(
          {
            type: 'set',
            nativeEvent: { timestamp: d.getTime() },
          } as unknown as DateTimePickerEvent,
          d
        );
      }}
      onCancel={() =>
        onChange({ type: 'dismissed', nativeEvent: {} } as unknown as DateTimePickerEvent)
      }
    />
  );
}

/** "Günlük düzen": uyanma ve uyku saati, Gece Modu ve saatleri. */
export const DailyScheduleSection: React.FC<DailyScheduleSectionProps> = ({
  settings,
  showWakeUpPicker,
  showSleepPicker,
  showQuietStartPicker,
  showQuietEndPicker,
  onSettingChange,
  onWakeUpPress,
  onSleepPress,
  onQuietStartPress,
  onQuietEndPress,
  onWakeUpChange,
  onSleepChange,
  onQuietStartChange,
  onQuietEndChange,
  formatTimeDisplay,
}) => {
  const { language, t } = useLanguage();
  const isTr = language === 'tr';

  const wakeUpTime = settings.wakeUpTime || '08:00';
  const sleepTime = settings.sleepTime || '23:00';
  const quietStart = settings.quietHoursStart || '23:00';
  const quietEnd = settings.quietHoursEnd || '07:00';
  const quietEnabled = settings.quietHoursEnabled || false;

  const handleQuietHoursToggle = (value: boolean) => {
    configureLayoutAnimation();
    onSettingChange({ quietHoursEnabled: value });
  };

  return (
    <>
      <SettingsSection
        title={isTr ? 'Günlük düzen' : 'Daily routine'}
        description={
          isTr
            ? 'İlaç saatleri uyanma ve uyku saatinize göre hesaplanır.'
            : 'Medicine times are calculated from your wake and sleep times.'
        }
      >
        <SettingRow
          icon="sunny"
          label={t('settings_wake_time')}
          value={formatTimeDisplay(wakeUpTime)}
          onPress={onWakeUpPress}
          showChevron
        />
        <SettingRow
          icon="moon"
          label={t('settings_sleep_time')}
          value={formatTimeDisplay(sleepTime)}
          onPress={onSleepPress}
          showChevron
        />
        <SettingRow
          icon="bed"
          label={isTr ? 'Gece modu' : 'Quiet hours'}
          description={
            quietEnabled
              ? isTr
                ? 'Bu saatlerde tam ekran alarm açılmaz, bildirim yinelenir'
                : 'No full-screen alarm in these hours; the notification repeats'
              : settings.fullScreenAlarmEnabled !== false
                ? isTr
                  ? 'Alarmlar gece de tam ekran açılır'
                  : 'Alarms open full screen at night too'
                : isTr
                  ? 'Gece de yalnız bildirim gelir'
                  : 'Only a notification arrives at night too'
          }
          rightElement={<Switch value={quietEnabled} onValueChange={handleQuietHoursToggle} />}
        />

        {quietEnabled && (
          <>
            <SettingRow
              icon="notifications-off"
              label={isTr ? 'Gece modu başlangıcı' : 'Quiet hours start'}
              value={formatTimeDisplay(quietStart)}
              onPress={onQuietStartPress}
              showChevron
            />
            <SettingRow
              icon="notifications"
              label={isTr ? 'Gece modu bitişi' : 'Quiet hours end'}
              value={formatTimeDisplay(quietEnd)}
              onPress={onQuietEndPress}
              showChevron
            />
          </>
        )}
      </SettingsSection>

      <TimePicker
        visible={showWakeUpPicker}
        initialTime={wakeUpTime}
        title={t('settings_wake_time')}
        onChange={onWakeUpChange}
      />
      <TimePicker
        visible={showSleepPicker}
        initialTime={sleepTime}
        title={t('settings_sleep_time')}
        onChange={onSleepChange}
      />
      <TimePicker
        visible={showQuietStartPicker}
        initialTime={quietStart}
        title={isTr ? 'Gece modu başlangıcı' : 'Quiet hours start'}
        onChange={onQuietStartChange}
      />
      <TimePicker
        visible={showQuietEndPicker}
        initialTime={quietEnd}
        title={isTr ? 'Gece modu bitişi' : 'Quiet hours end'}
        onChange={onQuietEndChange}
      />
    </>
  );
};
