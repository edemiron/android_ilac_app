import React from 'react';
import { SettingsSection } from './SettingsSection';
import { SettingRow } from './SettingRow';
import { useLanguage } from '../../contexts/LanguageContext';

interface DevTestSectionProps {
  onScheduleAlarm: (minutes: number) => void;
  onAddTestMedicine: () => void;
  onAddTestMedicine10s: () => void;
  onDeleteTestMedicines: () => void;
  onShowScheduledNotifications: () => void;
  onClearAllData?: () => void;
}

/** Geliştirici modu açıkken görünen test satırları (canlı sürümde gizli). */
export const DevTestSection: React.FC<DevTestSectionProps> = ({
  onScheduleAlarm,
  onAddTestMedicine,
  onAddTestMedicine10s,
  onDeleteTestMedicines,
  onShowScheduledNotifications,
  onClearAllData,
}) => {
  const { language } = useLanguage();
  const isTr = language === 'tr';

  return (
    <SettingsSection
      title={isTr ? 'Geliştirici testleri' : 'Developer tests'}
      description={
        isTr
          ? 'Bu bölüm test içindir; canlı sürümde gizlidir.'
          : 'This section is for testing; it is hidden in production.'
      }
    >
      <SettingRow
        icon="add-circle"
        label={isTr ? 'Test ilacı ekle (1 dk)' : 'Add test medicine (1 min)'}
        description={isTr ? '1 dakika sonra alarm çalar' : 'Alarm in 1 minute'}
        onPress={onAddTestMedicine}
        showChevron
      />

      <SettingRow
        icon="add-circle"
        label={isTr ? 'Test ilacı ekle (10 sn)' : 'Add test medicine (10 s)'}
        description={isTr ? '10 saniye sonra alarm çalar' : 'Alarm in 10 seconds'}
        onPress={onAddTestMedicine10s}
        showChevron
      />

      <SettingRow
        icon="bug"
        label={isTr ? 'Planlanmış bildirimler' : 'Scheduled notifications'}
        description={isTr ? 'Tüm bildirim kuyruğunu gösterir' : 'Shows all scheduled notifications'}
        onPress={onShowScheduledNotifications}
        showChevron
      />

      <SettingRow
        icon="flash"
        label={isTr ? '5 saniye sonra alarm' : 'Alarm in 5 seconds'}
        description={isTr ? 'Hızlı tetikleme testi' : 'Fast trigger test'}
        onPress={() => onScheduleAlarm(5 / 60)}
        showChevron
      />

      <SettingRow
        icon="timer"
        label={isTr ? '1 dakika sonra alarm' : 'Alarm in 1 minute'}
        description={isTr ? 'Tam döngü testi' : 'Full cycle test'}
        onPress={() => onScheduleAlarm(1)}
        showChevron
      />

      {/* Yıkıcı satırlar en sonda. */}
      <SettingRow
        icon="trash"
        label={isTr ? 'Test ilaçlarını sil' : 'Delete test medicines'}
        description={isTr ? 'TEST- ile başlayan ilaçları siler' : 'Deletes TEST- medicines'}
        onPress={onDeleteTestMedicines}
        destructive
      />

      {onClearAllData && (
        <SettingRow
          icon="nuclear"
          label={isTr ? 'Tüm verileri sıfırla' : 'Clear all data'}
          description={isTr ? 'İlaçları ve kayıtları sıfırlar' : 'Resets medicines and logs'}
          onPress={onClearAllData}
          destructive
        />
      )}
    </SettingsSection>
  );
};

export default DevTestSection;
