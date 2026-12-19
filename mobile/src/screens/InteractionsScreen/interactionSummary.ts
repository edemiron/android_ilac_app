/**
 * InteractionsScreen — saf (React Native'siz) ozet mantigi.
 */

import type { InteractionCheckResult } from '../../services/drugInteraction';
import type { TranslationKey } from '../../contexts/LanguageContext';

/**
 * Ozet kartinin tonu.
 *
 * Yesil onay YALNIZCA kontrol TAM kapsamliyken gosterilir. Kontrol sinirli
 * kaldiysa ya da hata verdiyse "etkilesim bulunamadi" bir GUVENCE degildir;
 * kart notr/uyari tonunda ve danismaya yonlendiren bir metinle cizilir.
 */
export function resolveInteractionSummary(result: InteractionCheckResult): {
  tone: 'danger' | 'safe' | 'caution';
  icon: string;
  messageKey: TranslationKey;
} {
  if (result.hasInteractions) {
    return { tone: 'danger', icon: '⚠️', messageKey: 'interaction_found' };
  }
  if (result.coverage === 'full') {
    return { tone: 'safe', icon: '✅', messageKey: 'interaction_none' };
  }
  if (result.coverage === 'failed') {
    return { tone: 'caution', icon: '❔', messageKey: 'interaction_check_failed' };
  }
  return { tone: 'caution', icon: 'ℹ️', messageKey: 'interaction_none_limited' };
}
