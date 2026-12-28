/**
 * consentPrompt — rızayı SORMA akışı.
 *
 * Kural ve kayıt `stores/consentStore.ts` içindedir. Pencereyi
 * `components/privacy/ConsentPromptHost` çizer; bu sayede kanca, ekran ve başka bir
 * pencerenin içinden aynı çağrıyla sorulabilir. Karar sonrası işler (kayıt, ilk eşitleme)
 * `consentActions.ts` içindedir: soran kodun ilaç deposuna bağlanması gerekmez.
 */
import { create } from 'zustand';
import type { ConsentKind } from '../domain/consent';
import { GUEST_USER_ID } from '../domain/sessionBoundary';
import { getActiveConsentStatus, loadConsents, useConsentStore } from '../stores/consentStore';

/** Açık olan rıza penceresi; `null` ise pencere yok. */
export const useConsentPromptStore = create<{ kind: ConsentKind | null }>(() => ({ kind: null }));

interface PendingPrompt {
  kind: ConsentKind;
  promise: Promise<boolean>;
  resolve: (granted: boolean) => void;
}

let pending: PendingPrompt | null = null;

/** Pencereyi kapatır ve bekleyen işe sonucu bildirir. */
export function closeConsentPrompt(granted: boolean): void {
  const current = pending;
  pending = null;
  useConsentPromptStore.setState({ kind: null });
  current?.resolve(granted);
}

/**
 * Rıza varsa hemen `true`; yoksa pencereyi açar ve kullanıcının kararını bekler.
 * Yalnız kullanıcının kendi başlattığı bir işte çağrılmalı (düğme, sekme).
 */
export async function requestConsent(kind: ConsentKind): Promise<boolean> {
  await loadConsents();
  const { activeUserId } = useConsentStore.getState();
  if (!activeUserId) return false;
  if (kind === 'cloudSync' && activeUserId === GUEST_USER_ID) return false;
  if (getActiveConsentStatus(kind) === 'granted') return true;

  if (pending?.kind === kind) return pending.promise;
  if (pending) closeConsentPrompt(false);

  let resolve: PendingPrompt['resolve'] = () => undefined;
  const promise = new Promise<boolean>(r => {
    resolve = r;
  });
  pending = { kind, promise, resolve };
  useConsentPromptStore.setState({ kind });
  return promise;
}
