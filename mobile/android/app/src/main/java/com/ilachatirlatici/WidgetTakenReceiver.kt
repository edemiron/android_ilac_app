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
 * Erken alım YOK: yalnızca saati gelmiş/geçmiş (en fazla [EARLY_TAKE_TOLERANCE_MS]
 * erken) dozlar kaydedilir. Gelecekteki bir doza basış hiçbir şey kaydetmez ve
 * alarma dokunmaz; yalnızca widget yeniden çizilir. Aksi halde o dozun alarm
 * zinciri (native AlarmManager yuvaları + notifee tam ekran tetiği) yerinde kalır,
 * doz saatinde alarm çalar ve "doz alındı mı" kontrolü kuyruk işlemeyle yarışarak
 * çift doza yol açabilirdi.
 *
 * Bayat önbellek (gün damgası bugün değil): kuyruğa YAZILMAZ; widget "Uygulamayı
 * açın" durumuna yeniden çizilir. Dünkü satıra basış yanlış güne yazılırdı.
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

        /**
         * Doz saatinden en fazla bu kadar ÖNCE basılan [Alındı] kabul edilir.
         * JS tarafındaki `EARLY_TAKE_TOLERANCE_MS` (nativeAlarmActions.ts) ile aynı olmalı.
         */
        const val EARLY_TAKE_TOLERANCE_MS = 15 * 60 * 1000L

        /**
         * Planlanan zaman, basış anından tolerans fazla ileride mi? Zaman yoksa ya da
         * çözülemezse false: karar JS'e kalır (`resolveItemScheduledTime` aynı toleransı uygular).
         */
        @JvmStatic
        fun isTooEarly(scheduledTime: String?, nowMs: Long): Boolean {
            if (scheduledTime.isNullOrEmpty()) return false
            return try {
                val format = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", Locale.US).apply {
                    isLenient = false
                }
                val scheduledMs = format.parse(scheduledTime)?.time ?: return false
                scheduledMs - nowMs > EARLY_TAKE_TOLERANCE_MS
            } catch (e: Exception) {
                false
            }
        }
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

        val prefs = context.getSharedPreferences(
            MedicineWidgetProvider.PREFS_NAME,
            Context.MODE_PRIVATE
        )
        if (!MedicineWidgetProvider.isCacheFromToday(prefs)) {
            Log.w(TAG, "Widget önbelleği bayat (başka güne ait), dokunuş KAYDEDİLMEDİ")
            MedicineWidgetProvider().redrawWidgets(context)
            return
        }
        if (isTooEarly(scheduledTime, System.currentTimeMillis())) {
            Log.i(TAG, "Doz saati henüz gelmedi (>${EARLY_TAKE_TOLERANCE_MS / 60_000} dk), dokunuş KAYDEDİLMEDİ")
            MedicineWidgetProvider().redrawWidgets(context)
            return
        }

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
