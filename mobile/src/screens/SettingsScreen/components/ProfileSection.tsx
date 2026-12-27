/**
 * ProfileSection — "Hesap ve güvenlik": hesap bilgileri ve PIN kilidi.
 */

import React from 'react';
import { SettingsSection, SettingRow } from '../../../components/settings';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../../types';

interface ProfileSectionProps {
  user: { email?: string | null; displayName?: string | null } | null;
  isSyncing: boolean;
  onAccountPress: () => void;
  navigation: NativeStackNavigationProp<RootStackParamList>;
  language: string;
}

export function ProfileSection({
  user,
  isSyncing,
  onAccountPress,
  navigation,
  language,
}: ProfileSectionProps) {
  const isTr = language === 'tr';

  return (
    <SettingsSection title={isTr ? 'Hesap ve güvenlik' : 'Account and security'}>
      <SettingRow
        icon="person"
        label={isTr ? 'Hesap bilgileri' : 'Account details'}
        description={
          isSyncing
            ? isTr
              ? 'Eşitleniyor…'
              : 'Syncing…'
            : user?.email ||
              (isTr ? 'Misafir hesap, giriş yapılmadı' : 'Guest account, not signed in')
        }
        onPress={user?.email ? onAccountPress : () => navigation.navigate('Login')}
        showChevron
      />

      <SettingRow
        icon="lock-closed"
        label={isTr ? 'Güvenlik ve PIN kilidi' : 'Security and PIN lock'}
        description={isTr ? 'PIN ve parmak izi' : 'PIN and fingerprint'}
        onPress={() => navigation.navigate('Security')}
        showChevron
      />
    </SettingsSection>
  );
}
