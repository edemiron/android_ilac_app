package com.ilachatirlatici

import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsOverrides_RNOSS_Stable_Android
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsProvider

/**
 * React Native 0.81'in kararlı bayrakları, tek farkla: sistem yazı boyutu yerleşime yansır.
 *
 * Bayrak kapalıyken metin ölçü önbelleğinin anahtarında yazı ölçeği hep 1 kalıyor. Yazı boyutu
 * değişince Android etkinliği yeniden kuruyor ama süreç (ve önbellek) yaşıyor: metin yeni boyutta
 * çiziliyor, kutusu eski boyutta kalıyor ve yazı kırpılıyor ("Aldım" yerine "Ald").
 *
 * React Native 0.82'den itibaren bayrak varsayılan olarak açık; yükseltmede bu dosya silinir
 * (`FontScaleFeatureFlagsTest` hatırlatır).
 */
internal object FontScaleFeatureFlags :
  ReactNativeFeatureFlagsProvider by ReactNativeFeatureFlagsOverrides_RNOSS_Stable_Android(
    fabricEnabled = true,
    bridgelessEnabled = true,
    turboModulesEnabled = true
  ) {
  override fun enableFontScaleChangesUpdatingLayout(): Boolean = true
}
