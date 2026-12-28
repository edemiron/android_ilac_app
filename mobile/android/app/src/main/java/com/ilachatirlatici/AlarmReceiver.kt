package com.ilachatirlatici

import android.app.ActivityOptions
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.facebook.react.bridge.Arguments

class AlarmReceiver : BroadcastReceiver() {
    companion object {
        private const val TAG = "AlarmReceiver"
        private const val WAKE_LOCK_TAG = "IlacHatirlatici:AlarmWakeLock"
        private const val WAKE_LOCK_TIMEOUT = 30_000L // 30 saniye ekran açık tut
        const val ACTION_ALARM_TRIGGER = "com.ilachatirlatici.ALARM_TRIGGER"

        /**
         * Tam ekran intent tasiyici bildirimin kanali.
         * SESSIZDIR: sesi notifee bildirimi (kullanicinin sectigi melodi + dongusel ses)
         * ve AlarmScreen'in kendi oynaticisi calar. Bu bildirim yalnizca
         * FullScreenIntent'i tasimak icin vardir; sesli olmasi kilit ekraninda
         * iptal edilemeyen ikinci bir alarm sesi olusturuyordu.
         */
        // Kimliklerin tek kaynagi: src/utils/notifications/channels.ts
        // (ALARM_FSI_CHANNEL_ID). Ayrisirsa notifications.channelIds.test.ts kirilir.
        const val FSI_CHANNEL_ID = "medicine-alarms-fsi-r1"

        /** Tam ekran bildirimin en fazla ne kadar ekranda kalacagi (asili kalmasin). */
        private const val FSI_TIMEOUT_MS = 120_000L

        /** Ana doz alarmi. */
        const val KIND_MAIN = "main"

        /** Erteleme (snooze) alarmi. */
        const val KIND_SNOOZE = "snooze"

        /**
         * Yedek alarm yuvalari (v2.5.1). Ana alarm tek atimliktir ve bir sonraki
         * calmayi JS kurar; JS hic calismazsa (uygulama olu + hasta bildirime
         * dokunmuyor, ya da doz native [Ilaci Aldim] dugmesiyle kapatildi)
         * zincir kopar. Bu yuzden ana alarmdan SONRAKI calmalar da ayri
         * requestCode'larla onceden kurulur. Kimliklerin tek kaynagi:
         * src/utils/notifications/nativeAlarm.ts (ALARM_KIND_BACKUPS).
         */
        @JvmField
        val BACKUP_KINDS: List<String> = listOf("backup1", "backup2", "backup3")

        /** Bilinmeyen / bos tur ANA alarm sayilir (eski davranis). */
        @JvmStatic
        fun normalizeKind(kind: String?): String = when {
            kind == KIND_SNOOZE -> KIND_SNOOZE
            kind != null && BACKUP_KINDS.contains(kind) -> kind
            else -> KIND_MAIN
        }

        /** Intent extra: alarmin turu (main / snooze / backupN). */
        const val EXTRA_ALARM_KIND = "alarmKind"

        /**
         * Hem AlarmManager requestCode'u hem de bildirim id'si olarak kullanilan
         * deterministik id. AlarmModule.cancelAlarmNotification ayni id'yi uretip
         * bu bildirimi JS tarafindan iptal edebilsin diye public.
         *
         * ── v1.7.1: `kind` eklendi ────────────────────────────────────────────
         * Eskiden id yalnizca (medicineId, reminderTimeId) ciftinden turuyordu.
         * Erteleme alarmi da AYNI cifti kullandigi icin requestCode CAKISIYORDU:
         * `PendingIntent.getBroadcast` ayni requestCode + ayni action ile mevcut
         * PendingIntent'i DEGISTIRIYOR, dolayisiyla 5 dakikalik bir erteleme
         * kurmak ayni hatirlatmanin bir sonraki gunku native alarmini
         * SILIYORDU. Ayrica `cancelNativeAlarm` hangisini iptal ettigini
         * ayirt edemiyordu. `kind` tuza olarak eklenerek iki alarm ayri
         * PendingIntent/bildirim uzayina tasindi.
         */
        @JvmStatic
        @JvmOverloads
        fun buildNotificationId(
            medicineId: String,
            reminderTimeId: String,
            kind: String = KIND_MAIN
        ): Int {
            val base = medicineId.hashCode() xor reminderTimeId.hashCode()
            // Ana alarm icin davranis AYNEN korunur (geriye donuk uyumluluk):
            // eski kurulumlarda zaten kurulmus PendingIntent'ler bulunabilir.
            // Ana disindaki her tur (snooze, backupN) kendi adiyla tuzlanir;
            // snooze icin sonuc eskisiyle AYNIDIR.
            val salted = if (kind == KIND_MAIN) base else base xor kind.hashCode()
            return salted and 0x7FFFFFFF
        }
    }

    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action
        Log.d(TAG, "onReceive triggered with action: $action")

        // v1.7.4 (Faz 0.4): "test-medicine" FALLBACK'İ KALDIRILDI.
        // Eskiden extra yoksa kimlik uydurulur, JS tarafı da bunu "test modu"
        // sayıp doğrulamayı (ilaç var mı, doz zaten alınmış mı, alarm erken mi)
        // ATLARDI. Sahte/eksik bir intent böylece kilit ekranında alarm
        // açtırabiliyordu. Kimlik yoksa yapılacak doğru iş: hiçbir şey.
        val medicineId = intent.getStringExtra("medicineId")
        val reminderTimeId = intent.getStringExtra("reminderTimeId")
        if (medicineId.isNullOrBlank() || reminderTimeId.isNullOrBlank()) {
            Log.w(TAG, "onReceive: medicineId/reminderTimeId yok, alarm YOKSAYILDI (action=$action)")
            return
        }
        TestAlarmPass.shared.grantIfTest(medicineId, reminderTimeId, System.currentTimeMillis())
        val scheduledTime = intent.getStringExtra("scheduledTime") ?: System.currentTimeMillis().toString()
        val alarmKind = intent.getStringExtra(EXTRA_ALARM_KIND) ?: KIND_MAIN
        val medicineName = intent.getStringExtra("medicineName")
        val dosage = intent.getStringExtra("dosage")
        val soundName = intent.getStringExtra("soundName")
        val isSnooze = (alarmKind == KIND_SNOOZE)

        // 1. EKRANI UYANDIR (WakeLock)
        val powerManager = context.getSystemService(Context.POWER_SERVICE) as? PowerManager
        try {
            @Suppress("DEPRECATION")
            val wakeLock = powerManager?.newWakeLock(
                PowerManager.SCREEN_BRIGHT_WAKE_LOCK or
                PowerManager.ACQUIRE_CAUSES_WAKEUP or
                PowerManager.ON_AFTER_RELEASE,
                WAKE_LOCK_TAG
            )
            wakeLock?.acquire(WAKE_LOCK_TIMEOUT)
            Log.d(TAG, "Screen WakeLock acquired for 30s")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to acquire screen wake lock", e)
        }

        // 2. DEMİR KUBBE: Native Foreground Audio Service'i Sıfırıncı Milisaniyede Başlat
        // React Native JS motoru gecikse, kapalı olsa veya kilit açılmasa dahi
        // ses ve titreşimi native STREAM_ALARM kanalında kesintisiz garanti eder.
        try {
            AlarmAudioService.start(
                context,
                medicineId,
                reminderTimeId,
                scheduledTime,
                medicineName,
                dosage,
                soundName,
                isSnooze
            )
            Log.d(TAG, "AlarmAudioService.start invoked from AlarmReceiver")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to start AlarmAudioService", e)
        }

        // Erteleme mi? JS tarafi bunu bilmek ZORUNDA: AlarmScreen hangi native
        // requestCode uzayini (main / snooze) iptal edecegine buna gore karar
        // veriyor. Eskiden tasinmiyordu; native yoldan acilan bir erteleme
        // ekraninda "Simdi Al" ANA alarmin PendingIntent'ini iptal edip bir
        // sonraki dozun kilit ekrani uyandirmasini dusuruyordu.
        val isSnoozeFlag = if (alarmKind == KIND_SNOOZE) "true" else "false"

        // 3. React Native Event ve Önbelleğe yaz
        try {
            val params = Arguments.createMap().apply {
                putString("medicineId", medicineId)
                putString("reminderTimeId", reminderTimeId)
                putString("scheduledTime", scheduledTime)
                putString("isSnooze", isSnoozeFlag)
                if (!medicineName.isNullOrBlank()) putString("medicineName", medicineName)
                if (!dosage.isNullOrBlank()) putString("dosage", dosage)
            }
            AlarmModule.emitAlarmTriggered(params)
        } catch (e: Exception) {
            Log.d(TAG, "AlarmModule.emitAlarmTriggered fallback: ${e.message}")
        }

        // 4. MainActivity Launch Intent oluştur
        val launchIntent = Intent(context, MainActivity::class.java).apply {
            this.action = Intent.ACTION_VIEW
            this.data = Uri.parse("ilachatirlatici://alarm?medicineId=$medicineId&reminderTimeId=$reminderTimeId&scheduledTime=$scheduledTime&isSnooze=$isSnoozeFlag")
            putExtra("medicineId", medicineId)
            putExtra("reminderTimeId", reminderTimeId)
            putExtra("scheduledTime", scheduledTime)
            putExtra("isSnooze", isSnoozeFlag)
            putExtra("isAlarmTrigger", true)
            addFlags(
                Intent.FLAG_ACTIVITY_NEW_TASK or
                Intent.FLAG_ACTIVITY_CLEAR_TOP or
                Intent.FLAG_ACTIVITY_SINGLE_TOP or
                Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
            )
        }

        val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        } else {
            PendingIntent.FLAG_UPDATE_CURRENT
        }

        val requestCode = buildNotificationId(medicineId, reminderTimeId, alarmKind)

        val bOptions = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            ActivityOptions.makeBasic().apply {
                setPendingIntentBackgroundActivityStartMode(ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED)
            }.toBundle()
        } else {
            null
        }

        // 5. FullScreenIntent bildirimi: kilit ekranini asmanin isletim sistemi
        //    tarafindan onaylanan TEK yolu bu.
        try {
            showFullScreenAlarmNotification(
                context,
                medicineId,
                reminderTimeId,
                scheduledTime,
                medicineName,
                dosage,
                isSnooze,
                launchIntent,
                requestCode,
                flags,
                bOptions
            )
        } catch (e: Exception) {
            Log.e(TAG, "showFullScreenAlarmNotification failed", e)
        }

        // 6. Ek olarak dogrudan Activity baslatmayi dene (bazi OEM'lerde calisir,
        //    modern Android'de sessizce BAL_BLOCK alir — bu normaldir, FSI zaten atildi).
        try {
            if (bOptions != null) {
                context.startActivity(launchIntent, bOptions)
            } else {
                context.startActivity(launchIntent)
            }
            Log.d(TAG, "startActivity called for MainActivity")
        } catch (e: Exception) {
            Log.d(TAG, "startActivity from receiver blocked (FSI devrede): ${e.message}")
        }
    }

    private fun showFullScreenAlarmNotification(
        context: Context,
        medicineId: String,
        reminderTimeId: String,
        scheduledTime: String,
        medicineName: String?,
        dosage: String?,
        isSnooze: Boolean,
        launchIntent: Intent,
        requestCode: Int,
        flags: Int,
        bOptions: android.os.Bundle?
    ) {
        val channelId = FSI_CHANNEL_ID
        val notificationManager = context.getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && notificationManager != null) {
            val channel = NotificationChannel(
                channelId,
                "İlaç Alarmı (Tam Ekran)",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Kilit ekranını uyandıran tam ekran alarm taşıyıcısı"
                enableLights(true)
                // Ses ve titresim AlarmAudioService tarafindan USAGE_ALARM ile yonetilir
                enableVibration(false)
                setSound(null, null)
                lockscreenVisibility = android.app.Notification.VISIBILITY_PUBLIC
                setBypassDnd(true)
            }
            notificationManager.createNotificationChannel(channel)
        }

        // Android 14+ : FullScreenIntent izni gercekten var mi?
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE && notificationManager != null) {
            if (!notificationManager.canUseFullScreenIntent()) {
                Log.w(TAG, "canUseFullScreenIntent = false — tam ekran alarm heads-up'a dusecek.")
            }
        }

        val creatorOptions = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            ActivityOptions.makeBasic().apply {
                setPendingIntentCreatorBackgroundActivityStartMode(
                    ActivityOptions.MODE_BACKGROUND_ACTIVITY_START_ALLOWED
                )
            }.toBundle()
        } else {
            bOptions
        }

        val fullScreenPendingIntent = if (creatorOptions != null) {
            PendingIntent.getActivity(context, requestCode, launchIntent, flags, creatorOptions)
        } else {
            PendingIntent.getActivity(context, requestCode, launchIntent, flags)
        }

        val notificationId = requestCode

        // Bildirim Eylem Butonu 1: İlacı Aldım
        val takeIntent = Intent(context, AlarmActionReceiver::class.java).apply {
            action = AlarmActionReceiver.ACTION_TAKE_DOSE
            putExtra(AlarmAudioService.EXTRA_MEDICINE_ID, medicineId)
            putExtra(AlarmAudioService.EXTRA_REMINDER_TIME_ID, reminderTimeId)
        }
        val takePendingIntent = PendingIntent.getBroadcast(
            context,
            (medicineId.hashCode() xor 101) and 0x7FFFFFFF,
            takeIntent,
            flags
        )

        // Bildirim Eylem Butonu 2: 10 Dk Ertele
        val snoozeIntent = Intent(context, AlarmActionReceiver::class.java).apply {
            action = AlarmActionReceiver.ACTION_SNOOZE
            putExtra(AlarmAudioService.EXTRA_MEDICINE_ID, medicineId)
            putExtra(AlarmAudioService.EXTRA_REMINDER_TIME_ID, reminderTimeId)
        }
        val snoozePendingIntent = PendingIntent.getBroadcast(
            context,
            (medicineId.hashCode() xor 202) and 0x7FFFFFFF,
            snoozeIntent,
            flags
        )

        val texts = AlarmTexts.of(context)

        val builder = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(texts.title(medicineName, isSnooze))
            .setContentText(texts.body(dosage))
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setAutoCancel(false)
            // setSilent(true) KULLANMA: AndroidX bunu grup susturmasına çevirir, SystemUI da
            // tam ekranı hiç açmaz. Sessizlik kanaldan gelir (FSI_CHANNEL_ID).
            .setTimeoutAfter(FSI_TIMEOUT_MS)
            .setContentIntent(fullScreenPendingIntent)
            .setFullScreenIntent(fullScreenPendingIntent, true)
            .addAction(0, texts.taken, takePendingIntent)
            .apply {
                // Hak bittiyse düğme hiç gösterilmez.
                if (SnoozeRights.canSnooze(context, reminderTimeId)) {
                    addAction(0, texts.snooze, snoozePendingIntent)
                }
            }

        // Bildirim izni kapaliysa sistem notify()'i sessizce dusurur; log "gonderildi"
        // demesin. Ses servisi ve startActivity denemesi bundan bagimsiz calisir.
        val compatManager = NotificationManagerCompat.from(context)
        if (!compatManager.areNotificationsEnabled()) {
            Log.w(TAG, "Bildirim izni kapali: tam ekran alarm bildirimi gosterilemedi (id=$notificationId)")
            return
        }
        try {
            compatManager.notify(notificationId, builder.build())
            Log.d(TAG, "FullScreen notification posted with id: $notificationId")
        } catch (e: SecurityException) {
            Log.e(TAG, "Tam ekran alarm bildirimi izin nedeniyle reddedildi", e)
        }
    }
}
