/**
 * PermissionItemRow — Tekil izin satırı ("Dolu Göz" menü dili)
 *
 * Tek tonlu ikon, başlık, durum ("İzin verildi / verilmedi") ve açıklama; izin verilmediyse
 * eylem düğmesi metnin altında. Renkli ikon kutusu, sabit durum renkleri ve sağdaki onay ikonu
 * kalktı: durum yazıyla söylenir.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { SettingIcon } from '../../../components/settings/SettingIcon';
import { useTheme } from '../../../contexts/ThemeContext';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';
import { spacing } from '../../../theme/tokens';

interface PermissionItemRowProps {
  iconName: string;
  title: string;
  description: string;
  isGranted: boolean;
  /** Eylem düğmesinin yazısı; bağlamlı olmalı (ekran okuyucu yalnız bunu okur). */
  actionText?: string;
  onPressAction?: () => void;
  /** İzin değil kanal ayarı: durum satırı yazılmaz, düğme ikincil. */
  isOptional?: boolean;
  disabled?: boolean;
  language: string;
}

export function PermissionItemRow({
  iconName,
  title,
  description,
  isGranted,
  actionText = 'Ayarla',
  onPressAction,
  isOptional = false,
  disabled = false,
  language,
}: PermissionItemRowProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const isTr = language === 'tr';

  const status = isGranted
    ? isTr
      ? 'İzin verildi'
      : 'Granted'
    : isTr
      ? 'İzin verilmedi'
      : 'Not granted';

  return (
    <View style={[styles.row, { borderTopColor: menu.hairline }]}>
      <View style={styles.info}>
        <SettingIcon name={iconName} />
        <View style={styles.texts}>
          <Text style={[styles.title, { color: menu.label }]}>{title}</Text>
          {isOptional ? null : (
            <Text
              style={[
                styles.status,
                { color: isGranted ? menu.label : menu.secondaryText },
                isGranted && styles.statusGranted,
              ]}
            >
              {status}
            </Text>
          )}
          <Text style={[styles.description, { color: menu.secondaryText }]}>{description}</Text>
        </View>
      </View>

      {!isGranted && onPressAction && (
        <ClinicalButton
          title={actionText}
          variant={isOptional ? 'secondary' : 'primary'}
          size="sm"
          disabled={disabled}
          onPress={onPressAction}
          style={styles.action}
        />
      )}
    </View>
  );
}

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
  title: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
  },
  status: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  statusGranted: {
    fontWeight: '700',
  },
  description: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  action: {
    alignSelf: 'flex-start',
    marginLeft: MENU.icon.row + spacing.lg,
  },
});
