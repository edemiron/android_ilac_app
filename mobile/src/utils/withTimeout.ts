/**
 * Sözü verilen sürede çözülmezse reddeder. Firestore yazmaları sunucu onayını
 * bekler: bağlantı koptuğunda söz ne çözülür ne reddedilir, çağıran askıda kalır.
 *
 * Alttaki işlem iptal edilmez; yalnız beklemek bırakılır.
 */
export const withTimeout = <T>(
  promise: Promise<T>,
  timeoutMs: number,
  errorMessage: string
): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | null = null;

  return Promise.race([
    promise.finally(() => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    }),
    new Promise<T>((_, reject) => {
      timer = setTimeout(() => reject(new Error(errorMessage)), timeoutMs);
    }),
  ]);
};
