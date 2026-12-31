package com.ilachatirlatici

import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsDefaults
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsOverrides_RNOSS_Stable_Android
import com.facebook.react.internal.featureflags.ReactNativeFeatureFlagsProvider
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** FontScaleFeatureFlags: Android'siz JVM testi. */
class FontScaleFeatureFlagsTest {

    @Test
    fun yaziOlcegiYerlesimeYansir() {
        assertTrue(FontScaleFeatureFlags.enableFontScaleChangesUpdatingLayout())
    }

    @Test
    fun digerBayraklarReactNativeKararliSurumuyleAyni() {
        val stable = ReactNativeFeatureFlagsOverrides_RNOSS_Stable_Android(
            fabricEnabled = true,
            bridgelessEnabled = true,
            turboModulesEnabled = true
        )
        val flags = ReactNativeFeatureFlagsProvider::class.java.declaredMethods
            .filter { it.parameterCount == 0 && it.name != "enableFontScaleChangesUpdatingLayout" }

        assertTrue(flags.isNotEmpty())
        flags.forEach { assertEquals(it.name, it.invoke(stable), it.invoke(FontScaleFeatureFlags)) }
    }

    /** React Native 0.82 bayrağı kendisi açıyor; bu test kırılınca geçersiz kılma kaldırılmalı. */
    @Test
    fun gecersizKilmaHalaGerekli() {
        assertFalse(
            "React Native artık bayrağı kendisi açıyor: FontScaleFeatureFlags.kt, bu test ve " +
                "MainApplication'daki çağrı silinebilir.",
            ReactNativeFeatureFlagsDefaults().enableFontScaleChangesUpdatingLayout()
        )
    }
}
