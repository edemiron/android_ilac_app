package com.ilachatirlatici

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/** LockScreenWindowOwners (kilit ekranı penceresini kim tutuyor) — Android'siz JVM testi. */
class LockScreenWindowOwnersTest {

    private val owners = LockScreenWindowOwners()

    @Test
    fun geriCevrilenTekDozPencereyiBirakir() {
        owners.openForDose("a", "1")
        assertTrue(owners.rejectDose("a", "1"))
        assertFalse(owners.isOpen)
    }

    @Test
    fun digerDozCalarkenPencereAcikKalir() {
        owners.openForDose("a", "1")
        owners.openForDose("b", "1")
        assertFalse(owners.rejectDose("a", "1"))
        assertTrue(owners.isOpen)
        assertTrue(owners.rejectDose("b", "1"))
    }

    @Test
    fun pencereyiAcmamisDozBaskasininPenceresiniBirakmaz() {
        owners.openForDose("b", "1")
        assertFalse(owners.rejectDose("a", "1"))
        assertFalse(owners.rejectDose("b", "2"))
        assertTrue(owners.isOpen)
    }

    @Test
    fun acikSosVarkenGeriCevrilenDozPencereyiBirakmaz() {
        owners.openForSos()
        owners.openForDose("a", "1")
        assertFalse(owners.rejectDose("a", "1"))
        assertTrue(owners.isSosOnly)
        assertTrue(owners.endSos())
        assertFalse(owners.isOpen)
    }

    @Test
    fun sosKapanincaCalanDozunPenceresiDusmez() {
        owners.openForDose("a", "1")
        owners.openForSos()
        assertFalse(owners.isSosOnly)
        assertFalse(owners.endSos())
        assertTrue(owners.isOpen)
    }

    @Test
    fun pencereKapaliykenBirakilacakBirSeyYok() {
        assertFalse(owners.endSos())
        assertFalse(owners.rejectDose("a", "1"))
    }

    @Test
    fun alarmEkraniKapanincaHerkesBirakir() {
        owners.openForDose("a", "1")
        owners.openForSos()
        owners.clear()
        assertFalse(owners.isOpen)
    }
}
