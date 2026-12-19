/**
 * Etkilesim ozet karti — "bulunamadi" bir GUVENCE degildir.
 *
 * Eskiden kontrol hata verse bile `hasInteractions: false` donuyor ve kart
 * yesil onay gosteriyordu. Yesil onay yalnizca tam kapsamli kontrolde cikar.
 */

import { resolveInteractionSummary } from '../../screens/InteractionsScreen/interactionSummary';
import type { InteractionCheckResult } from '../../services/drugInteraction';

const base: InteractionCheckResult = {
  hasInteractions: false,
  interactions: [],
  checkedAt: '2026-11-12T00:00:00.000Z',
};

describe('resolveInteractionSummary', () => {
  it('etkilesim varsa her kapsamda tehlike tonu', () => {
    const summary = resolveInteractionSummary({
      ...base,
      hasInteractions: true,
      coverage: 'failed',
    });
    expect(summary.tone).toBe('danger');
    expect(summary.messageKey).toBe('interaction_found');
  });

  it('TAM kapsamli kontrolde etkilesim yoksa yesil onay', () => {
    const summary = resolveInteractionSummary({ ...base, coverage: 'full' });
    expect(summary.tone).toBe('safe');
    expect(summary.messageKey).toBe('interaction_none');
  });

  it('kontrol HATA verdiyse yesil onay GOSTERMEZ', () => {
    const summary = resolveInteractionSummary({ ...base, coverage: 'failed' });
    expect(summary.tone).toBe('caution');
    expect(summary.messageKey).toBe('interaction_check_failed');
  });

  it('kontrol SINIRLI kaldiysa yesil onay GOSTERMEZ', () => {
    const summary = resolveInteractionSummary({ ...base, coverage: 'limited' });
    expect(summary.tone).toBe('caution');
    expect(summary.messageKey).toBe('interaction_none_limited');
  });

  it('kapsam bilgisi yoksa temkinli davranir (sinirli sayar)', () => {
    expect(resolveInteractionSummary(base).tone).toBe('caution');
  });
});
