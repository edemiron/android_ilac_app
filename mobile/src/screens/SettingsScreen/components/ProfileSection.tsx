/**
 * ProfileSection — Hesap Bilgileri, PIN/Güvenlik Ayarları
 */

import React from 'react';
import { SettingsSection, SettingRow } from '../../../components/settings';
import { useTheme } from '../../../contexts/ThemeContext';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../../types';

interface ProfileSectionProps {
  user: { email?: string | null; displayName?: string | null } | null;
  isSyncing: boolean;
  onAccountPress: () => void;
  onMedicalIdPress?: () => void;
  navigation: NativeStackNavigationProp<RootStackParamList>;
  language: string;
}

export function ProfileSection({
  user,
  isSyncing,
  onAccountPress,
  onMedicalIdPress,
  navigation,
  language,
}: ProfileSectionProps) {
  const isTr = language === 'tr';
  const { colors } = useTheme();

  return (
    <SettingsSection icon="person" title={isTr ? 'HESAP VE GÜVENLİK' : 'ACCOUNT & SECURITY'}>
      <SettingRow
        icon={{ name: 'person', color: '#0284C7' }}
        label={isTr ? 'Hesap Bilgileri' : 'Account Details'}
        description={
          user?.email ||
          (isTr ? 'Misafir Hesap • Giriş Yap / Kayıt Ol' : 'Guest Account • Sign In / Register')
        }
        value={isSyncing ? (isTr ? 'Eşitleniyor...' : 'Syncing...') : undefined}
        onPress={user?.email ? onAccountPress : () => navigation.navigate('Login')}
        showChevron
      />

      <SettingRow
        icon={{ name: 'lock-closed', color: '#8B5CF6' }}
        label={isTr ? 'Güvenlik & PIN Kilidi' : 'Security & PIN Lock'}
        description={isTr ? 'PIN ve Biyometrik Parmak İzi' : 'PIN & Biometric Fingerprint'}
        onPress={() => navigation.navigate('Security')}
        showChevron
      />

      <SettingRow
        icon={{ name: 'medical', color: colors.error }}
        label={isTr ? 'Acil Tıbbi Kimlik Kartı (ICE)' : 'Emergency Medical ID (ICE)'}
        description={
          isTr
            ? 'Kan grubu, alerjiler ve 112 acil irtibat'
            : 'Blood type, allergies & emergency contacts'
        }
        onPress={onMedicalIdPress}
        showChevron
      />
    </SettingsSection>
  );
}
