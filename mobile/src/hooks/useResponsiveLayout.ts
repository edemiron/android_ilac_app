/**
 * useResponsiveLayout — Tablet (Samsung Tab S7 FE) ve Telefon (Xiaomi) Uyum Kancası
 *
 * Geniş ekranlarda (Tablet: kısa kenar >= 600dp) arayüzün aşırı yayılmasını ve kenarlarda
 * devasa ölü boşluklar oluşmasını engelleyerek merkezlenmiş ergonomik genişlik ve
 * adaptif ölçekleme sunar.
 *
 * Tablet tespiti YALNIZ kısa kenara bakar: kısa/yatay pencereler (ör. 844x390 yatay
 * telefon, 900x500 freeform/DeX/bölünmüş ekran) tablet SAYILMAZ; çünkü 2 sütun + 1.15
 * yazı çarpanı alçak pencerede taşar. Tablet olmayan pencerede içerik genişliği
 * okunur tavanla (640dp) sınırlanır.
 */

import { useMemo } from 'react';
import * as RN from 'react-native';
import { layout } from '../theme/tokens';

export interface ResponsiveLayout {
  width: number;
  height: number;
  isTablet: boolean;
  isLandscape: boolean;
  numColumns: number;
  contentMaxWidth: number;
  horizontalPadding: number;
  fontSizeMultiplier: number;
}

export function useResponsiveLayout(): ResponsiveLayout {
  let width = 390;
  let height = 844;

  // Hook kuralı: `useWindowDimensions` HER render'da ve KOŞULSUZ çağrılmalı.
  // Önceki sürüm bunu `if (typeof useDims === 'function')` içinde çağırıyordu;
  // koşul render'lar arasında değişirse React'in hook sırası bozulur ve
  // "Rendered fewer hooks than expected" ile çöker. Koşul artık yalnızca
  // hook-OLMAYAN yedek yolu (`Dimensions.get`) sarıyor, hook çağrısının
  // kendisi her zaman çalışıyor.
  try {
    const dims = RN.useWindowDimensions();
    if (dims && Number.isFinite(dims.width) && Number.isFinite(dims.height)) {
      width = dims.width;
      height = dims.height;
    }
  } catch {
    // `useWindowDimensions`'ın hiç var olmadığı kısmi mock'lu ortamlar için
    // hook dışı yedek.
    try {
      const dims = RN.Dimensions.get('window');
      if (dims && Number.isFinite(dims.width) && Number.isFinite(dims.height)) {
        width = dims.width;
        height = dims.height;
      }
    } catch {
      // Varsayılan telefon boyutları korunur.
    }
  }
  const minDimension = Math.min(width, height);
  const isLandscape = width > height;

  // Kısa kenarı 600dp ve üzeri tablet (Samsung Tab S7 FE kısa kenar 800dp)
  const isTablet = minDimension >= layout.tabletMinShortSide;
  const numColumns = isTablet ? 2 : 1;
  const contentMaxWidth = isTablet
    ? layout.tabletContentMaxWidth
    : Math.min(width, layout.readableContentMaxWidth);
  const horizontalPadding = isTablet ? 24 : 16;
  const fontSizeMultiplier = isTablet ? 1.15 : 1.0;

  return useMemo(
    () => ({
      width,
      height,
      isTablet,
      isLandscape,
      numColumns,
      contentMaxWidth,
      horizontalPadding,
      fontSizeMultiplier,
    }),
    [
      width,
      height,
      isTablet,
      isLandscape,
      numColumns,
      contentMaxWidth,
      horizontalPadding,
      fontSizeMultiplier,
    ]
  );
}
