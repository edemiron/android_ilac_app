package com.ilachatirlatici

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import android.widget.Toast
import org.json.JSONArray
import org.json.JSONObject

/**
 * WidgetTakenReceiver — Ana ekran widget'ındaki [Alındı] butonu
 *
 * Sorumluluk:
 * Widget satırındaki [Alındı] dokunuşunu, alarm bildirimindeki [İlacı Aldım]
 * butonuyla AYNI kalıcı kuyruğa (`AlarmModule.recordAlarmAction`) yazar. Dozu
 * JS kaydeder (`nativeAlarmActions.ts`): JS ayaktaysa hemen, değilse uygulamanın
 * bir sonraki açılışında. Ardından widget önbelleğinde satırı anında "alındı"
 * yapıp widget'ı yeniler.
 *
 * Erken alım YOK (tolerans SIFIR): yalnızca saati gelmiş/geçmiş dozlar kaydedilir.
 * Gelecekteki bir doza basış hiçbir şey kaydetmez ve alarma dokunmaz; yalnızca
 * widget yeniden çizilir ve kullanıcıya saatin gelmediği Toast ile bildirilir. Aksi halde o dozun alarm zinciri (native AlarmManager
 * yuvaları + notifee tam ekran tetiği) yerinde kalır, doz saatinde alarm çalar ve
 * "doz alındı mı" kontrolü kuyruk işlemeyle yarışarak çift doza yol açardı
 * (07:50'de 08:00 dozuna basış, JS ölüyken).
 *
 * Bayat önbellek (gün damgası bugün değil): kuyruğa YAZILMAZ; widget "Uygulamayı
 * açın" durumuna yeniden çizilir. İstisna: planlanan zamanı DÜN olan ve basıştan en
 * fazla 12 saat önce başlamış satır (gece yarısını aşan dozun geç basışı) kabul edilir.
 *
 * Karar mantığı Android bağımlılığı olmayan [WidgetTakeRules]'tadır (JVM birim testli).
 *
 * Güvenlik: manifestte `exported=false` ve intent-filter YOK; yalnızca
 * `MedicineWidgetProvider`'ın açık bileşen hedefli, değişmez (FLAG_IMMUTABLE)
 * PendingIntent'i bu alıcıya ulaşır. Harici uygulamalar doz kaydı
 * enjekte edemez.
 */
class WidgetTakenReceiver : BroadcastReceiver() {

    companion object {
        private const val TAG = "WidgetTakenReceiver"
        const val ACTION_WIDGET_TAKE = "com.ilachatirlatici.ACTION_WIDGET_TAKE"
        const val EXTRA_MEDICINE_ID = "medicine_id"
        const val EXTRA_REMINDER_TIME_ID = "reminder_time_id"
        const val EXTRA_SCHEDULED_TIME = "scheduled_time"
        private const val SOURCE_WIDGET = "widget"
    }

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != ACTION_WIDGET_TAKE) return

        val medicineId = intent.getStringExtra(EXTRA_MEDICINE_ID) ?: ""
        val reminderTimeId = intent.getStringExtra(EXTRA_REMINDER_TIME_ID) ?: ""
        if (medicineId.isEmpty() || reminderTimeId.isEmpty()) {
            Log.w(TAG, "medicineId/reminderTimeId yok, YOKSAYILDI")
            return
        }

        val prefs = context.getSharedPreferences(
            MedicineWidgetProvider.PREFS_NAME,
            Context.MODE_PRIVATE
        )
        val row = findRow(prefs, medicineId, reminderTimeId)
        // Eski sürüm önbelleğinde intent'te boş gelen planlanan zaman satırdan tamamlanır.
        val scheduledTime = intent.getStringExtra(EXTRA_SCHEDULED_TIME)?.takeIf { it.isNotEmpty() }
            ?: row?.optString("scheduledTime")?.takeIf { it.isNotEmpty() }
        val verdict = WidgetTakeRules.evaluate(
            cacheIsToday = MedicineWidgetProvider.isCacheFromToday(prefs),
            scheduledTime = scheduledTime,
            rowTime = row?.optString("time"),
            nowMs = System.currentTimeMillis()
        )
        if (verdict != WidgetTakeRules.Verdict.ACCEPT) {
            Log.w(TAG, "Dokunuş KAYDEDİLMEDİ: $verdict")
            // Sessiz yok sayma yerine dürüst geri bildirim (ilaç adı içermez).
            WidgetTakeRules.rejectionMessage(verdict, scheduledTime, row?.optString("time"))
                ?.let { showToast(context, it) }
            MedicineWidgetProvider().redrawWidgets(context)
            return
        }

        val queued = AlarmModule.recordAlarmAction(
            context, "take", medicineId, reminderTimeId, scheduledTime, SOURCE_WIDGET
        )
        if (!queued) {
            // Kuyruğa yazılamadıysa satırı "alındı" gösterme: doz kaydı hiç oluşmaz.
            Log.e(TAG, "Aksiyon kuyruğa yazılamadı, widget önbelleği değiştirilmedi")
            showToast(context, "Doz kaydedilemedi. Lütfen uygulamayı açın.")
            return
        }
        markTakenInWidgetCache(context, medicineId, reminderTimeId)
    }

    /** onReceive ana iş parçacığında çalışır; metin Toast'ı arka plandan da izinlidir. */
    private fun showToast(context: Context, message: String) {
        Toast.makeText(context.applicationContext, message, Toast.LENGTH_LONG).show()
    }

    /** Önbellekteki satır; yoksa veya okunamazsa null. */
    private fun findRow(
        prefs: android.content.SharedPreferences,
        medicineId: String,
        reminderTimeId: String
    ): JSONObject? = try {
        val medicines = JSONArray(
            prefs.getString(MedicineWidgetProvider.KEY_MEDICINES, "[]") ?: "[]"
        )
        (0 until medicines.length())
            .mapNotNull { medicines.optJSONObject(it) }
            .firstOrNull {
                it.optString("id") == medicineId &&
                    it.optString("reminderTimeId") == reminderTimeId
            }
    } catch (e: Exception) {
        null
    }

    /** Widget önbelleğinde satırı anında "alındı" yapar ve widget'ları yeniler. */
    private fun markTakenInWidgetCache(context: Context, medicineId: String, reminderTimeId: String) {
        try {
            val prefs = context.getSharedPreferences(
                MedicineWidgetProvider.PREFS_NAME,
                Context.MODE_PRIVATE
            )
            val medicines = JSONArray(
                prefs.getString(MedicineWidgetProvider.KEY_MEDICINES, "[]") ?: "[]"
            )
            var changed = false
            for (i in 0 until medicines.length()) {
                val medicine = medicines.optJSONObject(i) ?: continue
                if (medicine.optString("id") == medicineId &&
                    medicine.optString("reminderTimeId") == reminderTimeId
                ) {
                    medicine.put("isTaken", true)
                    medicine.put("isMissed", false)
                    changed = true
                }
            }
            if (changed) {
                // Gün damgası KORUNUR: bayat önbellek bu dokunuşla "bugün" sayılmasın.
                MedicineWidgetProvider().updateWidgetData(
                    context,
                    medicines.toString(),
                    prefs.getString(MedicineWidgetProvider.KEY_CACHE_DATE, "") ?: ""
                )
            }
        } catch (e: Exception) {
            Log.e(TAG, "Widget önbelleği güncellenemedi: ${e.message}", e)
        }
    }
}
