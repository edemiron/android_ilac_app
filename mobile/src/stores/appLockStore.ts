/**
 * Uygulama kilidi ile kök Stack'in DIŞINDA çizilen pencerelerin birbirine bildirdiği hâl.
 *
 * Kilidi yalnız `AppLockLayer` yazar; `AppModal` ve sistem penceresi açan `ExpirySection` okur.
 * Kilidin kaynağı burası değildir; kapı `useSecurityGate` içindedir. Katman ekranda değilken
 * (giriş, izin, tanıtım) kilit yok sayılır.
 */
import { create } from 'zustand';

interface AppLockState {
  /** Kapı kapalı: PIN / parmak izi bekleniyor. */
  isLocked: boolean;
  /** Kilit ekranı şu an görünüyor. Kapı kapalıyken yalnız çalan alarm için kalkar. */
  isCovering: boolean;
}

interface SosState {
  /**
   * Bakıcıya gelen SOS çağrısı ekranda. Pencerenin kendisi yazar, `AppLockLayer` okur: sistemin
   * parmak izi penceresi her pencereyi örttüğü için kilit o sırada sorulmaz.
   */
  isSosOpen: boolean;
}

const UNLOCKED: AppLockState = { isLocked: false, isCovering: false };

export const useAppLockStore = create<AppLockState & SosState>(() => ({
  ...UNLOCKED,
  isSosOpen: false,
}));

export const setAppLockState = (state: AppLockState) => useAppLockStore.setState(state);
export const setSosOpen = (isSosOpen: boolean) => useAppLockStore.setState({ isSosOpen });
export const clearAppLockState = () => useAppLockStore.setState(UNLOCKED);
