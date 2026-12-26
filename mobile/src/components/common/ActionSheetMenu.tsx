/**
 * ActionSheetMenu — bir öğenin eylem menüsü ("Dolu Göz" menü dili).
 *
 * Eylem satırında göz yoktur (seçim değil, eylem). Yıkıcı eylemler ayırıcının altında ayrı
 * blokta, en sonda durur; dolgu almaz, yalnız yazı ve ikonu kırmızıdır. En altta tam
 * genişlik "Vazgeç".
 */

import React from 'react';
import { TouchableOpacity, Text, View, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../theme/a11y';
import { getMenuColors, MENU } from '../../theme/menu';
import { spacing } from '../../theme/tokens';
import { ClinicalButton } from './ClinicalButton';
import { ModalSheet } from './ModalSheet';

export interface ActionSheetMenuAction {
  key: string;
  label: string;
  /** Eylemin sonucunu anlatan kısa ikinci satır. */
  description?: string;
  icon?: string;
  destructive?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export interface ActionSheetMenuProps {
  visible: boolean;
  title?: string;
  message?: string;
  actions: ActionSheetMenuAction[];
  onClose: () => void;
  cancelLabel?: string;
}

export function ActionSheetMenu({
  visible,
  title,
  message,
  actions,
  onClose,
  cancelLabel = 'Vazgeç',
}: ActionSheetMenuProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const regular = actions.filter(action => !action.destructive);
  const destructive = actions.filter(action => action.destructive);

  const handleActionPress = (action: ActionSheetMenuAction) => {
    if (action.disabled) return;
    action.onPress();
    onClose();
  };

  const renderAction = (action: ActionSheetMenuAction) => {
    const ink = action.destructive ? menu.danger : menu.label;
    return (
      <TouchableOpacity
        key={action.key}
        onPress={() => handleActionPress(action)}
        disabled={action.disabled}
        activeOpacity={0.7}
        accessibilityRole="button"
        accessibilityLabel={action.label}
        accessibilityHint={action.description}
        accessibilityState={{ disabled: !!action.disabled }}
        style={[styles.action, action.disabled && styles.disabled]}
      >
        {action.icon ? (
          <Ionicons
            name={action.icon as never}
            size={MENU.icon.row}
            color={action.destructive ? menu.danger : menu.icon}
          />
        ) : null}
        <View style={styles.texts}>
          <Text style={[styles.label, { color: ink }]}>{action.label}</Text>
          {action.description ? (
            <Text style={[styles.description, { color: menu.secondaryText }]}>
              {action.description}
            </Text>
          ) : null}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <ModalSheet
      visible={visible}
      title={title}
      onClose={onClose}
      scrollable
      actions={<ClinicalButton title={cancelLabel} onPress={onClose} variant="secondary" />}
    >
      {message ? (
        <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
      ) : null}
      {regular.map(renderAction)}
      {destructive.length > 0 ? (
        <View
          style={regular.length > 0 && [styles.destructiveBlock, { borderTopColor: menu.hairline }]}
        >
          {destructive.map(renderAction)}
        </View>
      ) : null}
    </ModalSheet>
  );
}

const styles = StyleSheet.create({
  message: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.sm,
    minHeight: MENU.row.sheet,
    borderRadius: MENU.radius.action,
  },
  disabled: {
    opacity: 0.5,
  },
  destructiveBlock: {
    borderTopWidth: 1,
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
  },
  texts: {
    flex: 1,
  },
  label: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  description: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
});
