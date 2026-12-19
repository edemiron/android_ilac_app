package com.ilachatirlatici

import com.ilachatirlatici.WidgetTakeRules.Verdict
import org.junit.Assert.assertEquals
import org.junit.Test
import java.util.Calendar

/**
 * WidgetTakeRules (widget [Alındı] kabul kuralı) — Android'siz JVM testi.
 * Zamanlar yerel saat dilimiyle kurulur; kural da yerel zamanla çalışır.
 */
class WidgetTakeRulesTest {

    private fun ms(day: Int, hour: Int, minute: Int, second: Int = 0): Long =
        Calendar.getInstance().apply {
            clear()
            set(2026, Calendar.NOVEMBER, day, hour, minute, second)
        }.timeInMillis

    private fun text(day: Int, hour: Int, minute: Int): String =
        "2026-11-%02dT%02d:%02d:00".format(day, hour, minute)

    private fun eval(
        cacheIsToday: Boolean = true,
        scheduledTime: String? = null,
        rowTime: String? = null,
        nowMs: Long
    ) = WidgetTakeRules.evaluate(cacheIsToday, scheduledTime, rowTime, nowMs)

    // --- Tolerans SIFIR ---

    @Test
    fun tamSaatindeKabul() {
        assertEquals(Verdict.ACCEPT, eval(scheduledTime = text(12, 8, 0), nowMs = ms(12, 8, 0)))
    }

    @Test
    fun birSaniyeErkenRed() {
        assertEquals(Verdict.REJECT_EARLY, eval(scheduledTime = text(12, 8, 0), nowMs = ms(12, 7, 59, 59)))
    }

    @Test
    fun saatiGecmisKabul() {
        assertEquals(Verdict.ACCEPT, eval(scheduledTime = text(12, 8, 0), nowMs = ms(12, 8, 0, 1)))
    }

    @Test
    fun onDakikaErkenRed_eskiToleransYok() {
        assertEquals(Verdict.REJECT_EARLY, eval(scheduledTime = text(12, 8, 0), nowMs = ms(12, 7, 50)))
        assertEquals(Verdict.REJECT_EARLY, eval(scheduledTime = text(12, 8, 0), nowMs = ms(12, 7, 45)))
    }

    // --- Planlanan zaman boş: satırın "time" alanından türet ---

    @Test
    fun scheduledTimeBosken_timeAlanindanErkenRed() {
        assertEquals(Verdict.REJECT_EARLY, eval(scheduledTime = "", rowTime = "08:00", nowMs = ms(12, 7, 50)))
        assertEquals(Verdict.REJECT_EARLY, eval(scheduledTime = null, rowTime = "08:00", nowMs = ms(12, 7, 59, 59)))
    }

    @Test
    fun scheduledTimeBosken_timeAlanindanTamSaatteKabul() {
        assertEquals(Verdict.ACCEPT, eval(scheduledTime = "", rowTime = "08:00", nowMs = ms(12, 8, 0)))
        assertEquals(Verdict.ACCEPT, eval(scheduledTime = null, rowTime = "8:05", nowMs = ms(12, 9, 0)))
    }

    @Test
    fun bozukScheduledTime_timeAlanindanTurer() {
        assertEquals(Verdict.REJECT_EARLY, eval(scheduledTime = "dun-gece", rowTime = "08:00", nowMs = ms(12, 7, 0)))
    }

    @Test
    fun ikisiDeYoksaEtkisiz() {
        assertEquals(Verdict.REJECT_UNKNOWN_TIME, eval(scheduledTime = "", rowTime = "", nowMs = ms(12, 8, 0)))
        assertEquals(Verdict.REJECT_UNKNOWN_TIME, eval(scheduledTime = null, rowTime = null, nowMs = ms(12, 8, 0)))
        assertEquals(Verdict.REJECT_UNKNOWN_TIME, eval(scheduledTime = "", rowTime = "25:99", nowMs = ms(12, 8, 0)))
        assertEquals(Verdict.REJECT_UNKNOWN_TIME, eval(scheduledTime = "", rowTime = "sabah", nowMs = ms(12, 8, 0)))
    }

    // --- Bayat önbellek ---

    @Test
    fun bayatOnbellek_geceYarisiniAsanDozunGecBasisiKabul() {
        // 23:58 dozu, 00:03'te basış.
        assertEquals(Verdict.ACCEPT, eval(cacheIsToday = false, scheduledTime = text(12, 23, 58), nowMs = ms(13, 0, 3)))
    }

    @Test
    fun bayatOnbellek_oniki_saatSinirinda() {
        assertEquals(Verdict.ACCEPT, eval(cacheIsToday = false, scheduledTime = text(11, 23, 58), nowMs = ms(12, 11, 58)))
        assertEquals(Verdict.REJECT_STALE, eval(cacheIsToday = false, scheduledTime = text(11, 23, 58), nowMs = ms(12, 11, 58, 1)))
    }

    @Test
    fun bayatOnbellek_dunDegilseRed() {
        // Günlerce bayat, bugünün satırı, gelecek gün, boş.
        assertEquals(Verdict.REJECT_STALE, eval(cacheIsToday = false, scheduledTime = text(5, 23, 58), nowMs = ms(13, 0, 3)))
        assertEquals(Verdict.REJECT_STALE, eval(cacheIsToday = false, scheduledTime = text(13, 8, 0), nowMs = ms(13, 9, 0)))
        assertEquals(Verdict.REJECT_STALE, eval(cacheIsToday = false, scheduledTime = text(14, 8, 0), nowMs = ms(13, 9, 0)))
        assertEquals(Verdict.REJECT_STALE, eval(cacheIsToday = false, scheduledTime = "", rowTime = "08:00", nowMs = ms(13, 9, 0)))
    }

    @Test
    fun bayatOnbellek_aySiniriYarin() {
        val now = Calendar.getInstance().apply {
            clear(); set(2026, Calendar.DECEMBER, 1, 0, 3, 0)
        }.timeInMillis
        assertEquals(Verdict.ACCEPT, eval(cacheIsToday = false, scheduledTime = "2026-11-30T23:58:00", nowMs = now))
    }
}
