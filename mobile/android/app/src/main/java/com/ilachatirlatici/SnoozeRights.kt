package com.ilachatirlatici

import android.content.Context
import android.content.SharedPreferences
import android.os.Build
import android.util.Log
import org.json.JSONObject

/**
 * SnoozeRights — native "10 Dk Ertele" düğmesinin erteleme sınırı. Karar: [SnoozeRightsRules].
 *
 * Alarm, JS süreci ölüyken de çalıp ertelenebildiği için sayaç oradan sorulamaz. JS
 * (`utils/notifications/snoozeRights.ts`) her değişiklikte şu özeti yazar:
 * `{"max":3,"reminders":{"<reminderTimeId>":{"time":"23:59","used":{"2026-12-28":2}}}}`.
 *
 * Device Protected alanda durur: telefon yeniden başlayıp PIN girilmeden çalan alarm da okur.
 */
object SnoozeRights {
    private const val TAG = "SnoozeRights"
    private const val PREFS_NAME = "snooze_rights"
    private const val KEY = "rights"
    const val LIMIT_MESSAGE = "Erteleme hakkı bitti. Lütfen ilacı alın veya atlayın."

    private fun prefs(context: Context): SharedPreferences {
        val storage = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            context.createDeviceProtectedStorageContext()
        } else {
            context
        }
        return storage.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    }

    fun save(context: Context, json: String): Boolean =
        prefs(context).edit().putString(KEY, JSONObject(json).toString()).commit()

    fun canSnooze(context: Context, reminderTimeId: String): Boolean {
        return try {
            val root = JSONObject(prefs(context).getString(KEY, null) ?: return true)
            val reminder = root.optJSONObject("reminders")?.optJSONObject(reminderTimeId) ?: return true
            val usedJson = reminder.optJSONObject("used") ?: JSONObject()
            SnoozeRightsRules.canSnooze(
                max = root.optInt("max"),
                time = reminder.optString("time"),
                usedByDay = usedJson.keys().asSequence().associateWith { usedJson.optInt(it) },
                pendingPresses = AlarmModule.pendingSnoozePresses(context, reminderTimeId),
                nowMs = System.currentTimeMillis()
            )
        } catch (e: Exception) {
            Log.w(TAG, "Erteleme hakki okunamadi, ertelemeye izin veriliyor", e)
            true
        }
    }
}
