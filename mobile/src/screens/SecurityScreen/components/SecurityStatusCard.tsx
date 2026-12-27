/**
 * SecurityStatusCard — Aktif güvenlik durumu ve gizlilik karnesi ("Dolu Göz" menü dili)
 *
 * Salt okunur bilgi satırları: tek tonlu ikon, etiket ve şimdiki değer. Durum ✓/✗ karakteri ya da
 * renkle değil, yazıyla söylenir. Her satır tek odak olarak "etiket, değer" okunur.
 */

import React from 'react';
import { SettingRow } from '../../../components/settings/SettingRow';
import { SettingsSection } from '../../../components/settings/SettingsSection';

interface SecurityStatusCardProps {
  hasPin: boolean;
  biometricAvailable: boolean;
  securityType: 'none' | 'pin' | 'biometric' | 'both';
  biometricType: string;
  language: string;
}

export function SecurityStatusCard({
  hasPin,
  biometricAvailable,
  securityType,
  biometricType,
  language,
}: SecurityStatusCardProps) {
  const isTr = language === 'tr';

  const activeMode =
    securityType === 'none'
      ? isTr
        ? 'Kapalı'
        : 'Disabled'
      : securityType === 'pin'
        ? 'PIN'
        : securityType === 'biometric'
          ? biometricType
          : isTr
            ? 'PIN + biyometrik'
            : 'PIN + biometric';

  const items = [
    {
      icon: 'lock-closed',
      label: isTr ? 'Donanım şifreleme' : 'Hardware encryption',
      value: '256-bit AES',
    },
    {
      icon: 'keypad',
      label: 'PIN',
      value: hasPin ? (isTr ? 'Tanımlı' : 'Configured') : isTr ? 'Ayarlanmadı' : 'Not set',
    },
    {
      icon: 'finger-print',
      label: isTr ? 'Biyometrik kilit' : 'Biometric sensor',
      value: biometricAvailable ? biometricType : isTr ? 'Kullanılamıyor' : 'Unavailable',
    },
    {
      icon: 'shield',
      label: isTr ? 'Aktif kilit modu' : 'Active mode',
      value: activeMode,
    },
  ];

  return (
    <SettingsSection title={isTr ? 'Güvenlik ve gizlilik karnesi' : 'Security and privacy report'}>
      {items.map(item => (
        <SettingRow key={item.label} icon={item.icon} label={item.label} value={item.value} />
      ))}
    </SettingsSection>
  );
}
