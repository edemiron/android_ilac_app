package com.ilachatirlatici

import java.util.Calendar

/**
 * SnoozeRightsRules — "bu doz bir kez daha ertelenebilir mi?" (saf mantık; JVM testi:
 * `SnoozeRightsRulesTest`). Android tarafı: [SnoozeRights].
 *
 * Kullanılan hak = JS'in saydığı + kuyrukta bekleyen, JS'in henüz saymadığı basışlar.
 * Hatırlatma ya da sınır bilinmiyorsa (test alarmı, uygulama henüz açılmamış) ertelemeye
 * İZİN verilir: yanlış bir ret, kullanıcının elinden çalışan düğmeyi alırdı.
 */
object SnoozeRightsRules {

    fun canSnooze(
        max: Int,
        time: String?,
        usedByDay: Map<String, Int>,
        pendingPresses: List<Long>,
        nowMs: Long
    ): Boolean {
        if (max <= 0) return true
        val day = doseDay(time, nowMs) ?: return true
        val pending = pendingPresses.count { doseDay(time, it) == day }
        return (usedByDay[day] ?: 0) + pending < max
    }

    /**
     * Verilen anda çalan/basılan dozun günü (yerel `yyyy-MM-dd`). JS karşılığı:
     * `resolveActionScheduledTime`; 23:58 dozuna 00:03'te basış önceki güne aittir.
     */
    fun doseDay(time: String?, atMs: Long): String? {
        val parts = time?.split(":") ?: return null
        val hour = parts.getOrNull(0)?.toIntOrNull()?.takeIf { it in 0..23 } ?: return null
        val minute = parts.getOrNull(1)?.toIntOrNull()?.takeIf { it in 0..59 } ?: return null
        val dose = Calendar.getInstance().apply {
            timeInMillis = atMs
            set(Calendar.HOUR_OF_DAY, hour)
            set(Calendar.MINUTE, minute)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        if (dose.timeInMillis - atMs > WidgetTakeRules.LATE_PRESS_WINDOW_MS) {
            dose.add(Calendar.DAY_OF_MONTH, -1)
        }
        return String.format(
            java.util.Locale.US,
            "%04d-%02d-%02d",
            dose.get(Calendar.YEAR),
            dose.get(Calendar.MONTH) + 1,
            dose.get(Calendar.DAY_OF_MONTH)
        )
    }
}
