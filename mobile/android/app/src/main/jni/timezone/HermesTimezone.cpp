#include <hermes/hermes.h>
#include <jni.h>

// `HermesTimezone.kt` çağırır; yalnız JS kuyruğundan.
extern "C" JNIEXPORT void JNICALL
Java_com_ilachatirlatici_HermesTimezone_resetCache(JNIEnv*, jobject, jlong runtimePointer) {
    auto* runtime = reinterpret_cast<facebook::jsi::Runtime*>(runtimePointer);
    if (auto* hermes = facebook::jsi::castInterface<facebook::hermes::IHermes>(runtime)) {
        hermes->resetTimezoneCache();
    }
}
