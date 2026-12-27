package com.ilachatirlatici

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** TestAlarmPass (deneme alarmının kilit ekranı izni) — Android'siz JVM testi. */
class TestAlarmPassTest {

    private val pass = TestAlarmPass()

    @Test
    fun calmamisDenemeAlarmiReddedilir() {
        assertFalse(pass.allows("test-medicine", "test-reminder", 1_000L))
        assertFalse(pass.allows("test-medicine", "r1", 1_000L))
        assertFalse(pass.allows("m1", "test-reminder", 1_000L))
    }

    @Test
    fun azOnceCalanDenemeAlarmiAcilir() {
        pass.grantIfTest("test-medicine", "test-reminder", 1_000L)
        assertTrue(pass.allows("test-medicine", "test-reminder", 1_000L))
        assertTrue(pass.allows("test-medicine", "test-reminder", 1_000L + TestAlarmPass.VALID_MS))
    }

    @Test
    fun izinSuresiDolunca() {
        pass.grantIfTest("test-medicine", "test-reminder", 1_000L)
        assertFalse(pass.allows("test-medicine", "test-reminder", 1_001L + TestAlarmPass.VALID_MS))
        assertFalse(pass.allows("test-medicine", "test-reminder", 999L))
    }

    @Test
    fun gercekDozIzinIstemezVeIzinVermez() {
        pass.grantIfTest("m1", "r1", 1_000L)
        assertTrue(pass.allows("m1", "r1", 1_000L))
        assertFalse(pass.allows("test-medicine", "test-reminder", 1_000L))
    }
}
