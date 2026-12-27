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
        assertTrue(owners.endSos())
        assertFalse(owners.isOpen)
    }

    @Test
    fun sosKapanincaCalanDozunPenceresiDusmez() {
        owners.openForDose("a", "1")
        owners.openForSos()
        assertFalse(owners.endSos())
        assertTrue(owners.isOpen)
    }

    @Test
    fun pencereKapaliykenBirakilacakBirSeyYok() {
        assertFalse(owners.endSos())
        assertFalse(owners.rejectDose("a", "1"))
    }

    @Test
    fun alarmEkraniKapanincaButunDozlarBirakir() {
        owners.openForDose("a", "1")
        owners.openForDose("b", "1")
        assertTrue(owners.closeDoses(sosVisible = false))
        assertFalse(owners.isOpen)
    }

    @Test
    fun alarmEkraniKapanincaTutanYoksaDaBayraklarBirakilir() {
        assertTrue(owners.closeDoses(sosVisible = false))
    }

    @Test
    fun alarmEkraniKapanincaAcikSosPencereyiTutar() {
        owners.openForSos()
        owners.openForDose("a", "1")
        assertFalse(owners.closeDoses(sosVisible = true))
        assertTrue(owners.isOpen)
        assertTrue(owners.endSos())
    }

    @Test
    fun alarmEkraniKapanincaAcilmakUzereOlanSosPencereyiTutar() {
        owners.openForSos()
        owners.openForDose("a", "1")
        assertFalse(owners.closeDoses(sosVisible = false))
        assertTrue(owners.isOpen)
    }

    @Test
    fun pencereyiDozAcmisOlsaDaGorunenSosDevralir() {
        owners.openForDose("a", "1")
        assertFalse(owners.closeDoses(sosVisible = true))
        assertTrue(owners.endSos())
        assertFalse(owners.isOpen)
    }

    @Test
    fun dozdanOnceKapananSosSonraCevrilenDozunPenceresiniAcikBirakmaz() {
        owners.openForSos()
        owners.openForDose("a", "1")
        assertFalse(owners.endSos())
        assertTrue(owners.rejectDose("a", "1"))
        assertFalse(owners.isOpen)
    }
}
