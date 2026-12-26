/**
 * NotificationQuickSettings
 *
 * TTS, alarm melodisi ve izin ekranlarına hızlı erişim: ortak ayar grubu ve satırları.
 */

import React from 'react';
import { SettingsSection } from '../../../components/settings/SettingsSection';
import { SettingRow } from '../../../components/settings/SettingRow';
import { useMedicineStore } from '../../../stores/medicineStore';
import { getSoundDisplayName } from '../../../utils/alarmSoundManager';

interface NotificationQuickSettingsProps {
  onNavigateTts: () => void;
  onNavigateSettings: () => void;
  onNavigatePermissions: () => void;
}

export function NotificationQuickSettings({
  onNavigateTts,
  onNavigateSettings,
  onNavigatePermissions,
}: NotificationQuickSettingsProps) {
  const settings = useMedicineStore(state => state.settings);
  const soundName = getSoundDisplayName(settings?.alarmSound || 'soft_chime', 'tr');

  return (
    <SettingsSection title="Bildirim ve ses kısayolları">
      <SettingRow
        icon="mic"
        label="Sesli bildirimler (TTS)"
        description={settings?.ttsEnabled ? 'Açık, ilaç adı sesli okunur' : 'Kapalı'}
        onPress={onNavigateTts}
        showChevron
      />
      <SettingRow
        icon="musical-notes"
        label="Alarm melodisi ve ses düzeyi"
        description={`${soundName}, %${settings?.alarmVolume || 80}`}
        onPress={onNavigateSettings}
        showChevron
      />
      <SettingRow
        icon="shield-checkmark"
        label="Detaylı izin ve teşhis raporu"
        description="Kilit ekranı, MIUI ve pil muafiyeti rehberi"
        onPress={onNavigatePermissions}
        showChevron
      />
    </SettingsSection>
  );
}
