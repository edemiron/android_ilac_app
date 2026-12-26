import React from 'react';
import { View } from 'react-native';
import { ClinicalButton } from '../common/ClinicalButton';
import { useLanguage } from '../../contexts/LanguageContext';
import { useTheme } from '../../contexts/ThemeContext';
import { getMenuColors } from '../../theme/menu';
import { bottomButtonStyles } from './styles';
import { ScannerBottomButtonsProps } from './types';

export function ScannerBottomButtons({ scanned, onRescan, onGoHome }: ScannerBottomButtonsProps) {
  const { language } = useLanguage();
  const { colors } = useTheme();
  const isTr = language === 'tr';
  // Kamera görüntüsü üstünde şeffaf düğme okunmaz: ikincil düğme dolu kart zemini alır.
  const overCamera = { backgroundColor: getMenuColors(colors).groupSurface };

  return (
    <View style={bottomButtonStyles.container}>
      {scanned && (
        <ClinicalButton
          title={isTr ? 'Tekrar tara' : 'Scan again'}
          onPress={onRescan}
          style={bottomButtonStyles.button}
        />
      )}

      <ClinicalButton
        title={isTr ? 'Ana sayfaya git' : 'Go to home'}
        variant="secondary"
        onPress={onGoHome}
        style={[bottomButtonStyles.button, overCamera]}
      />
    </View>
  );
}
