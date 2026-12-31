package com.ilachatirlatici

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.jstasks.HeadlessJsTaskContext

/**
 * Arka plan (HeadlessJS) görevinin bittiğini native tarafa bildirir.
 *
 * React Native 0.81 yeni mimaride kendi `HeadlessJsTaskSupport` modülünü kaydetmiyor
 * (`CoreReactPackage`). JS modülü bulamayınca hata vermeden geçiyor; her görev zaman aşımına
 * kadar "çalışıyor" sayılıyor, hizmet ve işlemci kilidi boşuna 1-2 dakika açık kalıyordu.
 * Bu modül aynı adla onun yerine geçer.
 *
 * React Native 0.86'da düzeltildi (facebook/react-native 2d78a39). Yükseltince SİL;
 * `headlessTaskFinish.contract.test.ts` o gün kırılarak hatırlatır.
 */
class HeadlessTaskFinishModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = NAME

    @ReactMethod
    fun notifyTaskFinished(taskId: Double) {
        // Süresi dolup kapanmış görevde `finishTask` bir şey yapmaz.
        HeadlessJsTaskContext.getInstance(reactApplicationContext).finishTask(taskId.toInt())
    }

    @ReactMethod
    fun notifyTaskRetry(taskId: Double, promise: Promise) {
        val tasks = HeadlessJsTaskContext.getInstance(reactApplicationContext)
        val id = taskId.toInt()
        promise.resolve(tasks.isTaskRunning(id) && tasks.retryTask(id))
    }

    companion object {
        const val NAME = "HeadlessJsTaskSupport"
    }
}
