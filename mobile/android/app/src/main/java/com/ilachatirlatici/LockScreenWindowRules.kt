package com.ilachatirlatici

/**
 * LockScreenWindowRules — MainActivity'yi açan intent kilit ekranının ÜSTÜNDE gösterilebilir mi
 * (saf mantık; JVM testi: `LockScreenWindowRulesTest`).
 *
 * Notifee, dokunulan HER bildirimin intent'ine `notification` ek verisini koyar; bu yüzden ek
 * verinin varlığı alarm demek değildir. İlaç kimliği de yetmez: bakıcı bildirimi hastanın
 * kimliklerini taşır. Pencereyi yalnız kapanınca bırakan bir ekranı olan bildirim açabilir:
 * doz → AlarmScreen, SOS → CaregiverFullScreenAlertModal.
 */
object LockScreenWindowRules {

    enum class Reason { DOSE_ALARM, SOS }

    /**
     * Her doz bildiriminin (ana, erteleme, yedek, gece yinelemesi) taşıdığı işaret. Değeri
     * tam ekran açılıp açılmayacağını söyler; `false` da olsa bildirim bir dozdur.
     */
    private const val DOSE_MARKER = "fullScreenAlarm"

    /** Notifee bildiriminin `data` alanlarına göre karar; `null` = pencere açılmaz. */
    fun forNotification(data: Map<String, String>): Reason? = when {
        data["isEmergency"] == "true" -> Reason.SOS
        data.containsKey(DOSE_MARKER) ->
            forAlarmLink(data["medicineId"], data["reminderTimeId"])
        else -> null
    }

    /** `ilachatirlatici://alarm` bağlantısı: kimliksizse açılacak alarm ekranı yoktur. */
    fun forAlarmLink(medicineId: String?, reminderTimeId: String?): Reason? =
        if (medicineId.isNullOrBlank() || reminderTimeId.isNullOrBlank()) null else Reason.DOSE_ALARM
}
