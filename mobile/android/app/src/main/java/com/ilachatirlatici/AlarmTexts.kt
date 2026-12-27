package com.ilachatirlatici

import android.content.Context

/**
 * AlarmTexts — native alarm bildiriminin iki dildeki yazıları (saf mantık; JVM testi:
 * `AlarmTextsTest`). Dil, JS süreci ölüyken de bilinsin diye [AlarmLanguage] içinde saklanır.
 */
class AlarmTexts private constructor(private val turkish: Boolean) {

    val taken get() = if (turkish) "✅ İlacı Aldım" else "✅ Taken"
    val snooze get() = if (turkish) "⏱️ 10 Dk Ertele" else "⏱️ Snooze 10 min"
    val snoozeLimit get() =
        if (turkish) "Erteleme hakkı bitti. Lütfen ilacı alın veya atlayın."
        else "No snoozes left. Please take or skip the medicine."
    val medicineFallback get() = if (turkish) "İlaç Zamanı" else "Medicine time"
    val dosageFallback get() =
        if (turkish) "İlacınızı alma vakti geldi." else "It is time to take your medicine."
    private val openHint get() =
        if (turkish) "Hatırlatma ekranını açmak için dokunun." else "Tap to open the reminder."

    fun title(medicineName: String?, isSnooze: Boolean): String {
        val label = when {
            isSnooze && turkish -> "⏰ Ertelenen İlaç"
            isSnooze -> "⏰ Snoozed medicine"
            medicineName.isNullOrBlank() && turkish -> "💊 İlaç zamanı"
            turkish -> "💊 İlaç Vakti"
            else -> "💊 Medicine time"
        }
        return if (medicineName.isNullOrBlank()) label else "$label: $medicineName"
    }

    fun body(dosage: String?): String = if (dosage.isNullOrBlank()) openHint else "$dosage • $openHint"

    companion object {
        /** Bilinmeyen ya da henüz yazılmamış dil Türkçe sayılır (uygulamanın varsayılanı). */
        fun forLanguage(language: String?) = AlarmTexts(turkish = language != "en")

        fun of(context: Context) = forLanguage(AlarmLanguage.load(context))
    }
}

/** Uygulama dili; Device Protected alanda durur, açılıştan sonra PIN girilmeden de okunur. */
object AlarmLanguage {
    private const val PREFS_NAME = "alarm_language"
    private const val KEY = "language"

    private fun prefs(context: Context) =
        context.createDeviceProtectedStorageContext()
            .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun save(context: Context, language: String): Boolean =
        prefs(context).edit().putString(KEY, language).commit()

    fun load(context: Context): String? = prefs(context).getString(KEY, null)
}
