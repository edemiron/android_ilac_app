import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { ThemeColors } from '../../contexts/ThemeContext';
import { AddMedicineFormState } from '../../types/addMedicine.types';
import { MIN_FONT_SIZE, MIN_TOUCH_TARGET } from '../../theme/a11y';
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

  const vibrationOptions = [
    { id: 'default', label: isTr ? 'Varsayılan' : 'Default' },
    { id: 'soft', label: isTr ? 'Yumuşak' : 'Soft' },
    { id: 'heartbeat', label: isTr ? 'Kalp Atışı' : 'Heartbeat' },
    { id: 'urgent', label: isTr ? 'Acil' : 'Urgent' },
  ] as const;

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>{label}</Text>

      {/* Hayati / Kritik İlaç Kalkanı */}
      {onIsCriticalChange && (
        <ToggleRow
          style={[
            styles.settingRow,
            {
              backgroundColor: colors.background,
              borderColor: formState.isCritical ? '#EF4444' : colors.border,
              borderWidth: formState.isCritical ? 1.5 : 1,
              marginBottom: 12,
              borderRadius: 12,
            },
          ]}
          value={!!formState.isCritical}
          onValueChange={onIsCriticalChange}
          label={isTr ? 'Hayati / Kritik İlaç' : 'Critical Medication'}
          hint={
            isTr
              ? 'Sessiz modda dahi yüksek sesle çalar ve ısrarlı alarm verir.'
              : 'Rings loudly even in silent mode with persistent alarms.'
          }
          trackColor={{ false: colors.border, true: '#EF4444' }}
          thumbColor="#FFFFFF"
        >
          <View style={styles.settingInfo}>
            <View
              style={[
                styles.iconContainer,
                {
                  backgroundColor: formState.isCritical
                    ? 'rgba(239, 68, 68, 0.15)'
                    : 'rgba(0,0,0,0.05)',
                },
              ]}
            >
              <Ionicons
                name="shield-checkmark"
                size={20}
                color={formState.isCritical ? colors.error : colors.textMuted}
              />
            </View>
            <View style={styles.textContainer}>
              <Text style={[styles.settingTitle, { color: colors.text, fontWeight: '700' }]}>
                {isTr ? '🚨 Hayati / Kritik İlaç' : '🚨 Critical Medication'}
              </Text>
              <Text style={[styles.settingDescription, { color: colors.textMuted }]}>
                {isTr
                  ? 'Sessiz modda dahi yüksek sesle çalar ve ısrarlı alarm verir.'
                  : 'Rings loudly even in silent mode with persistent alarms.'}
              </Text>
            </View>
          </View>
        </ToggleRow>
      )}

      {/* Titreşim Deseni */}
      <View
        style={[styles.settingColumn, { backgroundColor: colors.background, borderRadius: 12 }]}
      >
        <View style={styles.settingInfo}>
          <View style={styles.iconContainer}>
            <Ionicons name="radio-outline" size={20} color={colors.primary} />
          </View>
          <View style={styles.textContainer}>
            <Text style={[styles.settingTitle, { color: colors.text }]}>
              {isTr ? 'Özel Titreşim Deseni' : 'Custom Vibration Pattern'}
            </Text>
            <Text style={[styles.settingDescription, { color: colors.textMuted }]}>
              {isTr
                ? 'Bu ilacın alarmı çaldığında telefonu nasıl titretsin?'
                : 'How should the phone vibrate on alarm?'}
            </Text>
          </View>
        </View>

        <View style={styles.chipContainer}>
          {vibrationOptions.map(opt => {
            const isSelected = formState.vibrationPattern === opt.id;
            return (
              <TouchableOpacity
                key={opt.id}
                style={[
                  styles.chip,
                  { backgroundColor: isSelected ? colors.primary : colors.background },
                  !isSelected && { borderColor: colors.border, borderWidth: 1 },
                ]}
                onPress={() => onVibrationPatternChange(opt.id)}
              >
                <Text
                  style={[
                    styles.chipText,
                    { color: isSelected ? colors.textOnPrimary : colors.text },
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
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
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderBottomWidth: 1,
  },
  settingColumn: {
    padding: 16,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 16,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: MIN_FONT_SIZE,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 16,
    gap: 8,
  },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    // Gerçek kap >= 48dp (titreşim çipleri 37dp idi).
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    borderRadius: 20,
  },
  chipText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '500',
  },
  barcodeInputContainer: {
    flex: 1,
    paddingTop: 8,
  },
});
