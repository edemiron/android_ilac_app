/**
 * Firebase App Check Configuration
 *
 * App Check adds an additional layer of security to Firebase services by
 * verifying that requests originate from your authentic app. This helps
 * protect your backend resources from abuse.
 *
 * IMPORTANT: Client-side Firebase credentials (API keys, project IDs) are
 * designed to be public. Security is enforced through:
 * 1. Firebase Security Rules (Firestore, Storage, etc.)
 * 2. App Check attestation (this module)
 * 3. API key restrictions in Firebase Console
 *
 * Setup Requirements:
 * 1. Enable App Check in Firebase Console
 * 2. Register your app with reCAPTCHA Enterprise (for web builds)
 * 3. For Android: Use Play Integrity or SafetyNet provider
 * 4. For debug builds: Enable debug provider in Firebase Console
 */

import {
  CustomProvider,
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
} from 'firebase/app-check';
import { FirebaseApp } from 'firebase/app';
import { Platform } from 'react-native';
import { createScopedLogger } from '../utils/logger';

const log = createScopedLogger('AppCheck');

/**
 * Debug token for development/testing environments.
 * This token should be registered in Firebase Console under:
 * Project Settings > App Check > Apps > Manage debug tokens
 *
 * SECURITY WARNING: Never use debug tokens in production builds.
 * The __DEV__ check ensures this only runs in development.
 */
const DEBUG_TOKEN = process.env.EXPO_PUBLIC_APPCHECK_DEBUG_TOKEN;

/**
 * ReCAPTCHA Enterprise site key for web builds.
 * Obtain this from Google Cloud Console > reCAPTCHA Enterprise.
 */
const RECAPTCHA_SITE_KEY = process.env.EXPO_PUBLIC_RECAPTCHA_SITE_KEY;

/**
 * Determines if the current environment is development.
 * In Expo, __DEV__ is true during development builds.
 */
declare const __DEV__: boolean;
const isDevelopment = typeof __DEV__ !== 'undefined' && __DEV__;

/**
 * Initializes Firebase App Check for the given Firebase app instance.
 *
 * App Check behavior varies by platform:
 * - Web: Uses reCAPTCHA Enterprise for attestation
 * - Android: @react-native-firebase/app-check (Play Integrity; debug
 *   provider in __DEV__) + a CustomProvider bridge so the Firebase JS SDK
 *   (Firestore/Functions) attaches the native token. Monitoring mode only:
 *   the backend does NOT enforce App Check, it only measures it.
 *
 * @param app - The initialized Firebase app instance
 */
export function initializeFirebaseAppCheck(app: FirebaseApp): void {
  try {
    if (Platform.OS === 'web') {
      initializeWebAppCheck(app);
    } else {
      initializeMobileAppCheck(app);
    }
  } catch (error) {
    log.error('App Check initialization failed', error);
    // App Check failure should not block app startup
    // The app will still work but requests may be rejected by
    // Firestore rules that require App Check tokens
  }
}

/**
 * Initializes App Check for web platform using reCAPTCHA Enterprise.
 */
function initializeWebAppCheck(app: FirebaseApp): void {
  if (!RECAPTCHA_SITE_KEY) {
    log.warn('EXPO_PUBLIC_RECAPTCHA_SITE_KEY not configured. App Check disabled for web.');
    return;
  }

  // Enable debug mode in development for web
  if (isDevelopment && DEBUG_TOKEN) {
    // Debug token API for development only - self is the web global object
    (globalThis as Record<string, unknown>).FIREBASE_APPCHECK_DEBUG_TOKEN = DEBUG_TOKEN;
    log.debug('App Check debug mode enabled for web development');
  }

  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(RECAPTCHA_SITE_KEY),
    isTokenAutoRefreshEnabled: true,
  });

  log.debug('App Check initialized for web with reCAPTCHA Enterprise');
}

/** Fallback token lifetime when the JWT `exp` claim cannot be read. */
const FALLBACK_TOKEN_TTL_MS = 5 * 60 * 1000;

/**
 * Reads the `exp` claim of a JWT (App Check token) and returns it in epoch
 * milliseconds. Returns null for any malformed input; never throws.
 */
export function jwtExpMs(token: unknown): number | null {
  try {
    if (typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length < 2 || !parts[1]) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const payload = JSON.parse(globalThis.atob(padded)) as { exp?: unknown };
    if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) return null;
    return payload.exp * 1000;
  } catch {
    return null;
  }
}

/**
 * Initializes App Check for Android in MONITORING mode.
 *
 * 1. Native provider (@react-native-firebase/app-check): Play Integrity in
 *    release builds, debug provider in __DEV__ (the debug token must be
 *    registered in Firebase Console; value comes from
 *    EXPO_PUBLIC_APPCHECK_DEBUG_TOKEN or is generated and printed to logcat).
 * 2. JS SDK bridge: a CustomProvider that returns the native token so
 *    Firestore and Functions calls carry `X-Firebase-AppCheck`.
 *
 * Fire-and-forget: this never delays app startup and never throws. If the
 * native module is missing (jest, Expo Go) or attestation fails, the error is
 * only logged and requests simply go out without a token (the backend does not
 * enforce App Check, so nothing is rejected).
 */
function initializeMobileAppCheck(app: FirebaseApp): void {
  if (Platform.OS !== 'android') {
    log.debug('Mobile App Check: native provider is only configured for Android');
    return;
  }

  void setupAndroidAppCheck(app).catch(error => {
    log.warn('Mobile App Check setup failed; continuing without App Check', error);
  });
}

async function setupAndroidAppCheck(app: FirebaseApp): Promise<void> {
  // Lazy require: web bundles and native-less environments (jest, Expo Go)
  // never touch the native module unless this Android path actually runs.
  const rnfbAppCheck = (
    require('@react-native-firebase/app-check') as typeof import('@react-native-firebase/app-check')
  ).default;

  const provider = rnfbAppCheck().newReactNativeFirebaseAppCheckProvider();
  provider.configure({
    android: {
      provider: isDevelopment ? 'debug' : 'playIntegrity',
      // Bos string ('.env.example' kopyalandiginda) undefined'a indirgenir: RNFB native
      // tarafi yalniz `!= null` kontrol eder; '' bos secret'li DebugAppCheckProvider kurar.
      debugToken: isDevelopment && DEBUG_TOKEN ? DEBUG_TOKEN : undefined,
    },
  });
  await rnfbAppCheck().initializeAppCheck({ provider, isTokenAutoRefreshEnabled: true });

  initializeAppCheck(app, {
    provider: new CustomProvider({
      getToken: async () => {
        const { token } = await rnfbAppCheck().getToken(false);
        if (!token) {
          throw new Error('Native App Check returned an empty token');
        }
        return {
          token,
          expireTimeMillis: jwtExpMs(token) ?? Date.now() + FALLBACK_TOKEN_TTL_MS,
        };
      },
    }),
    isTokenAutoRefreshEnabled: true,
  });

  log.debug(
    `Mobile App Check initialized (${isDevelopment ? 'debug' : 'playIntegrity'}), monitoring mode`
  );
}

/**
 * Security best practices documentation for this project:
 *
 * 1. FIRESTORE SECURITY RULES (Primary Protection)
 *    - All user data requires authentication
 *    - Users can only access their own data
 *    - See firestore.rules in project root
 *
 * 2. API KEY RESTRICTIONS (Firebase Console)
 *    - Restrict API key to specific apps (package name/bundle ID)
 *    - Enable only required APIs (Firestore, Auth)
 *    - Set up application restrictions (Android SHA, iOS bundle)
 *
 * 3. APP CHECK (Additional Layer)
 *    - Provides attestation that requests come from your app
 *    - Not a replacement for Security Rules
 *    - Android: native Play Integrity token bridged into the JS SDK
 *    - Monitoring only: enforcement stays OFF until field metrics are clean
 *
 * 4. MONITORING
 *    - Enable Firebase App Check metrics
 *    - Monitor for unauthorized access attempts
 *    - Set up alerts for unusual patterns
 */
