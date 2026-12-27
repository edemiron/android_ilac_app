/**
 * SelectionEye — "Dolu Göz". Uygulamadaki TEK seçili göstergesi.
 *
 * Seçiliyken `primary` dolgulu yuvarlak + glif, değilken boş halka. Durum yalnız renkle
 * anlatılmaz: dolu/boş biçim ve tik de değişir. Görseldir; rol ve durum üst satırdadır.
 */
import React from 'react';
import { View, StyleSheet } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useTheme } from '../../contexts/ThemeContext';
import { getMenuColors, MENU } from '../../theme/menu';

export interface SelectionEyeProps {
  selected: boolean;
  size?: number;
  /** Öğenin kendi ikonu varsa göz onu taşır; yoksa tik. */
  icon?: string;
  /** Seçili değilken halka yerine boşluk bırak (segment gibi yoğun yerler). */
  hideRing?: boolean;
}

export function SelectionEye({
  selected,
  size = MENU.eye.md,
  icon,
  hideRing = false,
}: SelectionEyeProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const box = { width: size, height: size, borderRadius: size / 2 };

  if (!selected) {
    return (
      <View
        // Zeminsizken düzleştirilmesin; yoksa Android'de dolunca köşe yarıçapı kaybolur.
        collapsable={false}
        style={[
          styles.eye,
          box,
          !hideRing && !icon && { borderWidth: 2, borderColor: menu.eyeRing },
        ]}
      >
        {icon ? (
          <Ionicons name={icon as never} size={Math.round(size * 0.8)} color={menu.icon} />
        ) : null}
      </View>
    );
  }
  return (
    <View collapsable={false} style={[styles.eye, box, { backgroundColor: menu.eyeFill }]}>
      <Ionicons
        name={(icon ?? 'checkmark') as never}
        size={Math.round(size * (icon ? 0.62 : 0.7))}
        color={menu.onEye}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  eye: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
