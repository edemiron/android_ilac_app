package com.ilachatirlatici

/**
 * TestAlarmPass — deneme alarmının kilit ekranı izni (saf mantık; JVM testi: `TestAlarmPassTest`).
 *
 * MainActivity dışarıya açıktır: tarayıcıdaki bir bağlantı da deneme kimlikleriyle alarm ekranı
 * isteyebilir. Bu yüzden deneme alarmı pencereyi ancak az önce gerçekten çaldıysa açar; izni
 * yalnız dışarıya kapalı [AlarmReceiver] verir.
 */
class TestAlarmPass {

    @Volatile
    private var rangAtMs: Long? = null

    fun grantIfTest(medicineId: String, reminderTimeId: String, nowMs: Long) {
        if (isTest(medicineId, reminderTimeId)) rangAtMs = nowMs
    }

    /** Bağlantıdan gelen kimlik alarm ekranı açabilir mi? Gerçek dozlar her zaman açar. */
    fun allows(medicineId: String, reminderTimeId: String, nowMs: Long): Boolean {
        if (!isTest(medicineId, reminderTimeId)) return true
        val rangAt = rangAtMs ?: return false
        return nowMs - rangAt in 0..VALID_MS
    }

    private fun isTest(medicineId: String, reminderTimeId: String) =
        medicineId == "test-medicine" || reminderTimeId == "test-reminder"

    companion object {
        const val VALID_MS = 60_000L

        /** AlarmReceiver yazar, MainActivity okur (aynı süreç). */
        val shared = TestAlarmPass()
    }
}
