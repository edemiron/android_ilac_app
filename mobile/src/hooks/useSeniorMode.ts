import { useMedicineStore } from '../stores/medicineStore';

/**
 * Kolay Mod (Ayarlar > Erişilebilirlik > "Büyük Yazı & Butonlar") açık mı?
 *
 * Kolay Mod'a bağlı tüm bileşenlerin TEK kaynağı: yazı/düğme büyütme kararı
 * burada okunan bayrağa kapılıdır. Ayar yoksa ya da `true` değilse `false`
 * döner, yani varsayılan görünüm değişmez.
 */
export function useSeniorMode(): boolean {
  return useMedicineStore(state => state.settings?.seniorModeEnabled === true);
}
