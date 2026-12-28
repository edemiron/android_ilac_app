package com.ilachatirlatici

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Test

/** AlarmTexts (native alarm bildiriminin yazıları) — Android'siz JVM testi. */
class AlarmTextsTest {

    private val tr = AlarmTexts.forLanguage("tr")
    private val en = AlarmTexts.forLanguage("en")

    @Test
    fun dilBilinmiyorsaTurkce() {
        assertEquals(tr.taken, AlarmTexts.forLanguage(null).taken)
        assertEquals("✅ İlacı Aldım", tr.taken)
        assertEquals("⏱️ 10 Dk Ertele", tr.snooze)
    }

    @Test
    fun ingilizcedeTurkceYaziKalmaz() {
        val texts = listOf(
            en.taken, en.snooze, en.snoozeLimit, en.medicineFallback, en.dosageFallback,
            en.title(null, false), en.title(null, true), en.title("X", false), en.title("X", true),
            en.body(null), en.body("1 tablet")
        )
        texts.forEach { assertFalse(it, Regex("[çğıöşüÇĞİÖŞÜ]|Dk|Ertele").containsMatchIn(it)) }
    }

    @Test
    fun ilacAdiVeDozVarsaYazilir() {
        assertEquals("💊 İlaç Vakti: Parol", tr.title("Parol", false))
        assertEquals("⏰ Ertelenen İlaç: Parol", tr.title("Parol", true))
        assertEquals("💊 İlaç zamanı", tr.title(null, false))
        assertEquals("💊 Medicine time: Parol", en.title("Parol", false))
        assertEquals("1 tablet • Tap to open the reminder.", en.body("1 tablet"))
    }
}
