import { getValidDecision, type ConsentKind, type ConsentStatus } from '../domain/consent';
import { useConsentStore } from '../stores/consentStore';

/** Ön plandaki oturumun rıza durumu; karar değişince ekran kendiliğinden güncellenir. */
export function useConsentStatus(kind: ConsentKind): {
  status: ConsentStatus;
  decidedAt?: string;
} {
  const decision = useConsentStore(state =>
    getValidDecision(state.record, kind, state.activeUserId)
  );
  if (!decision) return { status: 'undecided' };
  return { status: decision.granted ? 'granted' : 'denied', decidedAt: decision.decidedAt };
}
