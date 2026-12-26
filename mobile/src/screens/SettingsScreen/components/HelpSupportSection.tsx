/**
 * HelpSupportSection — "Yardım": sıkça sorulan sorular ve uygulama hakkında.
 * Hakkında satırına 7 kez dokunmak geliştirici modunu açar (controller'da sayılır).
 */

import React from 'react';
import { SettingsSection, SettingRow } from '../../../components/settings';
import { APP_VERSION } from '../../../config/version';

interface HelpSupportSectionProps {
  onFAQPress: () => void;
  onVersionPress: () => void;
  language: string;
}

export function HelpSupportSection({
  onFAQPress,
  onVersionPress,
  language,
}: HelpSupportSectionProps) {
  const isTr = language === 'tr';

  return (
    <SettingsSection title={isTr ? 'Yardım' : 'Help'}>
      <SettingRow
        icon="help-circle"
        label={isTr ? 'Sıkça sorulan sorular' : 'Frequently asked questions'}
        onPress={onFAQPress}
        showChevron
      />

      <SettingRow
        icon="information-circle"
        label={isTr ? 'Bize ulaşın ve uygulama hakkında' : 'Contact us and about'}
        description={isTr ? `Sürüm ${APP_VERSION}` : `Version ${APP_VERSION}`}
        onPress={onVersionPress}
      />
    </SettingsSection>
  );
}
