/**
 * reduceMotion — Sistem "Animasyonları kaldır / hareketi azalt" tercihi.
 *
 * React dışı kod (LayoutAnimation çağrıları, olay işleyicileri) için senkron okuma sağlar;
 * bileşenler için hook: `hooks/useReduceMotion.ts`.
 *
 * Yalnızca DEKORATİF hareketi kapatmak içindir. Alarm sesi, titreşim ve TTS bu tercihten
 * etkilenmez.
 */

import { AccessibilityInfo, LayoutAnimation } from 'react-native';
import type { LayoutAnimationConfig } from 'react-native';

let cached = false;
let initialized = false;

/**
 * Sistem tercihini bir kez okur ve değişikliklere abone olur. İdempotent.
 * Abonelik uygulama ömrü boyunca yaşar (tek, modül düzeyinde dinleyici).
 */
export function initReduceMotion(): void {
  if (initialized) return;
  initialized = true;
  try {
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then((v: boolean) => {
        cached = v;
      })
      .catch(() => {
        /* varsayılan false */
      });
  } catch {
    /* AccessibilityInfo yoksa (test/mock) varsayılan false */
  }
  try {
    AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v: boolean) => {
      cached = v;
    });
  } catch {
    /* varsayılan false */
  }
}

/** Son bilinen sistem tercihi (ilk çağrıda okumayı başlatır; çözülene dek false). */
export function isReduceMotionEnabledSync(): boolean {
  initReduceMotion();
  return cached;
}

/**
 * `LayoutAnimation.configureNext` sarmalayıcısı: hareket azaltma açıkken animasyonu atlar,
 * böylece düzen değişikliği anında uygulanır. LayoutAnimation yoksa sessizce çıkar.
 */
export function configureLayoutAnimation(config?: LayoutAnimationConfig): void {
  initReduceMotion();
  if (cached) return;
  if (!LayoutAnimation || typeof LayoutAnimation.configureNext !== 'function') return;
  LayoutAnimation.configureNext(config ?? LayoutAnimation.Presets.easeInEaseOut);
}
