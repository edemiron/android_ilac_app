/**
 * OptionSheet — "birini seç" menülerinin ortak alt sayfası.
 *
 * İki kapanış biçimi vardır ve ikisi de seçimi ANINDA uygular (kaydet düğmesi yoktur):
 *  - `closeOnSelect` (varsayılan): seçince kapanır (tema, dil).
 *  - `closeOnSelect={false}`: açık kalır, "Tamam" ile kapanır (melodi/ses gibi dinleyip
 *    karşılaştırılan seçimler). Sesi durdurmak çağıranın `onClose` işidir.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { spacing } from '../../theme/tokens';
import { ClinicalButton } from './ClinicalButton';
import { ModalSheet } from './ModalSheet';
import { OptionRow } from './OptionRow';

export interface OptionSheetOption<T extends string | number> {
  key: T;
  label: string;
  description?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  disabled?: boolean;
  accessibilityLabel?: string;
}

export interface OptionSheetProps<T extends string | number> {
  visible: boolean;
  title: string;
  /** Başlığın altında tek cümlelik açıklama. */
  message?: string;
  options: OptionSheetOption<T>[];
  value: T | null | undefined;
  onSelect: (key: T) => void;
  onClose: () => void;
  closeOnSelect?: boolean;
  doneLabel?: string;
  closeLabel?: string;
  /** Seçeneklerin altında ek içerik (ikinci seçim grubu, uyarı notu). */
  children?: React.ReactNode;
}

export function OptionSheet<T extends string | number>({
  visible,
  title,
  message,
  options,
  value,
  onSelect,
  onClose,
  closeOnSelect = true,
  doneLabel = 'Tamam',
  closeLabel,
  children,
}: OptionSheetProps<T>) {
  const { colors } = useTheme();

  const handleSelect = (key: T) => {
    onSelect(key);
    if (closeOnSelect) onClose();
  };

  return (
    <ModalSheet
      visible={visible}
      title={title}
      onClose={onClose}
      closeLabel={closeLabel}
      scrollable
      actions={closeOnSelect ? undefined : <ClinicalButton title={doneLabel} onPress={onClose} />}
    >
      {message ? (
        <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
      ) : null}
      <View accessibilityRole="radiogroup" accessibilityLabel={title} style={styles.options}>
        {options.map(option => (
          <OptionRow
            key={option.key}
            label={option.label}
            description={option.description}
            leading={option.leading}
            trailing={option.trailing}
            disabled={option.disabled}
            accessibilityLabel={option.accessibilityLabel}
            selected={option.key === value}
            onPress={() => handleSelect(option.key)}
          />
        ))}
      </View>
      {children}
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  message: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  options: {
    gap: spacing.xs,
  },
});
