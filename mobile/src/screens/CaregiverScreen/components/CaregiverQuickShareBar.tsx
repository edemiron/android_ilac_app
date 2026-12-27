/**
 * CaregiverQuickShareBar — yakınını davet etme yolları.
 *
 * WhatsApp, SMS/sistem paylaşımı ve QR kod: ayarlardaki satırlarla aynı liste. Yan yana üç
 * düğme dar ekranda etiketi harf ortasından bölüyordu; satırda etiket tam sığar.
 */

import React from 'react';
import { SettingRow } from '../../../components/settings/SettingRow';
import { SettingsSection } from '../../../components/settings/SettingsSection';

interface CaregiverQuickShareBarProps {
  onWhatsAppShare: () => void;
  onNativeShare: () => void;
  onShowQR: () => void;
  language: string;
}

export function CaregiverQuickShareBar({
  onWhatsAppShare,
  onNativeShare,
  onShowQR,
  language,
}: CaregiverQuickShareBarProps) {
  const isTr = language === 'tr';

  return (
    <SettingsSection title={isTr ? 'Hızlı davet' : 'Quick invite'}>
      <SettingRow
        icon="logo-whatsapp"
        label={isTr ? 'WhatsApp ile gönder' : 'Send with WhatsApp'}
        onPress={onWhatsAppShare}
        showChevron
      />
      <SettingRow
        icon="share-social"
        label={isTr ? 'SMS ya da başka uygulamayla paylaş' : 'Share by SMS or another app'}
        onPress={onNativeShare}
        showChevron
      />
      <SettingRow
        icon="qr-code"
        label={isTr ? 'QR kod göster' : 'Show QR code'}
        onPress={onShowQR}
        showChevron
      />
    </SettingsSection>
  );
}
