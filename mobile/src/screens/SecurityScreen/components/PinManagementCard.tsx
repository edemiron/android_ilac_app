/**
 * PinManagementCard — PIN oluştur / değiştir satırı ("Dolu Göz" menü dili)
 *
 * Tek SettingRow; ikinci satır PIN'in şimdiki durumunu söyler. Durum rozeti ve ✓/+ karakterleri
 * kalktı: durum yazıyla verilir, ekran okuyucu satırı tek düğme olarak okur.
 */

import React from 'react';
import { SettingRow } from '../../../components/settings/SettingRow';
import { SettingsSection } from '../../../components/settings/SettingsSection';

interface PinManagementCardProps {
  hasPin: boolean;
  onPressPinAction: () => void;
  language: string;
}

export function PinManagementCard({ hasPin, onPressPinAction, language }: PinManagementCardProps) {
  const isTr = language === 'tr';

  const label = hasPin
    ? isTr
      ? 'PIN kodunu değiştir'
      : 'Change PIN code'
    : isTr
      ? 'PIN oluştur'
      : 'Create PIN';
  const description = hasPin
    ? isTr
      ? 'PIN etkin, mevcut kodunuzu güncelleyebilirsiniz'
      : 'PIN is active, you can update your current code'
    : isTr
      ? 'Ayarlanmadı, girişte sormak için bir PIN belirleyin'
      : 'Not set, create a PIN to require on app start';

  return (
    <SettingsSection title={isTr ? 'PIN kodu yönetimi' : 'PIN management'}>
      <SettingRow
        icon="keypad"
        label={label}
        description={description}
        onPress={onPressPinAction}
        showChevron
      />
    </SettingsSection>
  );
}
