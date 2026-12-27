/**
 * BackupSection — "Yedek ve veri": yedekle/aktar ve yedekten geri yükle.
 */

import React from 'react';
import { SettingsSection, SettingRow } from '../../../components/settings';

interface BackupSectionProps {
  onExportBackup: () => void;
  onImportBackup: () => void;
  language: string;
}

export function BackupSection({ onExportBackup, onImportBackup, language }: BackupSectionProps) {
  const isTr = language === 'tr';

  return (
    <SettingsSection title={isTr ? 'Yedek ve veri' : 'Backup and data'}>
      <SettingRow
        icon="cloud-upload"
        label={isTr ? 'Yedekle ve aktar' : 'Back up and export'}
        description={
          isTr ? 'Verilerinizin yedek dosyasını oluşturur' : 'Creates a backup file of your data'
        }
        onPress={onExportBackup}
        showChevron
      />

      <SettingRow
        icon="cloud-download"
        label={isTr ? 'Yedekten geri yükle' : 'Restore from backup'}
        description={
          isTr
            ? 'Panoya kopyaladığınız yedeği geri yükler'
            : 'Restores the backup you copied to the clipboard'
        }
        onPress={onImportBackup}
        showChevron
      />
    </SettingsSection>
  );
}
