/**
 * DataSecuritySection — Sağlık Araçları, Veri Yedekleme, Eczaneler ve Etkileşimler
 */

import React from 'react';
import { SettingsSection, SettingRow } from '../../../components/settings';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../../types';
import { useTheme } from '../../../contexts/ThemeContext';

interface DataSecuritySectionProps {
  onExportBackup: () => void;
  onImportBackup: () => void;
  navigation: NativeStackNavigationProp<RootStackParamList>;
  language: string;
  /**
   * v1.8.4 — Hesap ve veri silme. Verilmezse satır GÖSTERİLMEZ; misafir
   * oturumda silinecek bir sunucu hesabı yok.
   */
  onDeleteAccountPress?: () => void;
}

export function DataSecuritySection({
  onExportBackup,
  onImportBackup,
  navigation,
  language,
  onDeleteAccountPress,
}: DataSecuritySectionProps) {
  const isTr = language === 'tr';
  // Sabit #DC2626 koyu kartta 3,03:1 kalıyordu; tema token'ı yüzeyde >= 4,5:1.
  const { colors } = useTheme();

  return (
    <SettingsSection
      icon="shield-checkmark"
      title={isTr ? 'SAĞLIK ARAÇLARI VE VERİ' : 'HEALTH TOOLS & DATA'}
    >
      <SettingRow
        icon={{ name: 'cloud-upload', color: '#0284C7' }}
        label={isTr ? 'Veri Yedekleme & Aktarım' : 'Data Backup & Export'}
        description={isTr ? 'JSON ve Bulut yedeği oluştur' : 'Create JSON & Cloud backup'}
        onPress={onExportBackup}
        showChevron
      />

      <SettingRow
        icon={{ name: 'cloud-download', color: '#0D9488' }}
        label={isTr ? 'Yedekten Geri Yükle' : 'Restore from Backup'}
        description={
          isTr
            ? 'Panodaki JSON yedeğinden verileri geri yükle'
            : 'Restore medicines and logs from clipboard JSON backup'
        }
        onPress={onImportBackup}
        showChevron
      />

      <SettingRow
        icon={{ name: 'medkit', color: '#10B981' }}
        label={isTr ? 'Nöbetçi Eczaneler & Reçetelerim' : 'Duty Pharmacies & Prescriptions'}
        description={
          isTr
            ? 'Konum bazlı nöbetçi eczaneler ve reçete yenileme takibi'
            : 'Find duty pharmacies & manage prescription refills'
        }
        onPress={() => navigation.navigate('DutyPharmacy')}
        showChevron
      />

      <SettingRow
        icon={{ name: 'flask', color: '#F43F5E' }}
        label={isTr ? 'İlaç Etkileşim Kontrolü' : 'Drug Interactions'}
        description={isTr ? 'Çapraz ilaç etkileşimi analizi' : 'Cross-drug interaction analysis'}
        onPress={() => navigation.navigate('Interactions')}
        showChevron
      />

      <SettingRow
        icon={{ name: 'document-text', color: '#8B5CF6' }}
        label={isTr ? 'Doktor & Eczacı PDF Raporu' : 'Doctor & Adherence Report'}
        description={isTr ? 'Resmi klinik tedavi dökümü' : 'Official clinical adherence export'}
        onPress={() => navigation.navigate('Statistics' as never)}
        showChevron
      />

      {/*
        v1.8.4 — HESAP VE VERI SILME.
        Google Play, hesap olusturmaya izin veren uygulamalarda uygulama
        ICINDE bir hesap silme yolu ZORUNLU tutuyor; bu yol hic yoktu ve
        yayin engeliydi (KVKK md. 11-e / GDPR md. 17 "silinme hakki").
        Bolumun EN ALTINDA: yikici olan en sonda durur.
      */}
      {onDeleteAccountPress ? (
        <SettingRow
          icon={{ name: 'trash-outline', color: colors.error }}
          label={isTr ? 'Hesabımı ve Verilerimi Sil' : 'Delete My Account and Data'}
          description={isTr ? 'Kalıcı olarak siler, geri alınamaz' : 'Permanent, cannot be undone'}
          labelColor={colors.error}
          onPress={onDeleteAccountPress}
          showChevron
          chevronColor={colors.error}
        />
      ) : null}
    </SettingsSection>
  );
}
