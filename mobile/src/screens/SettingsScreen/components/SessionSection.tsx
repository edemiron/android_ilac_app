/**
 * SessionSection — ekranın en sonundaki başlıksız blok: oturumu kapat / giriş yap ve
 * hesabı silme. Yıkıcı eylemler listenin sonunda, ayrı durur.
 */

import React from 'react';
import { SettingsSection, SettingRow } from '../../../components/settings';

interface SessionSectionProps {
  user: { email?: string | null } | null;
  onLogout: () => void;
  language: string;
  /**
   * v1.8.4 — Hesap ve veri silme. Verilmezse satır GÖSTERİLMEZ; misafir
   * oturumda silinecek bir sunucu hesabı yok.
   */
  onDeleteAccountPress?: () => void;
}

export function SessionSection({
  user,
  onLogout,
  language,
  onDeleteAccountPress,
}: SessionSectionProps) {
  const isTr = language === 'tr';

  return (
    <SettingsSection>
      {user ? (
        <SettingRow
          icon="log-out"
          label={isTr ? 'Oturumu kapat' : 'Sign out'}
          onPress={onLogout}
          destructive
        />
      ) : (
        <SettingRow
          icon="log-in"
          label={isTr ? 'Giriş yap ya da kaydol' : 'Sign in or register'}
          onPress={onLogout}
          showChevron
        />
      )}

      {/*
        v1.8.4 — HESAP VE VERI SILME.
        Google Play, hesap olusturmaya izin veren uygulamalarda uygulama
        ICINDE bir hesap silme yolu ZORUNLU tutuyor (KVKK md. 11-e / GDPR md. 17
        "silinme hakki"). Yikici olan en sonda durur.
      */}
      {onDeleteAccountPress ? (
        <SettingRow
          icon="trash"
          label={isTr ? 'Hesabımı ve verilerimi sil' : 'Delete my account and data'}
          description={isTr ? 'Kalıcıdır, geri alınamaz' : 'Permanent, cannot be undone'}
          onPress={onDeleteAccountPress}
          destructive
        />
      ) : null}
    </SettingsSection>
  );
}
