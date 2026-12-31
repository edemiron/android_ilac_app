package com.ilachatirlatici

import android.content.Context
import com.facebook.react.ReactApplication

/**
 * Saat dilimi değişince JS motorunun (Hermes) önbelleğindeki eski dilimi siler.
 *
 * Hermes değişikliği kendisi fark etmez, bildirmeyi React Native'e bırakır; React Native 0.81
 * bildirmiyor. Süreç açık kaldıkça JS `Date` eski dilimle hesap yapıyor, doz alarmları eski
 * dilimin saatine kuruluyordu. React Native bunu üstlenince
 * (https://github.com/react/react-native/issues/59129) bu dosya ve `jni` klasörü silinmeli.
 */
object HermesTimezone {
    /**
     * Çalışan motor yoksa iş de yok: yeni açılan motor doğru dilimle başlar. JS kuyruğuna
     * girdiği için, bundan sonra başlatılan görevler yeni dilimi görür.
     */
    fun reset(context: Context) {
        val reactContext =
            (context.applicationContext as? ReactApplication)?.reactHost?.currentReactContext
        if (reactContext?.hasActiveReactInstance() != true) return

        reactContext.runOnJSQueueThread {
            val runtime = reactContext.javaScriptContextHolder
            if (runtime != null) {
                synchronized(runtime) { if (runtime.get() != 0L) resetCache(runtime.get()) }
            }
        }
    }

    private external fun resetCache(runtimePointer: Long)
}
