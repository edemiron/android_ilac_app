package com.ilachatirlatici

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import org.json.JSONArray
import java.text.SimpleDateFormat
import java.util.Locale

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
 * Erken alım: doz henüz çalmamışsa (örn. 10:00'da 23:58 dozu) JS ölü olsa da o
 * dozun native alarmı burada iptal edilir; yoksa alarm saatinde yine çalardı
 * (çift doz). Zinciri JS açılınca `ensureUpcomingAlarms` yeniden kurar.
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
        cancelEarlyTakenDoseAlarms(context, medicineId, reminderTimeId, scheduledTime)
        markTakenInWidgetCache(context, medicineId, reminderTimeId)
    }

    /**
     * Planlanan zamanı henüz gelmemiş dozun alarmlarını iptal eder. Geçmiş bir
     * satıra basıldıysa hiçbir şey iptal edilmez (kurulu alarmlar sonraki günlerindir).
     */
    private fun cancelEarlyTakenDoseAlarms(
        context: Context,
        medicineId: String,
        reminderTimeId: String,
        scheduledTime: String?
    ) {
        if (scheduledTime.isNullOrEmpty()) return
        try {
            val format = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.US).apply {
                isLenient = false
            }
            val scheduledMs = format.parse(scheduledTime)?.time ?: return
            if (scheduledMs <= System.currentTimeMillis()) return
            AlarmModule.cancelUpcomingDoseAlarms(context, medicineId, reminderTimeId, scheduledMs)
        } catch (e: Exception) {
            // Alarm iptali başarısız olsa da doz kaydı kuyrukta; JS açılınca zincir onarılır.
            Log.w(TAG, "Erken alım alarmı iptal edilemedi: ${e.message}")
        }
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
