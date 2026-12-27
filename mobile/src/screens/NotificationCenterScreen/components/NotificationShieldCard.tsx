/**
 * NotificationShieldCard
 *
 * Canlı bildirim koruma kalkanı, izin rozetleri ve "Canlı test bildirimi gönder" düğmesi.
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../../contexts/ThemeContext';
import { type PermissionStatus } from '../../../utils/notifications/permissions';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { HeaderIconButton } from '../../../components/common/HeaderIconButton';

interface NotificationShieldCardProps {
  permissions: PermissionStatus | null;
  isShieldHealthy: boolean;
  isSendingTest: boolean;
  testSentMessage: string | null;
  onSendTest: () => void;
  onOpenPermissions: () => void;
}

type BadgeTone = 'ok' | 'error' | 'warn';

interface PermissionBadgeProps {
  label: string;
  granted: boolean;
  /** İzin yokken rozetin tonu: eksik izin hata, pil koruması uyarıdır. */
  missingTone: Exclude<BadgeTone, 'ok'>;
}

/** İzin durumu: çerçevesiz, çünkü çerçeveli yuvarlak seçilebilir çip demektir. Durum yalnız renkle değil ikon biçimi ve ekran okuyucu metniyle de söylenir. */
function PermissionBadge({ label, granted, missingTone }: PermissionBadgeProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const iconColor = granted
    ? colors.successText
    : missingTone === 'error'
      ? colors.error
      : colors.warningText;

  return (
    <View
      style={styles.badge}
      accessible
      accessibilityLabel={`${label}: ${granted ? 'tamam' : 'eksik'}`}
    >
      <Ionicons
        name={
          granted ? 'checkmark-circle' : missingTone === 'error' ? 'close-circle' : 'alert-circle'
        }
        size={16}
        color={iconColor}
      />
      <Text style={[styles.badgeText, { color: menu.label }]}>{label}</Text>
    </View>
  );
}

export function NotificationShieldCard({
  permissions,
  isShieldHealthy,
  isSendingTest,
  testSentMessage,
  onSendTest,
  onOpenPermissions,
}: NotificationShieldCardProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);

  return (
    <View
      style={[styles.container, { backgroundColor: menu.groupSurface, borderColor: menu.hairline }]}
    >
      {/* 1. Başlık satırı: kalkan ikonu + durum başlığı */}
      <View style={styles.headerRow}>
        <Ionicons
          name={isShieldHealthy ? 'shield-checkmark' : 'shield-half'}
          size={MENU.icon.row}
          color={isShieldHealthy ? colors.successText : colors.warningText}
        />

        <View style={styles.headerTextContainer}>
          <Text style={[styles.title, { color: menu.label }]}>
            {isShieldHealthy ? 'Bildirim ve alarm kalkanı aktif' : 'Bazı izinler iyileştirilmeli'}
          </Text>
          <Text style={[styles.subtitle, { color: menu.secondaryText }]}>
            {isShieldHealthy
              ? 'Telefonunuz alarmları kilit ekranında tam vaktinde çalmaya hazır.'
              : 'Xiaomi/Samsung pil kısıtlamaları alarmları geciktirebilir.'}
          </Text>
        </View>
      </View>

      {/* 2. İzin rozetleri */}
      <View style={styles.badgesRow}>
        <PermissionBadge
          label="Bildirim izni"
          granted={!!permissions?.notifications}
          missingTone="error"
        />
        <PermissionBadge
          label="Tam zamanlı alarm"
          granted={!!permissions?.exactAlarm}
          missingTone="error"
        />
        <PermissionBadge
          label="Pil koruması"
          granted={!!permissions?.batteryOptimization}
          missingTone="warn"
        />
      </View>

      {/* 3. Eylemler: test bildirimi ve izin ayarları */}
      <View style={styles.actionRow}>
        <ClinicalButton
          title="Canlı test bildirimi gönder"
          icon="notifications"
          onPress={onSendTest}
          loading={isSendingTest}
          style={styles.testButton}
        />
        <HeaderIconButton
          icon="settings-outline"
          onPress={onOpenPermissions}
          accessibilityLabel="İzin ayarlarını aç"
        />
      </View>

      {/* 4. Test sonucu */}
      {testSentMessage && (
        <View
          style={[styles.toastContainer, { backgroundColor: menu.selectedSurface }]}
          accessibilityLiveRegion="polite"
        >
          <Ionicons name="checkmark-done-circle" size={18} color={colors.successText} />
          <Text style={[styles.toastText, { color: menu.label }]}>{testSentMessage}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 12,
    borderRadius: MENU.radius.group,
    padding: 16,
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  headerTextContainer: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    marginBottom: 3,
  },
  subtitle: {
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 16,
    rowGap: 6,
    marginTop: 12,
    marginBottom: 14,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  badgeText: {
    flexShrink: 1,
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  testButton: {
    flex: 1,
  },
  toastContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: MENU.radius.action,
    marginTop: 10,
  },
  toastText: {
    flex: 1,
    fontSize: MIN_FONT_SIZE,
    lineHeight: 20,
    fontWeight: '600',
  },
});
