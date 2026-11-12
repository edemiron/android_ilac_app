package com.ilachatirlatici

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.util.Log
import androidx.core.app.NotificationManagerCompat
import com.facebook.react.bridge.Arguments

/**
 * AlarmActionReceiver — Bildirim Eylem Butonları Yöneticisi
 *
 * Sorumluluk:
 * Heads-Up veya kilit ekranı bildirimindeki [İlacı Aldım] ve [10 Dk Ertele]
 * butonlarına basıldığında, React Native UI açılmaya ihtiyaç duymaksızın
 * native alarm sesini anında susturur ve gerekli erteleme/doz aksiyonunu tamamlar.
 */
class AlarmActionReceiver : BroadcastReceiver() {

    companion object {
        private const val TAG = "AlarmActionReceiver"
        const val ACTION_TAKE_DOSE = "com.ilachatirlatici.ACTION_TAKE_DOSE"
        const val ACTION_SNOOZE = "com.ilachatirlatici.ACTION_SNOOZE"
        const val ACTION_DISMISS = "com.ilachatirlatici.ACTION_DISMISS"

        const val SNOOZE_DURATION_MS = 10 * 60 * 1000L // 10 Dakika
    }

    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action
        val medicineId = intent.getStringExtra(AlarmAudioService.EXTRA_MEDICINE_ID) ?: ""
        val reminderTimeId = intent.getStringExtra(AlarmAudioService.EXTRA_REMINDER_TIME_ID) ?: ""

        Log.d(TAG, "AlarmActionReceiver onReceive: $action (med: $medicineId, rem: $reminderTimeId)")

        // 1. Her durumda sesi ve titreşimi anında kes
        AlarmAudioService.stop(context)

        // 2. Bildirimi kapat
        try {
            val notificationManager = NotificationManagerCompat.from(context)
            notificationManager.cancel(AlarmAudioService.NOTIFICATION_ID)
            if (medicineId.isNotEmpty() && reminderTimeId.isNotEmpty()) {
                val reqCode = AlarmReceiver.buildNotificationId(medicineId, reminderTimeId, AlarmReceiver.KIND_MAIN)
                notificationManager.cancel(reqCode)
                val snoozeReqCode = AlarmReceiver.buildNotificationId(medicineId, reminderTimeId, AlarmReceiver.KIND_SNOOZE)
                notificationManager.cancel(snoozeReqCode)
                // Calan alarm bir YEDEK ise tasiyici bildirimi yedek yuvasinin
                // kimligiyle atilmistir.
                for (backupKind in AlarmReceiver.BACKUP_KINDS) {
                    notificationManager.cancel(
                        AlarmReceiver.buildNotificationId(medicineId, reminderTimeId, backupKind)
                    )
                }
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error cancelling notification: ${e.message}", e)
        }

        // 3. Aksiyona göre özel işlem
        when (action) {
            ACTION_TAKE_DOSE -> {
                Log.d(TAG, "ACTION_TAKE_DOSE executed directly from notification")
                // JS tarafı açıksa event gönder
                try {
                    val params = Arguments.createMap().apply {
                        putString("action", "take")
                        putString("medicineId", medicineId)
                        putString("reminderTimeId", reminderTimeId)
                        putDouble("timestamp", System.currentTimeMillis().toDouble())
                    }
                    AlarmModule.emitAlarmTriggered(params)
                } catch (e: Exception) {
                    Log.d(TAG, "Failed to emit take action to JS: ${e.message}")
                }
            }

            ACTION_SNOOZE -> {
                Log.d(TAG, "ACTION_SNOOZE (10 dk) executed directly from notification")
                scheduleNativeSnooze(context, medicineId, reminderTimeId, SNOOZE_DURATION_MS)
                try {
                    val params = Arguments.createMap().apply {
                        putString("action", "snooze")
                        putString("medicineId", medicineId)
                        putString("reminderTimeId", reminderTimeId)
                        putDouble("timestamp", System.currentTimeMillis().toDouble())
                    }
                    AlarmModule.emitAlarmTriggered(params)
                } catch (e: Exception) {
                    Log.d(TAG, "Failed to emit snooze action to JS: ${e.message}")
                }
            }

            ACTION_DISMISS -> {
                Log.d(TAG, "ACTION_DISMISS executed")
            }
        }
    }

    private fun scheduleNativeSnooze(
        context: Context,
        medicineId: String,
        reminderTimeId: String,
        durationMs: Long
    ) {
        if (medicineId.isEmpty() || reminderTimeId.isEmpty()) return
        try {
            val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as? AlarmManager ?: return
            val triggerAtMs = System.currentTimeMillis() + durationMs

            val triggerIntent = Intent(context, AlarmReceiver::class.java).apply {
                action = AlarmReceiver.ACTION_ALARM_TRIGGER
                putExtra("medicineId", medicineId)
                putExtra("reminderTimeId", reminderTimeId)
                putExtra("scheduledTime", triggerAtMs.toString())
                putExtra("isAlarmTrigger", true)
                putExtra(AlarmReceiver.EXTRA_ALARM_KIND, AlarmReceiver.KIND_SNOOZE)
            }

            val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            } else {
                PendingIntent.FLAG_UPDATE_CURRENT
            }

            val requestCode = AlarmReceiver.buildNotificationId(medicineId, reminderTimeId, AlarmReceiver.KIND_SNOOZE)
            val pendingIntent = PendingIntent.getBroadcast(context, requestCode, triggerIntent, flags)

            val showIntentTarget = Intent(context, MainActivity::class.java).apply {
                action = Intent.ACTION_MAIN
                data = Uri.parse("ilachatirlatici://home")
                addFlags(
                    Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_CLEAR_TOP or
                    Intent.FLAG_ACTIVITY_SINGLE_TOP
                )
            }
            val showIntent = PendingIntent.getActivity(context, requestCode + 1, showIntentTarget, flags)
            val alarmClockInfo = AlarmManager.AlarmClockInfo(triggerAtMs, showIntent)

            alarmManager.setAlarmClock(alarmClockInfo, pendingIntent)
            DirectBootAlarmHelper.saveAlarm(context, triggerAtMs, medicineId, reminderTimeId, AlarmReceiver.KIND_SNOOZE)
            Log.d(TAG, "Native 10-minute snooze alarm armed successfully for $triggerAtMs")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to schedule native snooze: ${e.message}", e)
        }
    }
}
