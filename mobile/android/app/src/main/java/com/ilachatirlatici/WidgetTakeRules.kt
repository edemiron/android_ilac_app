package com.ilachatirlatici

import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

/**
 * WidgetTakeRules — Widget [Alındı] dokunuşunun kabul kuralı (saf mantık).
 *
 * Android bağımlılığı YOK: JVM birim testiyle (`WidgetTakeRulesTest`) doğrulanır.
 * [WidgetTakenReceiver] yalnızca bu kararı uygular.
 *
 * Kurallar (JS karşılığı: `nativeAlarmActions.ts` `resolveItemScheduledTime`):
 *  - Tolerans SIFIR: yalnızca saati gelmiş/geçmiş (`scheduledMs <= nowMs`) doz kabul edilir.
 *    Erken basış kuyruğa yazılsa bile hiçbir alarm iptal edilmediği için doz saatinde
 *    alarm yine çalardı (çift doz). Tam saatinde basış kabul, 1 sn erken ret.
 *  - Bayat önbellek (gün damgası bugün değil): yalnızca planlanan zamanı DÜN olan ve
 *    basıştan en fazla [LATE_PRESS_WINDOW_MS] önce başlamış satır kabul edilir
 *    (gece yarısını aşan dozun geç basışı: 23:58 satırına 00:03'te basış).
 *  - Planlanan zaman boşsa/çözülemezse (eski sürüm önbelleği) satırın "HH:mm"
 *    alanından BUGÜNÜN zamanı türetilir ve aynı erken kontrol uygulanır; o da yoksa
 *    dokunuş etkisiz sayılır.
 */
object WidgetTakeRules {

    /** Gece yarısını aşan dozun geç basışı için pencere. JS `LATE_PRESS_WINDOW_MS` ile aynı. */
    const val LATE_PRESS_WINDOW_MS = 12 * 60 * 60 * 1000L

    enum class Verdict {
        /** Kuyruğa yaz ve satırı "alındı" yap. */
        ACCEPT,

        /** Önbellek başka güne ait ve satır geç basış penceresinde değil. */
        REJECT_STALE,

        /** Doz saati henüz gelmedi. */
        REJECT_EARLY,

        /** Planlanan zaman ne açık metinden ne "HH:mm"den türetilebildi. */
        REJECT_UNKNOWN_TIME,
    }

    private const val DATE_TIME_PATTERN = "yyyy-MM-dd'T'HH:mm:ss"
    private const val DATE_PATTERN = "yyyy-MM-dd"
    private val HH_MM = Regex("^(\\d{1,2}):(\\d{2})$")

    /**
     * @param cacheIsToday widget önbelleğinin gün damgası bugün mü
     * @param scheduledTime satırın yerel `yyyy-MM-ddTHH:mm:ss` planlanan zamanı (boş olabilir)
     * @param rowTime satırın "HH:mm" alanı (planlanan zaman yoksa geri dönüş)
     */
    @JvmStatic
    fun evaluate(
        cacheIsToday: Boolean,
        scheduledTime: String?,
        rowTime: String?,
        nowMs: Long
    ): Verdict {
        val explicitMs = parseScheduledMs(scheduledTime)

        if (!cacheIsToday) {
            val isRecentYesterday = explicitMs != null &&
                dateKey(explicitMs) == yesterdayKey(nowMs) &&
                nowMs - explicitMs in 0..LATE_PRESS_WINDOW_MS
            return if (isRecentYesterday) Verdict.ACCEPT else Verdict.REJECT_STALE
        }

        val scheduledMs = explicitMs ?: todayAt(rowTime, nowMs)
            ?: return Verdict.REJECT_UNKNOWN_TIME
        return if (scheduledMs > nowMs) Verdict.REJECT_EARLY else Verdict.ACCEPT
    }

    private fun parseScheduledMs(scheduledTime: String?): Long? {
        if (scheduledTime.isNullOrEmpty()) return null
        return try {
            SimpleDateFormat(DATE_TIME_PATTERN, Locale.US).apply { isLenient = false }
                .parse(scheduledTime)?.time
        } catch (e: Exception) {
            null
        }
    }

    /** `nowMs` gününün "HH:mm" saati; çözülemezse null. */
    private fun todayAt(rowTime: String?, nowMs: Long): Long? {
        val match = rowTime?.let { HH_MM.matchEntire(it.trim()) } ?: return null
        val hour = match.groupValues[1].toInt()
        val minute = match.groupValues[2].toInt()
        if (hour > 23 || minute > 59) return null
        return Calendar.getInstance().apply {
            timeInMillis = nowMs
            set(Calendar.HOUR_OF_DAY, hour)
            set(Calendar.MINUTE, minute)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }.timeInMillis
    }

    private fun dateKey(ms: Long): String =
        SimpleDateFormat(DATE_PATTERN, Locale.US).format(ms)

    private fun yesterdayKey(nowMs: Long): String {
        val yesterday = Calendar.getInstance().apply {
            timeInMillis = nowMs
            add(Calendar.DAY_OF_MONTH, -1)
        }
        return dateKey(yesterday.timeInMillis)
    }
}
