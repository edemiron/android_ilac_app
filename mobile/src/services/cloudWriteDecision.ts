/**
 * "Bu kayit buluta yazilmali mi?" kararinin TEK KAYNAGI (saf, Firestore'suz).
 *
 * ⚠️ NEDEN VAR
 * ══════════════════════════════════════════════════════════════════════════
 * `firestoreSync` "sadece degiseni yaz" demek icin
 * `JSON.stringify(existing.data()) !== JSON.stringify(local)` kullaniyordu.
 * Bu karsilastirma pratikte HIC esit cikmiyordu:
 *   - buluttaki `updatedAt` bir Firestore Timestamp'i, yereldeki ISO string;
 *   - alan SIRASI farkli olabiliyor (JSON.stringify siraya duyarli);
 *   - yerelde `undefined` olan alanlar bulutta hic yok.
 *
 * Sonuc: her `syncToCloud` TUM ilaclari yeniden yazip `updatedAt`'i "simdi"
 * yapiyordu. Uzun suredir acilmamis (bayat) bir cihazda TEK bir ayar
 * degisikligi bile, diger cihazin daha yeni duzenlemesini bayat veriyle ve
 * "daha yeni" damgayla EZIYORDU — sessiz veri kaybi (doz, saat, stok).
 *
 * Yeni kural:
 *   1. Icerik ayniysa yazma.
 *   2. Icerik farkli ama BULUTTAKI kayit daha yeniyse yazma — bulut kazanir,
 *      bir sonraki `syncFromCloud` onu bu cihaza getirir.
 *   3. Aksi halde yaz.
 */

export type CloudWriteDecision = 'write' | 'skip-same' | 'skip-cloud-newer';

/** Karsilastirmada yok sayilan alanlar (senkron damgalari, icerik degil). */
const IGNORED_KEYS: ReadonlySet<string> = new Set(['updatedAt']);

/** Firestore Timestamp | {seconds} | ISO string | Date | sayi -> epoch ms (yoksa null). */
export function toEpochMs(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (value instanceof Date) {
    const time = value.getTime();
    return Number.isNaN(time) ? null : time;
  }
  if (typeof value === 'string') {
    const time = new Date(value).getTime();
    return Number.isNaN(time) ? null : time;
  }
  if (typeof value === 'object') {
    const candidate = value as {
      toDate?: () => Date;
      seconds?: number;
      _seconds?: number;
    };
    if (typeof candidate.toDate === 'function') {
      try {
        return toEpochMs(candidate.toDate());
      } catch (_e) {
        return null;
      }
    }
    if (typeof candidate.seconds === 'number') return candidate.seconds * 1000;
    if (typeof candidate._seconds === 'number') return candidate._seconds * 1000;
  }
  return null;
}

/**
 * Icerik karsilastirmasi icin kanonik bicim: anahtarlar sirali, `undefined`
 * atilmis, zaman damgalari ISO string'e cevrilmis.
 */
function canonicalize(value: unknown, isRoot: boolean): unknown {
  if (value === null || value === undefined) return null;
  if (Array.isArray(value)) return value.map(item => canonicalize(item, false));
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (typeof (record as { toDate?: unknown }).toDate === 'function') {
      const ms = toEpochMs(record);
      return ms === null ? null : new Date(ms).toISOString();
    }
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      if (isRoot && IGNORED_KEYS.has(key)) continue;
      const entry = record[key];
      if (entry === undefined) continue;
      result[key] = canonicalize(entry, false);
    }
    return result;
  }
  return value;
}

/** Iki kayit ICERIK olarak ayni mi (alan sirasi, `undefined` ve `updatedAt` haric)? */
export function hasSameContent(cloud: unknown, local: unknown): boolean {
  return JSON.stringify(canonicalize(cloud, true)) === JSON.stringify(canonicalize(local, true));
}

/**
 * Yerel kaydi buluta yazip yazmayacagina karar verir.
 *
 * @param cloud Buluttaki mevcut dokumanin verisi; dokuman yoksa `undefined`.
 * @param local Yazilmak istenen yerel kayit.
 */
export function decideCloudWrite(cloud: unknown, local: unknown): CloudWriteDecision {
  if (cloud === undefined || cloud === null) return 'write';
  if (hasSameContent(cloud, local)) return 'skip-same';

  const cloudUpdatedAt = toEpochMs((cloud as { updatedAt?: unknown }).updatedAt);
  const localUpdatedAt = toEpochMs((local as { updatedAt?: unknown } | null)?.updatedAt);

  // Yalnizca IKI tarafta da gecerli bir damga varsa "bulut daha yeni" denebilir.
  // Damgasi olmayan kayit turlerinde (hatirlatma, doz logu) eski davranis
  // korunur: icerik farkliysa yazilir.
  if (cloudUpdatedAt !== null && localUpdatedAt !== null && cloudUpdatedAt > localUpdatedAt) {
    return 'skip-cloud-newer';
  }
  return 'write';
}
