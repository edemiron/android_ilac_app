package com.ilachatirlatici

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import org.json.JSONArray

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
        val scheduledTime = intent.getStringExtra(EXTRA_SCHEDULED_TIME)

        val queued = AlarmModule.recordAlarmAction(
            context, "take", medicineId, reminderTimeId, scheduledTime, SOURCE_WIDGET
        )
        if (!queued) {
            // Kuyruğa yazılamadıysa satırı "alındı" gösterme: doz kaydı hiç oluşmaz.
            Log.e(TAG, "Aksiyon kuyruğa yazılamadı, widget önbelleği değiştirilmedi")
            return
        }
        markTakenInWidgetCache(context, medicineId, reminderTimeId)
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
                MedicineWidgetProvider().updateWidgetData(context, medicines.toString())
            }
        } catch (e: Exception) {
            Log.e(TAG, "Widget önbelleği güncellenemedi: ${e.message}", e)
        }
    }
}
