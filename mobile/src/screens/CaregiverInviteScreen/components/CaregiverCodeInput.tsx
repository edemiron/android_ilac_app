import React from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { getMenuColors, MENU } from '../../../theme/menu';
import { ClinicalButton } from '../../../components/common/ClinicalButton';

interface CaregiverCodeInputProps {
  code: string;
  onChangeCode: (text: string) => void;
  onScan: () => void;
  onClear: () => void;
  clearText: string;
  colors: ThemeColors;
}

export function CaregiverCodeInput({
  code,
  onChangeCode,
  onScan,
  onClear,
  clearText,
  colors,
}: CaregiverCodeInputProps) {
  const menu = getMenuColors(colors);
  const digits = code.toUpperCase().split('');
  const boxes = [];

  for (let i = 0; i < 6; i++) {
    const isFilled = i < digits.length;
    const isCurrent = i === digits.length;
    boxes.push(
      <View
        key={i}
        style={[
          styles.codeBox,
          {
            backgroundColor: isFilled ? colors.primary + '15' : menu.groupSurface,
            borderColor: isCurrent || isFilled ? colors.primary : menu.outline,
            borderWidth: isCurrent || isFilled ? 2 : 1.5,
          },
        ]}
      >
        <Text style={[styles.codeBoxText, { color: colors.text }]}>
          {isFilled ? digits[i] : ''}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      {/* 6 Visual Boxes */}
      <View style={styles.codeDisplay}>{boxes}</View>

      {/* Hidden Invisible Overlay Input */}
      <TextInput
        style={styles.hiddenInput}
        value={code}
        onChangeText={text => onChangeCode(text.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
        maxLength={6}
        autoFocus
        autoCapitalize="characters"
        autoCorrect={false}
        keyboardType="default"
        caretHidden
      />

      {/* QR tara ve temizle */}
      <View style={styles.actionRow}>
        <ClinicalButton
          title="QR kod tara"
          variant="secondary"
          icon="qr-code-outline"
          onPress={onScan}
        />

        {code.length > 0 && (
          <ClinicalButton
            title={clearText}
            variant="secondary"
            icon="close-circle-outline"
            onPress={onClear}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    position: 'relative',
    marginVertical: 12,
  },
  codeDisplay: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  codeBox: {
    width: 48,
    height: 58,
    borderRadius: MENU.radius.action,
    alignItems: 'center',
    justifyContent: 'center',
  },
  codeBoxText: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: 1,
  },
  hiddenInput: {
    ...StyleSheet.absoluteFillObject,
    height: 60,
    opacity: 0.01,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 18,
  },
});
