package com.ilachatirlatici

import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.util.Log
import android.view.KeyEvent
import android.view.WindowManager
import com.facebook.react.bridge.Arguments

import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.ilachatirlatici.LockScreenWindowRules.Reason

import expo.modules.ReactActivityDelegateWrapper

class MainActivity : ReactActivity() {

  companion object {
    private const val TAG = "MainActivity"
    private const val ALARM_WAKE_LOCK_TIMEOUT = 10_000L

    /** SOS bildirimi açıldı ama SOS penceresi bu sürede gelmediyse bayraklar bırakılır. */
    private const val SOS_WINDOW_GRACE_MS = 60_000L

    /**
     * Alarm penceresi (showWhenLocked + turnScreenOn) su an aktif mi?
     * AlarmModule.clearLockScreenFlags tarafindan da sifirlanir.
     */
    @Volatile
    @JvmStatic
    var alarmWindowActive: Boolean = false

    /** Pencereyi SOS mu açtı? Doz alarmı açıkken false: SOS kapanınca alarmın penceresi düşmez. */
    @Volatile
    @JvmStatic
    var sosWindowActive: Boolean = false

    /** SOS penceresi (JS) şu an ekranda mı? AlarmModule.setSosModalVisible yazar. */
    @Volatile
    @JvmStatic
    var sosModalVisible: Boolean = false
  }

  private val mainHandler = Handler(Looper.getMainLooper())

  /** SOS penceresi hiç açılmadıysa (eski ya da kapatılmış çağrı) bayrakları bırakacak kimse yoktur. */
  private val releaseOrphanSosWindow = Runnable {
    if (sosWindowActive && !sosModalVisible) releaseAlarmWindow()
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    // Reset window brightness override to system default
    resetScreenBrightnessToDefault()

    // Kilit ekrani penceresini SADECE gercek bir alarm intent'i ile acildiysa hazirla.
    // Normal aciliste dokunmuyoruz: aksi halde tum uygulama kalici olarak kilit
    // ekraninda gorunur kalir (gizlilik) ve her resume'da parola istegi tetiklenir.
    openLockScreenWindow(intent)

    // Set the theme to AppTheme BEFORE onCreate to support
    // coloring the background, status bar, and navigation bar.
    // This is required for expo-splash-screen.
    setTheme(R.style.AppTheme)
    super.onCreate(null)

    intent?.let { handleAlarmIntent(it) }
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    resetScreenBrightnessToDefault()
    if (alarmWindowActive) {
      applyAlarmWindow(if (sosWindowActive) Reason.SOS else Reason.DOSE_ALARM)
    }
  }

  override fun onDestroy() {
    mainHandler.removeCallbacks(releaseOrphanSosWindow)
    super.onDestroy()
  }

  override fun onResume() {
    super.onResume()
    resetScreenBrightnessToDefault()
    // Alarm disi normal aciliste kilit ekrani bayraklarini birak.
    if (!alarmWindowActive && lockScreenReason(intent) == null) {
      releaseAlarmWindow()
    }
    intent?.let { handleAlarmIntent(it) }
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    openLockScreenWindow(intent)
    handleAlarmIntent(intent)
  }

  private fun handleAlarmIntent(intent: Intent) {
    // Aynı intent örneğinin tekrar tekrar onResume'da tetiklenmesini engelle
    if (intent.getBooleanExtra("alarm_consumed", false)) {
      return
    }

    val isAlarmUri = isAlarmUri(intent)

    var medId = intent.getStringExtra("medicineId")
    var remId = intent.getStringExtra("reminderTimeId")
    var schedTime = intent.getStringExtra("scheduledTime")
    // ERTELEME BILGISI: AlarmScreen hangi native requestCode uzayini (main /
    // snooze) iptal edecegine buna gore karar veriyor. Eskiden bu iki alan hic
    // tasinmiyordu, JS tarafi her alarmi "ana alarm" saniyordu.
    var isSnoozeStr = intent.getStringExtra("isSnooze")
    var snoozeIdStr = intent.getStringExtra("snoozeId")

    // Notifee bildiriminin data alanları
    if (medId == null) {
      notificationData(intent)?.let { data ->
        medId = data["medicineId"]
        remId = data["reminderTimeId"]
        schedTime = data["scheduledTime"]
        if (isSnoozeStr == null) isSnoozeStr = data["isSnooze"]
        if (snoozeIdStr == null) snoozeIdStr = data["snoozeId"]
      }
    }

    // Deep link Uri query params
    if (medId == null && intent.data != null && isAlarmUri) {
      medId = intent.data?.getQueryParameter("medicineId")
      remId = intent.data?.getQueryParameter("reminderTimeId")
      schedTime = intent.data?.getQueryParameter("scheduledTime")
    }
    if (isSnoozeStr == null && intent.data != null && isAlarmUri) {
      isSnoozeStr = intent.data?.getQueryParameter("isSnooze")
      if (snoozeIdStr == null) snoozeIdStr = intent.data?.getQueryParameter("snoozeId")
    }

    // Sadece gerçek alarm tetiklemelerinde çalış:
    if (lockScreenReason(intent) == Reason.DOSE_ALARM) {
      // v1.7.4 (Faz 0.4): kimlik uydurma ("test-medicine") KALDIRILDI.
      // Kimliksiz bir intent (ör. tarayıcıdan gelen `ilachatirlatici://alarm`)
      // JS tarafında doğrulamayı atlayan test moduna düşüyordu. Kimlik yoksa
      // alarm penceresi de açılmaz.
      if (medId.isNullOrBlank() || remId.isNullOrBlank()) {
        Log.w(TAG, "handleAlarmIntent: medicineId/reminderTimeId yok, YOKSAYILDI")
        intent.putExtra("alarm_consumed", true)
        return
      }

      // Ox Alpha Flux v4.0 (V-01 Hardening):
      // Dış URI veya Deep Link üzerinden gelen sahte test-medicine isteklerini engelle.
      if (isAlarmUri && (medId == "test-medicine" || remId == "test-reminder")) {
        Log.w(TAG, "handleAlarmIntent: URI üzerinden sahte test-medicine tetiklemesi engellendi")
        intent.putExtra("alarm_consumed", true)
        return
      }

      // Intent'i tüketildi olarak işaretle — onResume tekrar tetiklemesin
      intent.putExtra("alarm_consumed", true)

      // Kilit ekrani ustunde goster + ekrani uyandir (keyguard dismiss YOK)
      applyAlarmWindow(Reason.DOSE_ALARM)

      val params = Arguments.createMap().apply {
        putString("medicineId", medId)
        putString("reminderTimeId", remId)
        putString("scheduledTime", schedTime ?: "")
        if (!isSnoozeStr.isNullOrEmpty()) putString("isSnooze", isSnoozeStr)
        if (!snoozeIdStr.isNullOrEmpty()) putString("snoozeId", snoozeIdStr)
      }
      AlarmModule.emitAlarmTriggered(params)
    }
  }

  /**
   * Reset screen brightness override so that Android system brightness & auto-brightness
   * are fully respected without blinding the user.
   */
  private fun resetScreenBrightnessToDefault() {
    try {
      val lp = window.attributes
      lp.screenBrightness = WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_NONE
      window.attributes = lp
    } catch (_e: Exception) {
      // ignore
    }
  }

  /**
   * Bu intent kilit ekranı penceresini açabilir mi? (AlarmReceiver / AlarmModule → isAlarmTrigger,
   * alarm deep link, notifee dokunuşu ya da fullScreenAction)
   *
   * Çıplak `medicineId` ek verisi SAYILMAZ: sistemin gösterdiği bakıcı push'una dokununca FCM,
   * hastanın ilaç kimliklerini intent'e aynen koyar.
   */
  private fun lockScreenReason(intent: Intent?): Reason? {
    if (intent == null) return null
    if (intent.getBooleanExtra("isAlarmTrigger", false)) return Reason.DOSE_ALARM
    if (isAlarmUri(intent)) {
      return LockScreenWindowRules.forAlarmLink(
        intent.data?.getQueryParameter("medicineId"),
        intent.data?.getQueryParameter("reminderTimeId")
      )
    }
    return notificationData(intent)?.let { LockScreenWindowRules.forNotification(it) }
  }

  private fun isAlarmUri(intent: Intent): Boolean =
    intent.data?.toString()?.startsWith("ilachatirlatici://alarm") == true

  /** Notifee'nin intent'e koyduğu bildirimin `data` alanları; bildirimden gelmediyse null. */
  private fun notificationData(intent: Intent): Map<String, String>? {
    val notification = intent.getBundleExtra("notification")
      ?: intent.getBundleExtra("notifee_notification")
    if (notification != null) {
      val data = notification.getBundle("data") ?: return emptyMap()
      return data.keySet().mapNotNull { key -> data.getString(key)?.let { key to it } }.toMap()
    }
    val json = intent.getStringExtra("notification")
      ?: intent.getStringExtra("notifee_notification")
      ?: return null
    return try {
      val data = org.json.JSONObject(json).optJSONObject("data") ?: return emptyMap()
      data.keys().asSequence().associateWith { data.optString(it) }
    } catch (_e: org.json.JSONException) {
      emptyMap()
    }
  }

  private fun openLockScreenWindow(intent: Intent?) {
    val reason = lockScreenReason(intent) ?: return
    applyAlarmWindow(reason)
    if (reason == Reason.SOS) {
      mainHandler.removeCallbacks(releaseOrphanSosWindow)
      mainHandler.postDelayed(releaseOrphanSosWindow, SOS_WINDOW_GRACE_MS)
    }
  }

  /**
   * Alarmi kilit ekraninin USTUNDE goster ve ekrani uyandir.
   *
   * KRITIK: Burada KeyguardManager.requestDismissKeyguard() ve FLAG_DISMISS_KEYGUARD
   * BILEREK KULLANILMAZ. Bunlar "kilidi ac" talebidir; guvenli kilitte (PIN/parola/desen)
   * sistemin cevabi parola ekranini (bouncer) alarmin ustune koymaktir ve kullanici
   * parolayi girmeden alarmi goremez. setShowWhenLocked(true) tek basina, parola
   * sormadan kilit ekranini "occlude" etmek icin yeterlidir.
   * Bu satirlari geri eklemeyin — Bug: "tam ekran bildirim kilit ekranini asamiyor".
   */
  private fun applyAlarmWindow(reason: Reason) {
    try {
      sosWindowActive = reason == Reason.SOS && (sosWindowActive || !alarmWindowActive)
      alarmWindowActive = true

      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
        setShowWhenLocked(true)
        setTurnScreenOn(true)
      }

      @Suppress("DEPRECATION")
      window.addFlags(
        WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
        WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
        WindowManager.LayoutParams.FLAG_ALLOW_LOCK_WHILE_SCREEN_ON or
        WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
      )

      acquireAlarmWakeLock()
    } catch (e: Exception) {
      Log.e(TAG, "applyAlarmWindow error", e)
    }
  }

  /**
   * Alarm bittiginde pencereyi normale dondur — uygulama kilit ekraninda gorunur kalmasin.
   */
  private fun releaseAlarmWindow() {
    try {
      alarmWindowActive = false
      sosWindowActive = false

      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
        setShowWhenLocked(false)
        setTurnScreenOn(false)
      }

      @Suppress("DEPRECATION")
      window.clearFlags(
        WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
        WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
        WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or
        WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
      )
    } catch (e: Exception) {
      Log.e(TAG, "releaseAlarmWindow error", e)
    }
  }

  /**
   * Ekrani uyandirmak icin kisa sureli WakeLock — sadece alarm yolunda alinir.
   */
  private fun acquireAlarmWakeLock() {
    try {
      val powerManager = getSystemService(Context.POWER_SERVICE) as? PowerManager ?: return
      @Suppress("DEPRECATION")
      val wakeLock = powerManager.newWakeLock(
        PowerManager.SCREEN_BRIGHT_WAKE_LOCK or
        PowerManager.ACQUIRE_CAUSES_WAKEUP or
        PowerManager.ON_AFTER_RELEASE,
        "$TAG:AlarmWakeLock"
      )
      wakeLock.acquire(ALARM_WAKE_LOCK_TIMEOUT)
    } catch (e: Exception) {
      Log.e(TAG, "acquireAlarmWakeLock error", e)
    }
  }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "main"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate {
    return ReactActivityDelegateWrapper(
          this,
          BuildConfig.IS_NEW_ARCHITECTURE_ENABLED,
          object : DefaultReactActivityDelegate(
              this,
              mainComponentName,
              fabricEnabled
          ){})
  }

  /**
    * Align the back button behavior with Android S
    * where moving root activities to background instead of finishing activities.
    * @see <a href="https://developer.android.com/reference/android/app/Activity#onBackPressed()">onBackPressed</a>
    */
  override fun invokeDefaultOnBackPressed() {
      if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.R) {
          if (!moveTaskToBack(false)) {
              // For non-root activities, use the default implementation to finish them.
              super.invokeDefaultOnBackPressed()
          }
          return
      }

      // Use the default back button implementation on Android S
      // because it's doing more than [Activity.moveTaskToBack] in fact.
      super.invokeDefaultOnBackPressed()
  }

  override fun dispatchKeyEvent(event: KeyEvent): Boolean {
    if (shouldHandleAlarmHardwareButton(event)) {
      val action = when (event.keyCode) {
        KeyEvent.KEYCODE_VOLUME_DOWN -> "mute"
        KeyEvent.KEYCODE_VOLUME_UP -> "snooze"
        else -> null
      }

      if (action != null) {
        AlarmModule.emitHardwareButtonAction(action)
        return true
      }
    }

    return super.dispatchKeyEvent(event)
  }

  private fun shouldHandleAlarmHardwareButton(event: KeyEvent): Boolean {
    if (!AlarmModule.isAlarmHardwareHandlingEnabled()) {
      return false
    }

    if (event.action != KeyEvent.ACTION_DOWN || event.repeatCount > 0) {
      return false
    }

    return event.keyCode == KeyEvent.KEYCODE_VOLUME_DOWN ||
      event.keyCode == KeyEvent.KEYCODE_VOLUME_UP
  }

}
