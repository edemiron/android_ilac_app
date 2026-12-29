import { useState } from 'react';
import { useOemShieldStatus } from '../../../hooks/useOemShieldStatus';
import { openOEMShieldSetting } from '../../../utils/oemShieldEngine';
import { NoticeStrip } from './NoticeStrip';

/** Öncelik sırasıyla: ilk eksik izin gösterilir. */
const CHECKS = [
  {
    setting: 'notification',
    status: 'notifications',
    tr: { title: 'Bildirim izni kapalı', text: 'Alarm çalmayabilir.', action: 'Bildirimleri aç' },
    en: {
      title: 'Notifications are off',
      text: 'Alarms may not ring.',
      action: 'Turn on notifications',
    },
  },
  {
    setting: 'exact_alarm',
    status: 'exactAlarm',
    tr: {
      title: 'Tam zamanında alarm izni kapalı',
      text: 'Alarm geç çalabilir.',
      action: 'İzni aç',
    },
    en: {
      title: 'Exact alarm permission is off',
      text: 'Alarms may ring late.',
      action: 'Allow exact alarms',
    },
  },
  {
    setting: 'fullscreen',
    status: 'fullScreenIntent',
    tr: {
      title: 'Tam ekran izni kapalı',
      text: 'Alarm tam ekran açılmayabilir.',
      action: 'İzni aç',
    },
    en: {
      title: 'Full screen permission is off',
      text: 'Alarms may not open full screen.',
      action: 'Allow full screen',
    },
  },
  {
    setting: 'battery',
    status: 'batteryOptimizationIgnored',
    tr: {
      title: 'Pil kısıtlaması açık',
      text: 'Alarm gecikebilir.',
      action: 'Kısıtlamayı kaldır',
    },
    en: {
      title: 'Battery restriction is on',
      text: 'Alarms may be delayed.',
      action: 'Remove restriction',
    },
  },
] as const;

interface AlarmHealthBannerProps {
  language?: 'tr' | 'en';
  senior?: boolean;
}

/** Alarmın çalmasını engelleyen eksik izin. Kapatılınca bu oturumda yeniden çıkmaz. */
export function AlarmHealthBanner({ language = 'tr', senior = false }: AlarmHealthBannerProps) {
  const { isResolved, status, notifySettingsOpened } = useOemShieldStatus();
  const [dismissed, setDismissed] = useState(false);

  if (!isResolved || !status || dismissed) return null;
  const missing = CHECKS.find(check => !status[check.status]);
  if (!missing) return null;

  const { title, text, action } = missing[language];
  return (
    <NoticeStrip
      testID="alarm-health-banner"
      tone="warning"
      title={title}
      text={text}
      actionLabel={action}
      onAction={async () => {
        notifySettingsOpened();
        await openOEMShieldSetting(missing.setting);
      }}
      dismiss={{
        label: language === 'tr' ? 'Kapat' : 'Dismiss',
        onPress: () => setDismissed(true),
      }}
      senior={senior}
    />
  );
}
