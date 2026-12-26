/**
 * CareSection — "Yakınlarım ve acil durum": bakıcı takibi ve acil tıbbi kimlik kartı.
 */

import React from 'react';
import { SettingsSection, SettingRow } from '../../../components/settings';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../../types';

interface CareSectionProps {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  language: string;
  onMedicalIdPress?: () => void;
}

export function CareSection({ navigation, language, onMedicalIdPress }: CareSectionProps) {
  const isTr = language === 'tr';

  return (
    <SettingsSection title={isTr ? 'Yakınlarım ve acil durum' : 'Family and emergency'}>
      <SettingRow
        icon="people"
        label={isTr ? 'Aile ve bakıcı takibi' : 'Family and caregiver tracking'}
        description={
          isTr ? 'Davet edin, dozlarınızı izlesinler' : 'Invite them to follow your doses'
        }
        onPress={() => navigation.navigate('Caregiver')}
        showChevron
      />

      <SettingRow
        icon="medical"
        label={isTr ? 'Acil tıbbi kimlik kartı' : 'Emergency medical ID'}
        description={
          isTr
            ? 'Kan grubu, alerjiler ve acil durumda aranacak kişiler'
            : 'Blood type, allergies and emergency contacts'
        }
        onPress={onMedicalIdPress}
        showChevron
      />
    </SettingsSection>
  );
}
