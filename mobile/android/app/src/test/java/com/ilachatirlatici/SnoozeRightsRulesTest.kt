package com.ilachatirlatici

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.util.Calendar

/** SnoozeRightsRules (native erteleme sınırı) — Android'siz JVM testi. */
class SnoozeRightsRulesTest {

    private fun ms(day: Int, hour: Int, minute: Int): Long =
        Calendar.getInstance().apply {
            clear()
            set(2026, Calendar.DECEMBER, day, hour, minute, 0)
        }.timeInMillis

    private fun can(
        used: Int = 0,
        pending: List<Long> = emptyList(),
        time: String? = "23:59",
        max: Int = 3,
        nowMs: Long = ms(29, 0, 10)
    ) = SnoozeRightsRules.canSnooze(max, time, mapOf("2026-12-28" to used), pending, nowMs)

    @Test
    fun hakVarkenIzin_bitinceRet() {
        assertTrue(can(used = 2))
        assertFalse(can(used = 3))
    }

    @Test
    fun jsinHenuzSaymadigiBasislarHaktanDuser() {
        val pending = listOf(ms(29, 0, 0), ms(29, 0, 5))
        assertTrue(can(used = 0, pending = pending))
        assertFalse(can(used = 1, pending = pending))
    }

    @Test
    fun yeniGununDozuHaklariBastanBaslatir() {
        val dunku = listOf(ms(28, 23, 59), ms(29, 0, 5), ms(29, 0, 9))
        assertTrue(can(used = 3, pending = dunku, nowMs = ms(29, 23, 59)))
    }

    @Test
    fun bilinmeyenHatirlatmaVeSinirdaIzin() {
        assertTrue(can(used = 9, time = null))
        assertTrue(can(used = 9, time = "bozuk"))
        assertTrue(can(used = 9, max = 0))
    }

    @Test
    fun dozGunu_geceYarisiniAsanCalmaOncekiGunundur() {
        assertEquals("2026-12-28", SnoozeRightsRules.doseDay("23:59", ms(29, 0, 10)))
        assertEquals("2026-12-29", SnoozeRightsRules.doseDay("08:00", ms(29, 8, 20)))
        assertNull(SnoozeRightsRules.doseDay("25:00", ms(29, 8, 20)))
    }
}
