import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ThemeColors } from '../../contexts/ThemeContext';
import { AddMedicineFormState } from '../../types/addMedicine.types';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../theme/a11y';
import { getMenuColors, MENU } from '../../theme/menu';
import { Chip } from '../common/Chip';
import { ToggleRow } from '../common/ToggleRow';

interface AdvancedSettingsSectionProps {
  formState: AddMedicineFormState;
  onVibrationPatternChange: (pattern: 'default' | 'heartbeat' | 'urgent' | 'soft') => void;
  onIsCriticalChange?: (isCritical: boolean) => void;
  label: string;
  colors: ThemeColors;
  language: 'tr' | 'en';
}

export const AdvancedSettingsSection: React.FC<AdvancedSettingsSectionProps> = ({
  formState,
  onVibrationPatternChange,
  onIsCriticalChange,
  label,
  colors,
  language,
}) => {
  const isTr = language === 'tr';
  const menu = getMenuColors(colors);

  const vibrationOptions = [
    { id: 'default', label: isTr ? 'Varsayılan' : 'Default' },
    { id: 'soft', label: isTr ? 'Yumuşak' : 'Soft' },
    { id: 'heartbeat', label: isTr ? 'Kalp atışı' : 'Heartbeat' },
    { id: 'urgent', label: isTr ? 'Acil' : 'Urgent' },
  ] as const;

  const criticalTitle = isTr ? 'Hayati / kritik ilaç' : 'Critical medication';
  const criticalHint = isTr
    ? 'Sessiz modda dahi yüksek sesle çalar ve ısrarlı alarm verir.'
    : 'Rings loudly even in silent mode with persistent alarms.';

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
        {label}
      </Text>

      <View
        style={[styles.group, { backgroundColor: menu.groupSurface, borderColor: menu.hairline }]}
      >
        {/* Hayati / Kritik İlaç */}
        {onIsCriticalChange && (
          <ToggleRow
            style={[styles.settingRow, { borderBottomColor: menu.hairline }]}
            value={!!formState.isCritical}
            onValueChange={onIsCriticalChange}
            label={criticalTitle}
            hint={criticalHint}
          >
            <View style={styles.settingInfo}>
              <View style={styles.iconContainer}>
                <Ionicons name="shield-checkmark-outline" size={MENU.icon.row} color={menu.icon} />
              </View>
              <View style={styles.textContainer}>
                <Text style={[styles.settingTitle, { color: menu.label }]}>{criticalTitle}</Text>
                <Text style={[styles.settingDescription, { color: menu.secondaryText }]}>
                  {criticalHint}
                </Text>
              </View>
            </View>
          </ToggleRow>
        )}

        {/* Titreşim Deseni */}
        <View style={styles.settingColumn}>
          <View style={styles.settingInfo}>
            <View style={styles.iconContainer}>
              <Ionicons name="radio-outline" size={MENU.icon.row} color={menu.icon} />
            </View>
            <View style={styles.textContainer}>
              <Text style={[styles.settingTitle, { color: menu.label }]}>
                {isTr ? 'Özel titreşim deseni' : 'Custom vibration pattern'}
              </Text>
              <Text style={[styles.settingDescription, { color: menu.secondaryText }]}>
                {isTr
                  ? 'Bu ilacın alarmı çaldığında telefonu nasıl titretsin?'
                  : 'How should the phone vibrate on alarm?'}
              </Text>
            </View>
          </View>

          <View style={styles.chipContainer} accessibilityRole="radiogroup">
            {vibrationOptions.map(opt => (
              <Chip
                key={opt.id}
                label={opt.label}
                selected={formState.vibrationPattern === opt.id}
                role="radio"
                onPress={() => onVibrationPatternChange(opt.id)}
              />
            ))}
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  group: {
    borderRadius: MENU.radius.group,
    borderWidth: 1,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    minHeight: MIN_TOUCH_TARGET,
    borderBottomWidth: 1,
  },
  settingColumn: {
    padding: 16,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 16,
  },
  iconContainer: {
    width: MENU.icon.row,
    alignItems: 'center',
    marginRight: 16,
  },
  textContainer: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  settingDescription: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 16,
    gap: 8,
  },
});
