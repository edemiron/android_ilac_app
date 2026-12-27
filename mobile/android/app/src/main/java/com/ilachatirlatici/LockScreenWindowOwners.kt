package com.ilachatirlatici

/**
 * LockScreenWindowOwners — kilit ekranının üstündeki pencereyi şu an kim açık tutuyor
 * (saf mantık; JVM testi: `LockScreenWindowOwnersTest`).
 *
 * Aynı dakikada iki doz çalabilir: biri geri çevrilirse (kayıtlı doz, silinmiş ilaç) pencere
 * diğeri için açık kalmalıdır. Bu yüzden tek bir "açık" bayrağı yetmez.
 */
class LockScreenWindowOwners {

    private val doses = mutableSetOf<Pair<String, String>>()
    private var sos = false

    @get:Synchronized
    val isOpen: Boolean get() = sos || doses.isNotEmpty()

    @Synchronized
    fun openForDose(medicineId: String, reminderTimeId: String) {
        doses.add(medicineId to reminderTimeId)
    }

    @Synchronized
    fun openForSos() {
        sos = true
    }

    /** SOS bitti. true = pencereyi tutan kalmadı, bırakılmalı. */
    @Synchronized
    fun endSos(): Boolean {
        val wasOpen = isOpen
        sos = false
        return wasOpen && !isOpen
    }

    /** Doz geri çevrildi. true = pencereyi yalnız o doz tutuyordu, bırakılmalı. */
    @Synchronized
    fun rejectDose(medicineId: String, reminderTimeId: String): Boolean =
        doses.remove(medicineId to reminderTimeId) && !isOpen

    /**
     * Alarm ekranı kapandı: bütün dozlar bırakır. SOS penceresi görünüyorsa ([sosVisible]) ya da
     * açılmak üzereyse pencere SOS'a kalır. true = pencereyi tutan kalmadı, bırakılmalı.
     */
    @Synchronized
    fun closeDoses(sosVisible: Boolean): Boolean {
        doses.clear()
        if (sosVisible) sos = true
        return !isOpen
    }
}
