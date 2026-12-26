/**
 * BatteryOptimizationModal — cihaza özel pil ve güç ayarı rehberi.
 *
 * Xiaomi (HyperOS / MIUI), Samsung (OneUI), Huawei, Oppo, Vivo, OnePlus gibi üreticilerin
 * arka plan pil kısıtlamalarını kapatma adımlarını OEM kalkanı motorundan alır ve
 * 10 saniyelik test alarmı sunar.
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { ModalSheet } from '../../../components/common/ModalSheet';
import { useTheme } from '../../../contexts/ThemeContext';
import {
  detectOEMShieldStatus,
  getOEMGuide,
  openOEMShieldSetting,
  OEMShieldGuide,
} from '../../../utils/oemShieldEngine';
import { runLockScreenAlarmTest } from '../../../utils/notifications/testAlarm';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { getMenuColors } from '../../../theme/menu';
import { spacing } from '../../../theme/tokens';

interface BatteryOptimizationModalProps {
  visible: boolean;
  onClose: () => void;
  language: string;
}

export const BatteryOptimizationModal: React.FC<BatteryOptimizationModalProps> = ({
  visible,
  onClose,
  language,
}) => {
  const isTr = language === 'tr';
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const [oemGuide, setOemGuide] = useState<OEMShieldGuide | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [testScheduled, setTestScheduled] = useState(false);

  useEffect(() => {
    if (visible) {
      detectOEMShieldStatus().then(status => {
        setOemGuide(getOEMGuide(status.oem, language));
      });
    }
  }, [visible, language]);

  const handleAction = async (actionType: any) => {
    await openOEMShieldSetting(actionType);
  };

  const handleStartTest = async () => {
    try {
      setIsTesting(true);
      // Tek kaynak: ayarlar motor tarafından store'dan okunur.
      await runLockScreenAlarmTest({ seconds: 10, language: isTr ? 'tr' : 'en' });
      setTestScheduled(true);
      setTimeout(() => {
        setIsTesting(false);
      }, 12000);
    } catch (_e) {
      setIsTesting(false);
    }
  };

  return (
    <ModalSheet
      visible={visible}
      title={isTr ? 'Pil ve güç ayarı' : 'Battery and power'}
      onClose={onClose}
      closeLabel={isTr ? 'Kapat' : 'Close'}
      scrollable
      actions={
        <ClinicalButton title={isTr ? 'Anladım' : 'Got it'} variant="secondary" onPress={onClose} />
      }
    >
      <Text style={[styles.device, { color: menu.secondaryText }]}>
        {oemGuide ? `${oemGuide.oemName} (${oemGuide.osName})` : 'Android'}
      </Text>

      <Text style={[styles.body, { color: menu.label }]}>
        {oemGuide?.summary ||
          (isTr
            ? 'İlaç alarmlarının ekran kapalıyken gecikmeden çalması için lütfen aşağıdaki ayarları kontrol edin.'
            : 'To ensure medication alarms ring on time, please check the settings below.')}
      </Text>

      {oemGuide?.steps.map(step => (
        <View key={step.id} style={[styles.step, { borderTopColor: menu.hairline }]}>
          <Text style={[styles.stepTitle, { color: menu.label }]}>
            {`${step.stepNumber}. ${step.title}`}
          </Text>
          <Text style={[styles.stepDesc, { color: menu.secondaryText }]}>{step.description}</Text>
          <ClinicalButton
            title={step.actionText}
            variant="secondary"
            icon="settings-outline"
            onPress={() => handleAction(step.actionType)}
            textStyle={styles.buttonText}
          />
        </View>
      ))}

      <View style={[styles.step, { borderTopColor: menu.hairline }]}>
        <Text style={[styles.stepTitle, { color: menu.label }]}>
          {isTr ? '10 saniyelik test alarmı' : '10-second test alarm'}
        </Text>
        <Text style={[styles.stepDesc, { color: menu.secondaryText }]}>
          {testScheduled
            ? isTr
              ? 'Test alarmı kuruldu. Şimdi telefonunuzun ekranını kilitleyin; 10 saniye sonra alarm kilit ekranını uyandırıp çalacak.'
              : 'Test alarm scheduled. Lock your phone screen now; in 10 seconds the alarm will wake it and ring.'
            : isTr
              ? 'Ayarları kontrol ettikten sonra 10 saniyelik bir test başlatıp ekranı kilitleyin.'
              : 'After checking the settings, start a 10-second test and lock the screen.'}
        </Text>
        <ClinicalButton
          title={
            testScheduled
              ? isTr
                ? 'Yeniden test et'
                : 'Test again'
              : isTr
                ? '10 saniyelik test alarmını başlat'
                : 'Start the 10-second test alarm'
          }
          icon={testScheduled ? 'checkmark-circle-outline' : 'play-circle-outline'}
          onPress={handleStartTest}
          loading={isTesting}
          textStyle={styles.buttonText}
        />
      </View>
    </ModalSheet>
  );
};

const styles = StyleSheet.create({
  device: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
    marginBottom: spacing.md,
  },
  step: {
    borderTopWidth: 1,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  stepTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  stepDesc: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  // Uzun başlık düğmenin içinde sarar.
  buttonText: {
    flexShrink: 1,
  },
});
