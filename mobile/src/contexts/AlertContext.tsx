import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
  type ComponentProps,
  type ReactNode,
} from 'react';
import CustomAlert, { AlertType, AlertButton, AlertItem } from '../components/common/CustomAlert';
import { useAppLockStore } from '../stores/appLockStore';

interface AlertOptions {
  /** Kutuyu yanıtlanmadan kapatabilecek yer verir: `hideAlert(id)`. */
  id?: string;
  type?: AlertType;
  title: string;
  message?: string;
  items?: AlertItem[];
  buttons?: AlertButton[];
  /** `false`: geri tuşu kutuyu kapatmaz, yalnız düğmeleri kapatır. */
  cancelable?: boolean;
}

interface AlertContextType {
  showAlert: (options: AlertOptions) => void;
  showConfirm: (
    title: string,
    message: string,
    onConfirm: () => void,
    options?: {
      confirmText?: string;
      cancelText?: string;
      destructive?: boolean;
    }
  ) => void;
  showError: (title: string, message?: string) => void;
  showSuccess: (title: string, message?: string) => void;
  showWarning: (title: string, message?: string, onOk?: () => void) => void;
  showInfo: (title: string, message?: string) => void;
  /** `id` verilirse yalnız o kutuyu kapatır; yerini başka bir uyarı aldıysa ona dokunmaz. */
  hideAlert: (id?: string) => void;
}

const AlertContext = createContext<AlertContextType | undefined>(undefined);

/**
 * Kilit açılınca bütün pencereler aynı anda geri gelir ve Android sıralarını korumaz. Uyarı bir
 * sonraki çizimde gösterilir; yoksa üstünde açıldığı pencerenin arkasında kalıyordu.
 */
function TopmostAlert({ visible, ...props }: ComponentProps<typeof CustomAlert>) {
  const isLocked = useAppLockStore(state => state.isLocked);
  const [areWindowsBack, setAreWindowsBack] = useState(!isLocked);
  useEffect(() => setAreWindowsBack(!isLocked), [isLocked]);

  return <CustomAlert {...props} visible={visible && areWindowsBack} />;
}

export function AlertProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false);
  const [alertOptions, setAlertOptions] = useState<AlertOptions>({
    type: 'info',
    title: '',
  });

  const shownIdRef = useRef<string | undefined>(undefined);
  shownIdRef.current = alertOptions.id;
  const hideAlert = useCallback((id?: string) => {
    if (id !== undefined && id !== shownIdRef.current) return;
    setVisible(false);
  }, []);

  const showAlert = useCallback((options: AlertOptions) => {
    setAlertOptions(options);
    setVisible(true);
  }, []);

  const showConfirm = useCallback(
    (
      title: string,
      message: string,
      onConfirm: () => void,
      options?: {
        confirmText?: string;
        cancelText?: string;
        destructive?: boolean;
      }
    ) => {
      setAlertOptions({
        type: 'confirm',
        title,
        message,
        buttons: [
          {
            text: options?.cancelText || 'İptal',
            style: 'cancel',
            onPress: hideAlert,
          },
          {
            text: options?.confirmText || 'Tamam',
            style: options?.destructive ? 'destructive' : 'default',
            onPress: () => {
              onConfirm();
              hideAlert();
            },
          },
        ],
      });
      setVisible(true);
    },
    [hideAlert]
  );

  const showError = useCallback((title: string, message?: string) => {
    setAlertOptions({
      type: 'error',
      title,
      message,
      buttons: [{ text: 'Tamam', onPress: () => setVisible(false) }],
    });
    setVisible(true);
  }, []);

  const showSuccess = useCallback((title: string, message?: string) => {
    setAlertOptions({
      type: 'success',
      title,
      message,
      buttons: [{ text: 'Tamam', onPress: () => setVisible(false) }],
    });
    setVisible(true);
  }, []);

  const showWarning = useCallback((title: string, message?: string, onOk?: () => void) => {
    setAlertOptions({
      type: 'warning',
      title,
      message,
      buttons: [
        {
          text: 'Tamam',
          onPress: () => {
            onOk?.();
            setVisible(false);
          },
        },
      ],
    });
    setVisible(true);
  }, []);

  const showInfo = useCallback((title: string, message?: string) => {
    setAlertOptions({
      type: 'info',
      title,
      message,
      buttons: [{ text: 'Tamam', onPress: () => setVisible(false) }],
    });
    setVisible(true);
  }, []);

  return (
    <AlertContext.Provider
      value={{
        showAlert,
        showConfirm,
        showError,
        showSuccess,
        showWarning,
        showInfo,
        hideAlert,
      }}
    >
      {children}
      <TopmostAlert
        visible={visible}
        type={alertOptions.type}
        title={alertOptions.title}
        message={alertOptions.message}
        items={alertOptions.items}
        buttons={alertOptions.buttons}
        cancelable={alertOptions.cancelable}
        onClose={hideAlert}
      />
    </AlertContext.Provider>
  );
}

export function useAlert() {
  const context = useContext(AlertContext);
  if (!context) {
    throw new Error('useAlert must be used within an AlertProvider');
  }
  return context;
}
