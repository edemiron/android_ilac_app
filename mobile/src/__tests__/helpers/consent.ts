/* global setImmediate */
import type { ConsentKind } from '../../domain/consent';
import { withConsentDecision } from '../../domain/consent';
import { closeConsentPrompt, useConsentPromptStore } from '../../services/consentPrompt';
import { useConsentStore } from '../../stores/consentStore';

/**
 * Rızanın verilmiş olduğu durumu kurar. Varsayılan "rıza yok" olduğu için, konusu rıza
 * olmayan ama yapay zekâya ya da buluta giden testler bunu açıkça çağırmalıdır.
 */
export function grantConsent(kinds: ConsentKind | ConsentKind[], userId = 'test-user'): void {
  const record = [kinds]
    .flat()
    .reduce<ReturnType<
      typeof withConsentDecision
    > | null>((acc, kind) => withConsentDecision(acc, kind, userId, true, '2026-12-27T00:00:00.000Z'), null);
  useConsentStore.setState({ record, isLoaded: true, activeUserId: userId });
}

/** Rızanın geri alınmış olduğu durum. */
export function revokeConsent(kind: ConsentKind, userId = 'test-user'): void {
  const record = withConsentDecision(null, kind, userId, false, '2026-12-27T00:00:00.000Z');
  useConsentStore.setState({ record, isLoaded: true, activeUserId: userId });
}

/** Açılan rıza penceresini bekler ve yanıtlar; pencere açılmadıysa test düşer. */
export async function answerPromptWith(granted: boolean): Promise<void> {
  await new Promise(resolve => setImmediate(resolve));
  expect(useConsentPromptStore.getState().kind).not.toBeNull();
  closeConsentPrompt(granted);
  await new Promise(resolve => setImmediate(resolve));
}
