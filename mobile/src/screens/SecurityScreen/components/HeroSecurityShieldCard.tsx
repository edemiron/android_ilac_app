/**
 * HeroSecurityShieldCard — Koruma durumu ("Dolu Göz" menü dili)
 *
 * Tek satır: şimdiki koruma durumu başlıkta, açıklaması ikinci satırda. Renkli kalkan,
 * gradyan ve durum rozeti kalktı; durum renge değil yazıya bağlıdır.
 *
 * Burada şifreleme vaadi YAZILMAZ — ilaç verisi şifrelenmiyor (bkz.
 * `encryptionClaims.test.ts`). Gerçek durum: uygulama kilidi için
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
      ? 'Uygulama kilidi açık'
      : 'App lock is on'
    : isTr
      ? 'Uygulama kilidi kapalı'
      : 'App lock is off';

  const statusSubtitle = isProtected
    ? isTr
      ? 'Uygulamayı açarken PIN veya biyometrik doğrulama istenir.'
      : 'Opening the app requires your PIN or biometric verification.'
    : isTr
      ? 'Telefonunuzu kullanan biri ilaç bilgilerinizi görebilir. PIN veya biyometrik kilidi etkinleştirin.'
      : 'Anyone using your phone can see your medicine information. Turn on a PIN or biometric lock.';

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
