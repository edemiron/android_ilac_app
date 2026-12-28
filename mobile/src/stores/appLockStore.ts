/**
 * Uygulama kilidinin, kök Stack'in DIŞINDA da çizilen pencerelere bildirilen hâli.
 *
 * Yalnız `AppLockLayer` yazar; `AppModal` ve sistem penceresi açan `ExpirySection` okur. Kilidin kaynağı burası değildir; kapı
 * `useSecurityGate` içindedir. Katman ekranda değilken (giriş, izin, tanıtım) kilit yok sayılır.
 */
import { create } from 'zustand';

interface AppLockState {
  /** Kapı kapalı: PIN / parmak izi bekleniyor. */
  isLocked: boolean;
  /** Kilit ekranı şu an görünüyor. Kapı kapalıyken yalnız çalan alarm için kalkar. */
  isCovering: boolean;
}

const UNLOCKED: AppLockState = { isLocked: false, isCovering: false };

export const useAppLockStore = create<AppLockState>(() => UNLOCKED);

export const setAppLockState = (state: AppLockState) => useAppLockStore.setState(state);
export const clearAppLockState = () => useAppLockStore.setState(UNLOCKED);
