/**
 * Açık rıza kararı — saf kurallar (depolama ve arayüz yok).
 *
 * İki rıza AYRIDIR ve birbirinin yerine geçmez:
 *  - `ai`        : fotoğraf, ilaç listesi veya ilaç adının yapay zekâ sağlayıcısına gitmesi.
 *  - `cloudSync` : ilaç, saat, doz kaydı ve ayarların hesaba (Firestore) kopyalanması
 *                  ve bakıcıya doz bildirimi gitmesi.
 *
 * Şüphede kalınan her durum "rıza yok" demektir: kayıt yok, bozuk, başka hesaba ait
 * ya da metnin eski sürümüne verilmiş.
 */
import { z } from 'zod';
import { CONSENT_TEXT_VERSION } from '../config/legal';

export type ConsentKind = 'ai' | 'cloudSync';

/** `undecided`: sorulmadı ya da yeniden sorulmalı. `denied`: reddedildi veya geri alındı. */
export type ConsentStatus = 'undecided' | 'granted' | 'denied';

const ConsentDecisionSchema = z.object({
  granted: z.boolean(),
  /** Kararın verildiği metnin sürümü (bkz. `config/legal.ts`). */
  textVersion: z.number().int(),
  decidedAt: z.string().min(1),
});

const ConsentRecordSchema = z.object({
  /** Karar kişiye aittir; başka hesap için geçersizdir. */
  userId: z.string().min(1),
  decisions: z.object({
    ai: ConsentDecisionSchema.optional(),
    cloudSync: ConsentDecisionSchema.optional(),
  }),
});

export type ConsentDecision = z.infer<typeof ConsentDecisionSchema>;
export type ConsentRecord = z.infer<typeof ConsentRecordSchema>;

/** Diskteki metni kayda çevirir; geçersizse `null` (= rıza yok). */
export function parseConsentRecord(raw: string | null): ConsentRecord | null {
  if (!raw) return null;
  try {
    const result = ConsentRecordSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

/** Geçerli karar; metin sürümü eskiyse veya kayıt başka hesabınsa `undefined`. */
export function getValidDecision(
  record: ConsentRecord | null,
  kind: ConsentKind,
  userId: string | null | undefined
): ConsentDecision | undefined {
  if (!record || !userId || record.userId !== userId) return undefined;
  const decision = record.decisions[kind];
  return decision?.textVersion === CONSENT_TEXT_VERSION[kind] ? decision : undefined;
}

export function resolveConsentStatus(
  record: ConsentRecord | null,
  kind: ConsentKind,
  userId: string | null | undefined
): ConsentStatus {
  const decision = getValidDecision(record, kind, userId);
  if (!decision) return 'undecided';
  return decision.granted ? 'granted' : 'denied';
}

/** Kararı kayda işler. Kayıt başka hesaba aitse o hesabın kararları taşınmaz. */
export function withConsentDecision(
  record: ConsentRecord | null,
  kind: ConsentKind,
  userId: string,
  granted: boolean,
  decidedAt: string
): ConsentRecord {
  const base = record?.userId === userId ? record.decisions : {};
  return {
    userId,
    decisions: {
      ...base,
      [kind]: { granted, textVersion: CONSENT_TEXT_VERSION[kind], decidedAt },
    },
  };
}
