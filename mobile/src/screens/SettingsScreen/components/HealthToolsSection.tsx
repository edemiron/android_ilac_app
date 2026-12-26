/**
 * HealthToolsSection — "Sağlık araçları": nöbetçi eczaneler, etkileşim kontrolü, PDF raporu.
 */

import React from 'react';
import { SettingsSection, SettingRow } from '../../../components/settings';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../../types';

interface HealthToolsSectionProps {
  navigation: NativeStackNavigationProp<RootStackParamList>;
  language: string;
}

export function HealthToolsSection({ navigation, language }: HealthToolsSectionProps) {
  const isTr = language === 'tr';

  return (
    <SettingsSection title={isTr ? 'Sağlık araçları' : 'Health tools'}>
      <SettingRow
        icon="medkit"
        label={isTr ? 'Nöbetçi eczaneler ve reçetelerim' : 'Duty pharmacies and prescriptions'}
        description={
          isTr
            ? 'Yakındaki nöbetçi eczaneler ve reçete yenileme takibi'
            : 'Nearby duty pharmacies and prescription refills'
        }
        onPress={() => navigation.navigate('DutyPharmacy')}
        showChevron
      />

      <SettingRow
        icon="flask"
        label={isTr ? 'İlaç etkileşim kontrolü' : 'Drug interaction check'}
        description={
          isTr ? 'İlaçlarınız birbirini etkiliyor mu?' : 'Do your medicines affect each other?'
        }
        onPress={() => navigation.navigate('Interactions')}
        showChevron
      />

      <SettingRow
        icon="document-text"
        label={isTr ? 'Doktor ve eczacı PDF raporu' : 'Doctor and pharmacist PDF report'}
        description={isTr ? 'İlaç kullanım dökümü' : 'Medication adherence summary'}
        onPress={() => navigation.navigate('Statistics' as never)}
        showChevron
      />
    </SettingsSection>
  );
}
