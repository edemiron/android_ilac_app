import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemeColors } from '../../contexts/ThemeContext';
import { getMenuColors } from '../../theme/menu';
import { ClinicalButton } from '../common/ClinicalButton';

interface Props {
  onSave: () => void;
  onCancel: () => void;
  isEditing: boolean;
  cancelText: string;
  saveText: string;
  updateText: string;
  colors: ThemeColors;
}

export function FormButtons({
  onSave,
  onCancel,
  isEditing,
  cancelText,
  saveText,
  updateText,
  colors,
}: Props) {
  const insets = useSafeAreaInsets();
  const styles = createStyles(colors);

  return (
    <View
      style={[
        styles.footer,
        {
          paddingBottom:
            Platform.OS === 'ios'
              ? Math.max(insets.bottom, 12) + 8
              : Math.max(insets.bottom, 8) + 12,
        },
      ]}
    >
      <ClinicalButton
        title={cancelText}
        variant="secondary"
        size="lg"
        onPress={onCancel}
        style={styles.cancelButton}
      />
      <ClinicalButton
        title={isEditing ? updateText : saveText}
        size="lg"
        onPress={onSave}
        style={styles.saveButton}
      />
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    footer: {
      flexDirection: 'row',
      paddingHorizontal: 20,
      paddingVertical: 16,
      gap: 12,
      backgroundColor: colors.background,
      borderTopWidth: 1,
      borderTopColor: getMenuColors(colors).hairline,
    },
    cancelButton: {
      flex: 1,
    },
    saveButton: {
      flex: 2,
    },
  });
