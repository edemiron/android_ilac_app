/**
 * consentStore — açık rızaların tek kaynağı: bellek + AsyncStorage + kapılar.
 *
 * `zustand/persist` BİLEREK kullanılmadı: persist, depo okunamadığında "yüklendi"
 * bilgisini hiç vermez ve kapıyı bekleyen çağıran askıda kalırdı. Burada okuma
 * hatası "rıza yok" sayılır ve akış devam eder.
 *
 * Kapılar (`isAiAllowed`, `isCloudSyncAllowed`) arka plan bildirim işleyicisinden de
 * çağrılır; bu yüzden React'e ve AuthContext'e bağlı değildir.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import {
  parseConsentRecord,
  resolveConsentStatus,
  withConsentDecision,
  type ConsentKind,
  type ConsentRecord,
  type ConsentStatus,
} from '../domain/consent';
import { GUEST_USER_ID } from '../domain/sessionBoundary';
import { createScopedLogger } from '../utils/logger';

const log = createScopedLogger('ConsentStore');

export const CONSENT_STORAGE_KEY = '@ilachatirlatici_consents_v1';

interface ConsentStoreState {
  record: ConsentRecord | null;
  /** Depo okundu mu? `false` iken karar bilinmiyor; soru ekranı da açılmaz. */
  isLoaded: boolean;
  /** Ön plandaki oturum. `medicineStore.setUserId` ile birlikte güncellenir. */
  activeUserId: string | null;
}

export const useConsentStore = create<ConsentStoreState>(() => ({
  record: null,
  isLoaded: false,
  activeUserId: null,
}));

let loading: Promise<void> | null = null;
/** Yazmalar sıraya girer; aynı anda verilen iki karar birbirini ezmesin. */
let writeChain: Promise<unknown> = Promise.resolve();
/** `resetConsents` ile artar; süren okuma/yazma eski hesabın rızasını geri getiremez. */
let generation = 0;

function enqueueWrite<T>(operation: () => Promise<T>): Promise<T> {
  const next = writeChain.then(operation, operation);
  writeChain = next.catch(() => undefined);
  return next;
}

export function loadConsents(): Promise<void> {
  if (useConsentStore.getState().isLoaded) return Promise.resolve();
  if (!loading) {
    const startedAt = generation;
    loading = (async () => {
      let record: ConsentRecord | null = null;
      try {
        record = parseConsentRecord(await AsyncStorage.getItem(CONSENT_STORAGE_KEY));
      } catch (error) {
        log.warn('Rıza kaydı okunamadı, rıza yok sayılıyor', error);
      }
      loading = null;
      if (startedAt === generation) useConsentStore.setState({ record, isLoaded: true });
    })();
  }
  return loading;
}

export function setActiveConsentUser(userId: string | null): void {
  useConsentStore.setState({ activeUserId: userId });
}

export function getConsentStatus(
  kind: ConsentKind,
  userId: string | null | undefined
): ConsentStatus {
  return resolveConsentStatus(useConsentStore.getState().record, kind, userId);
}

/** Ön plandaki oturumun kararı. */
export function getActiveConsentStatus(kind: ConsentKind): ConsentStatus {
  return getConsentStatus(kind, useConsentStore.getState().activeUserId);
}

/**
 * Kararı kaydeder. Diske yazılamazsa hata fırlatır; iki yönde de güvenli tarafta kalınır:
 * rıza verme yazılamadıysa VERİLMEMİŞ sayılır, geri alma ise bellekte hemen geçerlidir.
 */
export async function setConsent(
  kind: ConsentKind,
  userId: string,
  granted: boolean
): Promise<void> {
  const decidedAt = new Date().toISOString();
  const startedAt = generation;
  const apply = () =>
    useConsentStore.setState(state => ({
      record: withConsentDecision(state.record, kind, userId, granted, decidedAt),
    }));

  if (!granted && useConsentStore.getState().isLoaded) apply();

  await loadConsents();
  await enqueueWrite(async () => {
    if (startedAt !== generation) return;
    if (!granted) apply();
    const next = withConsentDecision(
      useConsentStore.getState().record,
      kind,
      userId,
      granted,
      decidedAt
    );
    try {
      await AsyncStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next));
    } catch (error) {
      // Diskte eski "izin verildi" kalırsa rıza yeniden açılışta geri gelirdi; kaydı silmek
      // onu "sorulmadı" durumuna döndürür.
      if (!granted) await AsyncStorage.removeItem(CONSENT_STORAGE_KEY);
      throw error;
    }
    if (granted && startedAt === generation) apply();
  });
}

/** Çıkış, hesap değişimi, "tüm verileri sil" ve hesap silmede çağrılır. */
export async function resetConsents(): Promise<void> {
  generation += 1;
  loading = null;
  useConsentStore.setState({ record: null, isLoaded: true });
  await enqueueWrite(() => AsyncStorage.removeItem(CONSENT_STORAGE_KEY));
}

/** Yapay zekâ sağlayıcısına istek atılabilir mi? Oturum bilinmiyorsa hayır. */
export async function isAiAllowed(): Promise<boolean> {
  await loadConsents();
  return getActiveConsentStatus('ai') === 'granted';
}

/** Bu kullanıcının sağlık verisi buluta yazılabilir/okunabilir mi? Misafirde her zaman hayır. */
export async function isCloudSyncAllowed(userId: string | null | undefined): Promise<boolean> {
  if (!userId || userId === GUEST_USER_ID) return false;
  await loadConsents();
  return getConsentStatus('cloudSync', userId) === 'granted';
}

/**
 * Yalnız testler: uygulamanın yeniden açılmasını taklit eder (disk kalır, bellek gider).
 * @internal
 */
export function __reloadConsentsForTests(): void {
  generation += 1;
  loading = null;
  writeChain = Promise.resolve();
  useConsentStore.setState({ record: null, isLoaded: false, activeUserId: null });
}
