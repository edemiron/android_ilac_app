package com.ilachatirlatici

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.media.AudioAttributes
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.util.Log
import androidx.core.app.NotificationCompat

/**
 * AlarmAudioService — Demir Kubbe Native Alarm Servisi
 *
 * Sorumluluk:
 * React Native JS motoru kapalı, kilitli veya gecikmeli olsa bile
 * alarm çaldığı anda STREAM_ALARM kanalında sesi ve titreşimi kesintisiz
 * başlatır, AudioFocus talep ederek arka plandaki medyayı susturur.
 */
class AlarmAudioService : Service() {

    companion object {
        private const val TAG = "AlarmAudioService"
        const val CHANNEL_ID = "medicine-alarms-fsi-r1"
        const val NOTIFICATION_ID = 9991

        const val ACTION_START_ALARM = "com.ilachatirlatici.ACTION_START_ALARM"
        const val ACTION_STOP_ALARM = "com.ilachatirlatici.ACTION_STOP_ALARM"

        /** Yalnız kimliği verilen doz çalıyorsa durdur (bkz. AlarmModule.endRejectedAlarm). */
        private const val ACTION_STOP_ALARM_FOR = "com.ilachatirlatici.ACTION_STOP_ALARM_FOR"

        const val EXTRA_MEDICINE_ID = "medicineId"
        const val EXTRA_REMINDER_TIME_ID = "reminderTimeId"
        const val EXTRA_SCHEDULED_TIME = "scheduledTime"
        const val EXTRA_MEDICINE_NAME = "medicineName"
        const val EXTRA_DOSAGE = "dosage"
        const val EXTRA_SOUND_NAME = "soundName"
        const val EXTRA_IS_SNOOZE = "isSnooze"

        private const val WAKE_LOCK_TIMEOUT_MS = 180_000L // 3 dakika maksimum çalma
        private const val AUTO_STOP_DELAY_MS = 180_000L

        @Volatile
        var isRunning: Boolean = false
            private set

        @Volatile
        var activeMedicineId: String? = null
            private set

        @Volatile
        var activeReminderTimeId: String? = null
            private set

        @JvmStatic
        fun start(
            context: Context,
            medicineId: String,
            reminderTimeId: String,
            scheduledTime: String,
            medicineName: String?,
            dosage: String?,
            soundName: String?,
            isSnooze: Boolean
        ) {
            val intent = Intent(context, AlarmAudioService::class.java).apply {
                action = ACTION_START_ALARM
                putExtra(EXTRA_MEDICINE_ID, medicineId)
                putExtra(EXTRA_REMINDER_TIME_ID, reminderTimeId)
                putExtra(EXTRA_SCHEDULED_TIME, scheduledTime)
                putExtra(EXTRA_MEDICINE_NAME, medicineName)
                putExtra(EXTRA_DOSAGE, dosage)
                putExtra(EXTRA_SOUND_NAME, soundName)
                putExtra(EXTRA_IS_SNOOZE, isSnooze)
            }
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    context.startForegroundService(intent)
                } else {
                    context.startService(intent)
                }
            } catch (e: Exception) {
                Log.e(TAG, "AlarmAudioService start error: ${e.message}", e)
            }
        }

        /**
         * Karar servisin kendisinde verilir: o anda sırada bekleyen bir START varsa "şu an hangi
         * doz çalıyor" sorusunun cevabı burada henüz bilinmez.
         */
        @JvmStatic
        fun stopFor(context: Context, medicineId: String, reminderTimeId: String) {
            val intent = Intent(context, AlarmAudioService::class.java).apply {
                action = ACTION_STOP_ALARM_FOR
                putExtra(EXTRA_MEDICINE_ID, medicineId)
                putExtra(EXTRA_REMINDER_TIME_ID, reminderTimeId)
            }
            try {
                context.startService(intent)
            } catch (e: Exception) {
                Log.e(TAG, "AlarmAudioService stopFor error: ${e.message}", e)
            }
        }

        @JvmStatic
        fun stop(context: Context) {
            val intent = Intent(context, AlarmAudioService::class.java).apply {
                action = ACTION_STOP_ALARM
            }
            try {
                context.startService(intent)
            } catch (e: Exception) {
                Log.e(TAG, "AlarmAudioService stop error: ${e.message}", e)
            }
        }
    }

    private var mediaPlayer: MediaPlayer? = null
    private var vibrator: Vibrator? = null
    private var wakeLock: PowerManager.WakeLock? = null
    private var audioManager: AudioManager? = null
    private var audioFocusRequest: AudioFocusRequest? = null
    private val handler = Handler(Looper.getMainLooper())
    private val autoStopRunnable = Runnable {
        Log.d(TAG, "Alarm reached 3-minute timeout, stopping audio service")
        stopSelf()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onCreate() {
        super.onCreate()
        Log.d(TAG, "AlarmAudioService onCreate")
        audioManager = getSystemService(Context.AUDIO_SERVICE) as? AudioManager
        initVibrator()
        acquireWakeLock()
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val action = intent?.action
        Log.d(TAG, "onStartCommand action: $action")

        if (action == ACTION_STOP_ALARM) {
            stopAlarmInternal()
            stopSelf()
            return START_NOT_STICKY
        }

        if (action == ACTION_STOP_ALARM_FOR) {
            val isTarget = activeMedicineId == intent.getStringExtra(EXTRA_MEDICINE_ID) &&
                activeReminderTimeId == intent.getStringExtra(EXTRA_REMINDER_TIME_ID)
            if (isTarget) stopAlarmInternal()
            // `startId` ile: arkadan başka bir dozun START'ı geldiyse servis ayakta kalır.
            if (!isRunning) stopSelf(startId)
            return START_NOT_STICKY
        }

        if (action == ACTION_START_ALARM) {
            if (wakeLock == null) acquireWakeLock()
            val medicineId = intent.getStringExtra(EXTRA_MEDICINE_ID) ?: ""
            val reminderTimeId = intent.getStringExtra(EXTRA_REMINDER_TIME_ID) ?: ""
            val scheduledTime = intent.getStringExtra(EXTRA_SCHEDULED_TIME) ?: ""
            val medicineName = intent.getStringExtra(EXTRA_MEDICINE_NAME) ?: "İlaç Zamanı"
            val dosage = intent.getStringExtra(EXTRA_DOSAGE) ?: "İlacınızı alma vakti geldi."
            val soundName = intent.getStringExtra(EXTRA_SOUND_NAME)
            val isSnooze = intent.getBooleanExtra(EXTRA_IS_SNOOZE, false)

            isRunning = true
            activeMedicineId = medicineId
            activeReminderTimeId = reminderTimeId

            // 1. Foreground bildirimini göster
            val notification = buildForegroundNotification(medicineId, reminderTimeId, scheduledTime, medicineName, dosage, isSnooze)
            startForeground(NOTIFICATION_ID, notification)

            // 2. Audio focus al ve sesi başlat
            requestAudioFocus()
            startAudioPlayback(soundName)

            // 3. Titreşimi başlat
            startVibration()

            // 4. Zaman aşımı koruması (3 dk)
            handler.removeCallbacks(autoStopRunnable)
            handler.postDelayed(autoStopRunnable, AUTO_STOP_DELAY_MS)
        }

        return START_NOT_STICKY
    }

    private fun acquireWakeLock() {
        try {
            val powerManager = getSystemService(Context.POWER_SERVICE) as? PowerManager
            wakeLock = powerManager?.newWakeLock(
                PowerManager.PARTIAL_WAKE_LOCK,
                "IlacHatirlatici:AlarmAudioServiceWakeLock"
            )?.apply {
                setReferenceCounted(false)
                acquire(WAKE_LOCK_TIMEOUT_MS)
            }
            Log.d(TAG, "Partial WakeLock acquired for AlarmAudioService")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to acquire wake lock: ${e.message}", e)
        }
    }

    private fun initVibrator() {
        vibrator = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val vibratorManager = getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager
            vibratorManager?.defaultVibrator
        } else {
            @Suppress("DEPRECATION")
            getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
        }
    }

    private fun requestAudioFocus() {
        val am = audioManager ?: return
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val playbackAttributes = AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()

                audioFocusRequest = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_EXCLUSIVE)
                    .setAudioAttributes(playbackAttributes)
                    .setAcceptsDelayedFocusGain(false)
                    .setOnAudioFocusChangeListener { focusChange ->
                        Log.d(TAG, "AudioFocus changed: $focusChange")
                    }
                    .build()

                am.requestAudioFocus(audioFocusRequest!!)
            } else {
                @Suppress("DEPRECATION")
                am.requestAudioFocus(
                    null,
                    AudioManager.STREAM_ALARM,
                    AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_EXCLUSIVE
                )
            }
            Log.d(TAG, "STREAM_ALARM AudioFocus granted")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to request audio focus: ${e.message}", e)
        }
    }

    /**
     * Kullanicinin sectigi alarm sesinin res/raw kimligi (yoksa 0).
     *
     * JS ayari ses KIMLIGINI gonderir ("crystal_bell"); dosyalar ise
     * `sound_crystal_bell.wav` adiyla durur. Eskiden kimlik dogrudan dosya adi
     * sanildigi icin secim HIC bulunamiyor, native servis her zaman `alarm.mp3`
     * caliyordu; JS sesi devralinca kullanici art arda IKI FARKLI alarm sesi
     * duyuyordu. Eslestirme `src/utils/alarmSoundManager.ts` ile aynidir.
     */
    private fun resolveRawSoundId(soundName: String?): Int {
        if (soundName.isNullOrBlank()) return 0
        val clean = soundName.lowercase().replace(".wav", "").replace(".mp3", "")
        val alias = when (clean) {
            "gentle", "default" -> "sound_soft_chime"
            "urgent" -> "sound_urgent_alert"
            else -> clean
        }
        for (candidate in listOf(alias, "sound_$alias")) {
            val id = resources.getIdentifier(candidate, "raw", packageName)
            if (id != 0) return id
        }
        return 0
    }

    private fun startAudioPlayback(soundName: String?) {
        try {
            mediaPlayer?.release()
            mediaPlayer = null

            var uri: Uri? = null

            // 1. Res/raw içindeki özel sesleri ara
            // Intent ses adi tasimiyorsa kullanicinin kayitli secimi calinir.
            val effectiveSoundName = if (soundName.isNullOrBlank()) {
                DirectBootAlarmHelper.getSelectedSound(this)
            } else {
                soundName
            }
            val resId = resolveRawSoundId(effectiveSoundName)
            if (resId != 0) {
                uri = Uri.parse("android.resource://$packageName/$resId")
                Log.d(TAG, "Found custom sound in raw: $effectiveSoundName ($resId)")
            }

            // 2. Bulunamadıysa res/raw/alarm.mp3 veya sistem alarmı
            if (uri == null) {
                val defaultAlarmResId = resources.getIdentifier("alarm", "raw", packageName)
                if (defaultAlarmResId != 0) {
                    uri = Uri.parse("android.resource://$packageName/$defaultAlarmResId")
                } else {
                    uri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
                        ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION)
                }
            }

            mediaPlayer = MediaPlayer().apply {
                setDataSource(this@AlarmAudioService, uri!!)
                val audioAttributes = AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()
                setAudioAttributes(audioAttributes)
                isLooping = true
                prepare()
                start()
            }
            Log.d(TAG, "Native MediaPlayer started successfully with uri: $uri")
        } catch (e: Exception) {
            Log.e(TAG, "Native MediaPlayer failed: ${e.message}", e)
        }
    }

    private fun startVibration() {
        try {
            val vib = vibrator ?: return
            if (!vib.hasVibrator()) return

            val pattern = longArrayOf(0, 800, 400, 800, 400)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                val effect = VibrationEffect.createWaveform(pattern, 1) // index 1'den tekrar et
                val audioAttributes = AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build()
                vib.vibrate(effect, audioAttributes)
            } else {
                @Suppress("DEPRECATION")
                vib.vibrate(pattern, 1)
            }
            Log.d(TAG, "Native vibration started")
        } catch (e: Exception) {
            Log.e(TAG, "Failed to start vibration: ${e.message}", e)
        }
    }

    private fun buildForegroundNotification(
        medicineId: String,
        reminderTimeId: String,
        scheduledTime: String,
        medicineName: String,
        dosage: String,
        isSnooze: Boolean
    ): Notification {
        ensureNotificationChannel()

        val isSnoozeFlag = if (isSnooze) "true" else "false"

        // Tam ekran açılış intent'i (MainActivity'ye yönlendirir). Soğuk açılışta ekranı ilk bu açar;
        // `scheduledTime` olmazsa JS çalmayı "şimdi" sayar ve gece yarısını geçen dozu reddeder.
        val fullScreenIntent = Intent(this, MainActivity::class.java).apply {
            action = Intent.ACTION_VIEW
            data = Uri.parse("ilachatirlatici://alarm?medicineId=$medicineId&reminderTimeId=$reminderTimeId&scheduledTime=$scheduledTime&isSnooze=$isSnoozeFlag")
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

        val fullScreenPendingIntent = PendingIntent.getActivity(
            this,
            AlarmReceiver.buildNotificationId(medicineId, reminderTimeId, if (isSnooze) AlarmReceiver.KIND_SNOOZE else AlarmReceiver.KIND_MAIN),
            fullScreenIntent,
            flags
        )

        // Aksiyon 1: İlacı Aldım (Direkt bildirimden dozu aldırır ve sesi kapatır)
        val takeIntent = Intent(this, AlarmActionReceiver::class.java).apply {
            action = AlarmActionReceiver.ACTION_TAKE_DOSE
            putExtra(EXTRA_MEDICINE_ID, medicineId)
            putExtra(EXTRA_REMINDER_TIME_ID, reminderTimeId)
        }
        val takePendingIntent = PendingIntent.getBroadcast(
            this,
            (medicineId.hashCode() xor 101) and 0x7FFFFFFF,
            takeIntent,
            flags
        )

        // Aksiyon 2: 10 Dakika Ertele (Direkt bildirimden erteler ve sesi kapatır)
        val snoozeIntent = Intent(this, AlarmActionReceiver::class.java).apply {
            action = AlarmActionReceiver.ACTION_SNOOZE
            putExtra(EXTRA_MEDICINE_ID, medicineId)
            putExtra(EXTRA_REMINDER_TIME_ID, reminderTimeId)
        }
        val snoozePendingIntent = PendingIntent.getBroadcast(
            this,
            (medicineId.hashCode() xor 202) and 0x7FFFFFFF,
            snoozeIntent,
            flags
        )

        val title = if (isSnooze) "⏰ Ertelenen İlaç: $medicineName" else "💊 İlaç Vakti: $medicineName"

        return NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_notification)
            .setContentTitle(title)
            .setContentText(dosage)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true)
            .setAutoCancel(false)
            .setContentIntent(fullScreenPendingIntent)
            .setFullScreenIntent(fullScreenPendingIntent, true)
            .addAction(0, "✅ İlacı Aldım", takePendingIntent)
            .apply {
                // Hak bittiyse düğme hiç gösterilmez.
                if (SnoozeRights.canSnooze(this@AlarmAudioService, reminderTimeId)) {
                    addAction(0, "⏱️ 10 Dk Ertele", snoozePendingIntent)
                }
            }
            .build()
    }

    private fun ensureNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val notificationManager = getSystemService(Context.NOTIFICATION_SERVICE) as? NotificationManager
            val channel = NotificationChannel(
                CHANNEL_ID,
                "İlaç Alarmı (Tam Ekran)",
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Kilit ekranını uyandıran tam ekran alarm taşıyıcısı"
                enableLights(true)
                enableVibration(false) // Titreşimi native Vibrator yönetecek
                setSound(null, null)   // Sesi native MediaPlayer USAGE_ALARM ile yönetecek
                lockscreenVisibility = Notification.VISIBILITY_PUBLIC
                setBypassDnd(true)
            }
            notificationManager?.createNotificationChannel(channel)
        }
    }

    private fun stopAlarmInternal() {
        Log.d(TAG, "stopAlarmInternal called")
        handler.removeCallbacks(autoStopRunnable)

        try {
            if (mediaPlayer?.isPlaying == true) {
                mediaPlayer?.stop()
            }
            mediaPlayer?.release()
            mediaPlayer = null
        } catch (e: Exception) {
            Log.e(TAG, "Error releasing mediaPlayer: ${e.message}", e)
        }

        try {
            vibrator?.cancel()
        } catch (e: Exception) {
            Log.e(TAG, "Error cancelling vibrator: ${e.message}", e)
        }

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && audioFocusRequest != null) {
                audioManager?.abandonAudioFocusRequest(audioFocusRequest!!)
            } else {
                @Suppress("DEPRECATION")
                audioManager?.abandonAudioFocus(null)
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error abandoning audio focus: ${e.message}", e)
        }

        try {
            if (wakeLock?.isHeld == true) {
                wakeLock?.release()
            }
            wakeLock = null
        } catch (e: Exception) {
            Log.e(TAG, "Error releasing wake lock: ${e.message}", e)
        }

        isRunning = false
        activeMedicineId = null
        activeReminderTimeId = null

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                stopForeground(STOP_FOREGROUND_REMOVE)
            } else {
                @Suppress("DEPRECATION")
                stopForeground(true)
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error stopping foreground: ${e.message}", e)
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        Log.d(TAG, "AlarmAudioService onDestroy")
        stopAlarmInternal()
    }
}
