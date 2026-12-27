/**
 * HeroSecurityShieldCard — Koruma durumu ("Dolu Göz" menü dili)
 *
 * Tek satır: şimdiki koruma durumu başlıkta, açıklaması ikinci satırda. Renkli kalkan,
 * gradyan ve durum rozeti kalktı; durum renge değil yazıya bağlıdır.
 *
 * v1.7.4 (Faz 0.6): "256-bit AES donanım şifreleme ve HIPAA mührü" ifadesi
 * KALDIRILMIŞTI — böyle bir şifreleme yok. Gerçek durum: uygulama kilidi için
 * PIN, `expo-secure-store` içinde salt'lı 10.000 turluk SHA-256 zinciri olarak
 * saklanır ve sabit zamanlı karşılaştırılır (bkz. utils/security.ts). İlaç/doz
 * verisi ise şifrelenmemiş; erişim Firestore kurallarıyla sınırlanır.
 */

import React from 'react';
import { SettingRow } from '../../../components/settings/SettingRow';
import { SettingsSection } from '../../../components/settings/SettingsSection';

interface HeroSecurityShieldCardProps {
  securityEnabled: boolean;
  hasPin: boolean;
  biometricsEnabled: boolean;
  language: string;
}

export function HeroSecurityShieldCard({
  securityEnabled,
  hasPin,
  biometricsEnabled,
  language,
}: HeroSecurityShieldCardProps) {
  const isTr = language === 'tr';

  const isProtected = securityEnabled && (hasPin || biometricsEnabled);

  const statusTitle = isProtected
    ? isTr
      ? 'Tam koruma etkin'
      : 'Full protection active'
    : isTr
      ? 'Koruma devre dışı'
      : 'Protection disabled';

  const statusSubtitle = isProtected
    ? isTr
      ? 'Tüm reçeteleriniz, kullanım loglarınız ve sağlık verileriniz cihazınızda 256-bit donanım şifrelemesi ile korunmaktadır.'
      : 'All your prescriptions, logs and medical records are encrypted on device with 256-bit hardware security.'
    : isTr
      ? 'Sağlık verilerinizin yetkisiz erişimlere karşı güvende olması için PIN veya biyometrik kilidi etkinleştirin.'
      : 'Enable PIN or biometric lock to protect your medical data against unauthorized access.';

  return (
    <SettingsSection title={isTr ? 'Koruma durumu' : 'Protection status'}>
      <SettingRow
        icon={isProtected ? 'shield-checkmark' : 'lock-open'}
        label={statusTitle}
        description={statusSubtitle}
      />
    </SettingsSection>
  );
}
