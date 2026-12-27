package com.ilachatirlatici

import com.ilachatirlatici.LockScreenWindowRules.Reason
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/** LockScreenWindowRules (kilit ekranı penceresini kim açabilir) — Android'siz JVM testi. */
class LockScreenWindowRulesTest {

    private val dose = mapOf(
        "medicineId" to "ilac-1",
        "reminderTimeId" to "hatirlatma-1",
        "scheduledTime" to "2026-12-24T09:00:00.000Z",
        "fullScreenAlarm" to "true"
    )

    @Test
    fun anaVeYedekDozAlarmiAcar() {
        assertEquals(Reason.DOSE_ALARM, LockScreenWindowRules.forNotification(dose))
    }

    @Test
    fun ertelenmisDozAcar() {
        val snooze = dose + mapOf("isSnooze" to "true", "snoozeId" to "s1")
        assertEquals(Reason.DOSE_ALARM, LockScreenWindowRules.forNotification(snooze))
    }

    /** Gece Modu yinelemesi tam ekran açılmaz (`false`) ama dokununca yine doz ekranı gelir. */
    @Test
    fun geceYinelemesiAcar() {
        val night = dose + mapOf("fullScreenAlarm" to "false", "quietHoursActive" to "true")
        assertEquals(Reason.DOSE_ALARM, LockScreenWindowRules.forNotification(night))
    }

    /** Bakıcı bildirimi HASTANIN ilaç ve hatırlatma kimliğini taşır; kimlik tek başına yetmez. */
    @Test
    fun bakiciIlacSaatiAcmaz() {
        val watch = mapOf(
            "type" to "caregiver_watch_dose",
            "patientId" to "hasta-1",
            "medicineId" to "ilac-1",
            "reminderTimeId" to "hatirlatma-1"
        )
        assertNull(LockScreenWindowRules.forNotification(watch))
    }

    /** Canlı doz ve uzaktan hatırlatma bildirimleri `data` taşımaz. */
    @Test
    fun verisizBildirimAcmaz() {
        assertNull(LockScreenWindowRules.forNotification(emptyMap()))
    }

    @Test
    fun sonKullanmaHatirlatmasiAcmaz() {
        val expiry = mapOf("medicineId" to "ilac-1", "type" to "expiry_reminder")
        assertNull(LockScreenWindowRules.forNotification(expiry))
    }

    @Test
    fun kimligiBosDozAcmaz() {
        assertNull(LockScreenWindowRules.forNotification(dose + ("reminderTimeId" to " ")))
    }

    @Test
    fun yalnizAcilCagriSosSayilir() {
        val sos = mapOf("type" to "emergency_sos", "patientId" to "hasta-1", "isEmergency" to "true")
        assertEquals(Reason.SOS, LockScreenWindowRules.forNotification(sos))
        assertNull(LockScreenWindowRules.forNotification(sos + ("isEmergency" to "false")))
    }

    @Test
    fun alarmBaglantisiKimliksizAcmaz() {
        assertEquals(Reason.DOSE_ALARM, LockScreenWindowRules.forAlarmLink("ilac-1", "hatirlatma-1"))
        assertNull(LockScreenWindowRules.forAlarmLink(null, null))
        assertNull(LockScreenWindowRules.forAlarmLink("ilac-1", ""))
    }
}
