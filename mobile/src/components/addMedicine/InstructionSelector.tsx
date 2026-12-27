import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MedicineInstruction } from '../../types';
import { ThemeColors } from '../../contexts/ThemeContext';
import { Chip } from '../common/Chip';

interface InstructionOption {
  value: MedicineInstruction;
  label: string;
}

interface Props {
  value: MedicineInstruction;
  onSelect: (instruction: MedicineInstruction) => void;
  options: InstructionOption[];
  label: string;
  colors: ThemeColors;
}

export function InstructionSelector({ value, onSelect, options, label, colors }: Props) {
  const styles = createStyles(colors);

  return (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.instructionsContainer} accessibilityRole="radiogroup">
        {options.map(opt => (
          <Chip
            key={opt.value}
            label={opt.label}
            selected={value === opt.value}
            role="radio"
            onPress={() => onSelect(opt.value)}
          />
        ))}
      </View>
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    inputGroup: {
      marginTop: 20,
      zIndex: 1,
    },
    label: {
      fontSize: 14,
      fontWeight: '600',
      color: colors.text,
      marginBottom: 8,
    },
    instructionsContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
  });
