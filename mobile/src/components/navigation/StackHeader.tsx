/**
 * StackHeader — yığın ekranlarının başlığı. Kendi ScreenHeader'ını çizmeyen ekranlarda
 * (İlaç ekle, Prospektüs, Premium, Daveti kabul et) yerel başlığın yerine geçer; böylece geri
 * düğmesi ve başlık her ekranda aynıdır.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { NativeStackHeaderProps } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenHeader } from '../common/ScreenHeader';
import { useLanguage } from '../../contexts/LanguageContext';
import { useTheme } from '../../contexts/ThemeContext';

export type StackHeaderProps = Pick<NativeStackHeaderProps, 'back' | 'options' | 'route'> & {
  navigation: Pick<NativeStackHeaderProps['navigation'], 'goBack'>;
};

export function StackHeader({ back, options, route, navigation }: StackHeaderProps) {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}
    >
      <ScreenHeader
        title={options.title ?? route.name}
        showBack={back != null}
        onBack={() => navigation.goBack()}
        backLabel={t('back')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
});
