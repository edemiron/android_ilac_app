/**
 * OEMShieldCard — Cihaz koruma adımları ve canlı alarm testi ("Dolu Göz" menü dili)
 *
 * İki grup: (1) üreticiye özel adımlar liste olarak, her adımın eylemi ortak ClinicalButton;
 * (2) 10 saniyelik canlı alarm testi. Renkli kutular, sabit mavi/yeşil dolgular ve tema dışı
 * hex renkler kalktı; adım numarası başlıkta yazar.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { SettingIcon } from '../../../components/settings/SettingIcon';
import { SettingsSection } from '../../../components/settings/SettingsSection';
import { useTheme } from '../../../contexts/ThemeContext';
import { OEMShieldGuide, OEMShieldStatus } from '../../../utils/oemShieldEngine';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';
import { spacing } from '../../../theme/tokens';

interface OEMShieldCardProps {
  oemShieldStatus: OEMShieldStatus | null;
  oemGuide: OEMShieldGuide | null;
  language: string;
  isTestingAlarm: boolean;
  testAlarmScheduled: boolean;
  onPressStepAction: (actionType: OEMShieldGuide['steps'][number]['actionType']) => void;
  onStartAlarmTest: () => void;
}

export const OEMShieldCard: React.FC<OEMShieldCardProps> = ({
  oemGuide,
  language,
  isTestingAlarm,
  testAlarmScheduled,
  onPressStepAction,
  onStartAlarmTest,
}) => {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const isTr = language === 'tr';

  if (!oemGuide) return null;

  return (
    <>
      {/* 1. Üreticiye özel adımlar */}
      <SettingsSection
        title={isTr ? 'Arka plan ve kilit ekranı koruması' : 'Background and lockscreen shield'}
        description={`${oemGuide.oemName} (${oemGuide.osName})`}
      >
        <View style={[styles.row, { borderTopColor: menu.hairline }]}>
          <Text style={[styles.description, { color: menu.secondaryText }]}>
            {oemGuide.summary}
          </Text>
        </View>

        {oemGuide.steps.map(step => (
          <View key={step.id} style={[styles.row, { borderTopColor: menu.hairline }]}>
            <View style={styles.info}>
              <SettingIcon name="settings" />
              <View style={styles.texts}>
                <Text style={[styles.title, { color: menu.label }]}>
                  {step.stepNumber}. {step.title}
                </Text>
                <Text style={[styles.description, { color: menu.secondaryText }]}>
                  {step.description}
                </Text>
              </View>
            </View>
            <ClinicalButton
              title={step.actionText}
              variant="secondary"
              size="sm"
              onPress={() => onPressStepAction(step.actionType)}
              style={styles.action}
            />
          </View>
        ))}
      </SettingsSection>

      {/* 2. Canlı donanım alarm testi */}
      <SettingsSection title={isTr ? '10 saniyelik canlı alarm testi' : '10s live alarm test'}>
        <View style={[styles.row, { borderTopColor: menu.hairline }]}>
          <Text style={[styles.description, { color: menu.secondaryText }]}>
            {testAlarmScheduled
              ? isTr
                ? 'Test alarmı kuruldu! Şimdi cihazınızın ekranını kilitleyin. 10 saniye sonra alarm kilit ekranını uyandıracaktır.'
                : 'Test alarm scheduled! Lock your phone screen now. In 10s it will wake the lock screen.'
              : isTr
                ? 'Ayarlarınızın çalıştığından emin olmak için test başlatın, ekranı kilitleyin ve alarmı canlı deneyimleyin.'
                : 'Start a 10s test, lock your screen and experience the alarm live to verify settings.'}
          </Text>
          <ClinicalButton
            title={
              testAlarmScheduled
                ? isTr
                  ? 'Yeniden test et'
                  : 'Test again'
                : isTr
                  ? '10 saniyelik test alarmı başlat'
                  : 'Start 10s test alarm'
            }
            icon={testAlarmScheduled ? 'checkmark-circle' : 'play-circle'}
            variant={testAlarmScheduled ? 'secondary' : 'primary'}
            loading={isTestingAlarm}
            fullWidth
            onPress={onStartAlarmTest}
          />
        </View>
      </SettingsSection>
    </>
  );
};

const styles = StyleSheet.create({
  // SettingRow ile aynı ölçü ve ayırıcı; eylem düğmesi metnin altında, metinle hizalı.
  row: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    gap: spacing.md,
    minHeight: MENU.row.list,
    borderTopWidth: 1,
  },
  info: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  texts: {
    flex: 1,
  },
  action: {
    alignSelf: 'flex-start',
    marginLeft: MENU.icon.row + spacing.lg,
  },
  title: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  description: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
});
