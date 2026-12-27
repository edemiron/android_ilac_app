/**
 * CaregiverInviteInputCard — E-posta ile bakıcı daveti gönderme kartı
 */

import React from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { MIN_TOUCH_TARGET } from '../../../theme/a11y';
import { getMenuColors, MENU } from '../../../theme/menu';
import { ClinicalButton } from '../../../components/common/ClinicalButton';

interface CaregiverInviteInputCardProps {
  email: string;
  onChangeEmail: (text: string) => void;
  onInvite: () => void;
  isCreating: boolean;
  colors: ThemeColors;
  title: string;
  placeholder: string;
  buttonLabel: string;
}

export function CaregiverInviteInputCard({
  email,
  onChangeEmail,
  onInvite,
  isCreating,
  colors,
  title,
  placeholder,
  buttonLabel,
}: CaregiverInviteInputCardProps) {
  const menu = getMenuColors(colors);
  const isEnabled = !isCreating && email.trim().length > 0;

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.text }]} accessibilityRole="header">
        {title}
      </Text>
      <View
        style={[
          styles.card,
          {
            backgroundColor: menu.groupSurface,
            borderColor: menu.hairline,
          },
        ]}
      >
        <View style={styles.inviteSection}>
          <View
            style={[
              styles.inputContainer,
              {
                backgroundColor: colors.inputBackground,
                borderColor: email.trim() ? colors.primary : menu.outline,
              },
            ]}
          >
            <Ionicons name="mail-outline" size={20} color={menu.icon} style={styles.inputIcon} />
            <TextInput
              style={[
                styles.input,
                {
                  color: colors.text,
                },
              ]}
              placeholder={placeholder}
              placeholderTextColor={colors.textSecondary}
              value={email}
              onChangeText={onChangeEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            {email.length > 0 && (
              <TouchableOpacity
                onPress={() => onChangeEmail('')}
                style={styles.clearBtn}
                accessibilityRole="button"
                accessibilityLabel="E-postayı temizle"
              >
                <Ionicons name="close-circle" size={20} color={menu.icon} />
              </TouchableOpacity>
            )}
          </View>

          <ClinicalButton
            title={buttonLabel}
            icon="person-add"
            onPress={onInvite}
            disabled={!isEnabled}
            loading={isCreating}
            fullWidth
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    marginBottom: 10,
  },
  card: {
    borderRadius: MENU.radius.group,
    padding: 14,
    borderWidth: 1,
  },
  inviteSection: {
    gap: 10,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    borderRadius: MENU.radius.action,
    paddingHorizontal: 12,
    borderWidth: 1,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 0,
  },
  // Görsel ikon 20dp; dokunma kutusu 48dp (negatif kenar boşluğu satır hizasını korur).
  clearBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    marginRight: -12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
