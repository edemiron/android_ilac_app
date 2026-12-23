/**
 * Ikon glifleri icin ortak erisilebilirlik varsayilanlari.
 *
 * NEDEN: react-native-vector-icons (v10) ikon glifini (U+E000-U+F8FF, ozel kullanim
 * alani) bir <Text> icinde cizer ve bu Text erisilebilirlik agacinda kalir. Etiketsiz
 * kaplarda TalkBack glifi "\uf103, Ilac Ekle" gibi dokunulmus metne katar. Uygulamada
 * 130'dan fazla dogrudan ikon importu oldugu icin tek tek cagri yerine Icon sinif
 * bilesenlerinin defaultProps'u yamalanir (React 19'da sinif defaultProps hala desteklenir;
 * Icon `...props` ile Text'e yayar). Ikonlar yalniz gorseldir; anlam ust kapin
 * accessibilityLabel/metninden gelir.
 *
 * DIKKAT: Yeni bir ikon ailesi (ornegin Feather, MaterialIcons) import edilirse buradaki
 * `applyIconA11yDefaults` listesine eklenmelidir, aksi halde o ailenin glifleri okunur.
 *
 * Yalniz gorsel katmanda (App.tsx) yuklenir; alarm arka plan girisine (index.ts) eklenmez.
 */
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

export const ICON_A11Y_DEFAULTS = {
  accessible: false,
  importantForAccessibility: 'no-hide-descendants',
  accessibilityElementsHidden: true,
} as const;

/**
 * Verilen ikon sinif bilesenlerinin defaultProps'una a11y gizleme props'larini ekler.
 * Mevcut varsayilanlar (size, allowFontScaling) korunur; islem idempotenttir.
 * @returns Yamalanan bilesen sayisi (jest mock'u gibi fonksiyon olmayanlar atlanir).
 */
export function applyIconA11yDefaults(components: readonly unknown[]): number {
  let patched = 0;
  for (const component of components) {
    if (typeof component !== 'function') continue; // jest mock'u string olabilir
    const iconClass = component as { defaultProps?: Record<string, unknown> };
    iconClass.defaultProps = { ...(iconClass.defaultProps ?? {}), ...ICON_A11Y_DEFAULTS };
    patched++;
  }
  return patched;
}

applyIconA11yDefaults([Ionicons, MaterialCommunityIcons]);
