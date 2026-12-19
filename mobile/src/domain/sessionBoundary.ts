/**
 * Hesap/oturum siniri karari — TEK KAYNAK (saf, bagimlilik yok).
 *
 * ⚠️ NEDEN VAR
 * ══════════════════════════════════════════════════════════════════════════
 * `AuthContext` yerel veriyi yalnizca `previousUserIdRef` (BELLEKTEKI onceki
 * kullanici) bir degisiklik gosterdiginde temizliyordu. Ref her soguk
 * acilista `null` oldugu icin su zincir temizlik OLMADAN geciyordu:
 *
 *   1. A cikis yapar; `clearAllData` cokerse / surec cikis ortasinda olurse
 *      A'nin verisi cihazda ve persist edilmis `userId = A` kalir.
 *   2. Uygulama yeniden acilir; Firebase B oturumuyla gelir (ref = null).
 *   3. `previousUserId !== null` kosulu saglanmaz → temizlik YOK; A'nin
 *      ilaclari, tibbi kimligi ve bekleyen doz kayitlari B hesabinda gorunur
 *      ve B'nin buluduna yuklenir.
 *
 * Diskte kalici `userId` bu bosluğu kapatir: oturum baska bir hesaba aitse
 * temizlenir.
 *
 * Misafir (`guest_local_user`) iki yolda FARKLI davranir (mevcut davranis,
 * degistirilmedi — urun karari bekliyor):
 *   - DISKTE kalici `userId` misafirse (soguk acilis) sinir SAYILMAZ: veri
 *     temizlenmez, giris yapan hesaba tasinir.
 *   - Ayni oturumda misafirken hesaba giris yapilirsa `previousUserId`
 *     (bellekteki ref `guest_local_user`) yeni uid'den farkli oldugu icin
 *     veri TEMIZLENIR; misafir verisi hesaba tasinmaz.
 * Yani "misafirken girilen veri ilk hesaba tasinir" YALNIZCA soguk acilista
 * dogrudur.
 */

export const GUEST_USER_ID = 'guest_local_user';

export interface SessionBoundaryInput {
  /** Bellekteki onceki oturumun uid'si (soguk acilista `null`). */
  previousUserId: string | null;
  /** Diskten hidrate edilen, store'un son bildigi uid. */
  persistedUserId: string | null | undefined;
  /** Simdi giris yapan Firebase uid'si. */
  newUserId: string;
}

/** Yerel veri, yeni giris yapan hesaba AIT DEGILSE `true`. */
export function shouldClearForUserChange({
  previousUserId,
  persistedUserId,
  newUserId,
}: SessionBoundaryInput): boolean {
  if (previousUserId !== null && previousUserId !== newUserId) return true;

  return !!persistedUserId && persistedUserId !== GUEST_USER_ID && persistedUserId !== newUserId;
}
