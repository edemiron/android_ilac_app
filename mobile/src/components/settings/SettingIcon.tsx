import React from 'react';
import { View, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { SettingIconProps } from './types';
import { useTheme } from '../../contexts/ThemeContext';
import { getMenuColors, MENU } from '../../theme/menu';
import { spacing } from '../../theme/tokens';

/** Satır ikonu: tek ton, kutusuz. Renk yalnız yıkıcı satırda değişir. */
export const SettingIcon: React.FC<SettingIconProps> = ({ name, destructive = false }) => {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  return (
    <View style={styles.container}>
      <Ionicons
        // Marka ikonlarının (logo-…) çizgi biçimi yoktur.
        name={(/-outline$|^logo-/.test(name) ? name : `${name}-outline`) as never}
        size={MENU.icon.row}
        color={destructive ? menu.danger : menu.icon}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: MENU.icon.row,
    alignItems: 'center',
    marginRight: spacing.lg,
  },
});

export default SettingIcon;
