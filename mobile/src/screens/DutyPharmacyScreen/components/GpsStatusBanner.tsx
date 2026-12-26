/**
 * GpsStatusBanner — konum satırı: konum varken yeniler, yokken izin isteyip konumu bulur.
 */

import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { UserCoordinates } from '../../../services/pharmacyService';
import { SettingRow } from '../../../components/settings/SettingRow';
import { useTheme } from '../../../contexts/ThemeContext';
import { getMenuColors, MENU } from '../../../theme/menu';
import { spacing } from '../../../theme/tokens';

interface GpsStatusBannerProps {
  userLocation: UserCoordinates | null;
  detectedLocationName: string | null;
  onRefreshLocation: () => void;
  isTr: boolean;
}

export function GpsStatusBanner({
  userLocation,
  detectedLocationName,
  onRefreshLocation,
  isTr,
}: GpsStatusBannerProps) {
  const menu = getMenuColors(useTheme().colors);

  const activeLabel = detectedLocationName
    ? `${isTr ? 'Konum' : 'Location'}: ${detectedLocationName}`
    : isTr
      ? 'En yakın eczaneler listelendi'
      : 'Nearest pharmacies listed';

  return (
    <View
      style={[styles.group, { backgroundColor: menu.groupSurface, borderColor: menu.hairline }]}
    >
      {userLocation ? (
        <SettingRow
          icon="navigate"
          label={activeLabel}
          description={
            isTr
              ? 'Yakından uzağa sıralı. Yenilemek için dokunun.'
              : 'Sorted by distance. Tap to refresh.'
          }
          onPress={onRefreshLocation}
        />
      ) : (
        <SettingRow
          icon="locate"
          label={isTr ? 'En yakın eczaneleri bul' : 'Find the closest pharmacies'}
          description={isTr ? 'Konum izni ister' : 'Asks for location permission'}
          onPress={onRefreshLocation}
          showChevron
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    borderRadius: MENU.radius.group,
    borderWidth: 1,
    overflow: 'hidden',
  },
});
