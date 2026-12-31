/**
 * Açık "ilaç ekle / düzenle" formunun kaydı.
 *
 * Yazı boyutu gibi bir ayar değişince Android `MainActivity`yi yeniden kurar: süreç yaşar, React
 * ağacı ve gezinme durumu gider. Çalan alarmda olduğu gibi (`notifications/alarmDedup.ts` →
 * EKRANDAKİ ALARM) ekran kendi kaydını tutar, yeni ağaç formu buradan geri açar.
 *
 * Yalnız bellektedir: süreç ölünce taslak da gider, diske yazılmaz.
 */
import { CommonActions, type NavigationContainerRef } from '@react-navigation/native';

import type { RootStackParamList } from '../types';

type FormParams = RootStackParamList['AddMedicine'];

/** route.key → formu geri açacak parametreler; en son açılan form sonda durur. */
const openForms = new Map<string, FormParams>();

export function rememberMedicineForm(routeKey: string, params: FormParams): void {
  openForms.set(routeKey, params);
}

export function forgetMedicineForm(routeKey: string): void {
  openForms.delete(routeKey);
}

/** Oturum kapanınca: bir kişinin taslağı sonra giriş yapana açılmaz. */
export function forgetAllMedicineForms(): void {
  openForms.clear();
}

/** Önceki ağaçta açık kalan formu geri açar; üstte ekran (çalan alarm) varsa onun altına koyar. */
export function reopenMedicineForm(
  navigation: Pick<NavigationContainerRef<RootStackParamList>, 'getRootState' | 'dispatch'> | null
): void {
  const params = [...openForms.values()].pop();
  if (!navigation || !params) return;
  openForms.clear();

  // Hedef açıkça kök yığın: `dispatch(state => …)` odaktaki alt sekmelerin durumunu verirdi.
  const root = navigation.getRootState();
  const main = root.routes.find(route => route.name === 'Main') ?? { name: 'Main' };
  const others = root.routes.filter(route => route.name !== 'Main');
  const routes = [main, { name: 'AddMedicine', params }, ...others];
  const reset = CommonActions.reset({ ...root, routes, index: routes.length - 1 });
  navigation.dispatch({ ...reset, target: root.key });
}
