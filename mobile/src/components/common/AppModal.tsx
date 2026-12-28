/**
 * Uygulamadaki her pencerenin tabanı: React Native `Modal`'ın kilide uyan hâli.
 *
 * Android `Modal`'ı ayrı bir pencerede açar; ana pencerede çizilen kilit ekranı onu örtemez.
 * Pencere bu yüzden kilitliyken hiç çizilmez, kilit açılınca geri gelir. `visible` değişmediği
 * için pencereyi açan bileşen bunu fark etmez ve kendi durumunu korur; ama pencerenin İÇİNDEKİ
 * bileşenler yeniden kurulur. Kaybolmaması gereken taslak pencerenin dışında tutulmalıdır.
 *
 * `react-native`'den doğrudan `Modal` almak ESLint'te yasaktır.
 */
import React, { createContext, useContext } from 'react';
// eslint-disable-next-line no-restricted-syntax -- kilide uyan pencerenin kendisi
import { Modal, type ModalProps } from 'react-native';

import { useAppLockStore } from '../../stores/appLockStore';

/**
 * Pencere kime ait?
 * - `app`: kapı kapalıyken görünmez.
 * - `alarm`: çalan alarm ekranınındır; alarm gibi PIN'siz kullanılır, alarm örtülünce gizlenir.
 * - `sos`: bakıcıya gelen acil çağrıdır; PIN'siz kullanılır, her zaman görünür.
 * - `lock`: kilit ekranının kendi uyarısıdır; her zaman görünür.
 */
export type ModalOwner = 'app' | 'alarm' | 'sos' | 'lock';
export const ModalOwnerContext = createContext<ModalOwner>('app');

export function AppModal({ visible = true, ...props }: ModalProps) {
  const owner = useContext(ModalOwnerContext);
  const isHiddenByLock = useAppLockStore(
    state => (owner === 'app' && state.isLocked) || (owner === 'alarm' && state.isCovering)
  );

  return <Modal {...props} visible={visible && !isHiddenByLock} />;
}
