/**
 * ToggleRow — Switch içeren satırın TAMAMI dokunulabilir ve tek erişilebilirlik odağıdır.
 *
 * Neden var: Native Switch 46x27dp; satır kapsayıcısı >= 48dp olsa da dokunma hedefi yalnız
 * Switch'ti (etikete ya da Switch'in 8dp üstüne dokunmak anahtarı çevirmiyordu). Burada satır
 * `TouchableOpacity` olur ve `onValueChange(!value)` çağırır.
 *
 * Çift tetikleme olmaması için içteki Switch dokunuşa kapatılır (`pointerEvents="none"`):
 * Switch'in kendi üzerine dokunmak da satıra düşer ve tek kez çevirir. Ekran okuyucuda satır
 * `switch` rolü + `checked` durumuyla tek odak noktasıdır; içteki Switch ikinci bir odak
 * olmasın diye gizlenir.
 *
 * Kullanım:
 *  - `ToggleRow`: satır içeriği (`children`) + sondaki Switch'i birlikte kurar.
 *  - `TogglePressable` + `InertControl`: Switch'in başka bir bileşenin (ör. SettingRow)
 *    düzeni içinde yer aldığı durumlar için alt yapı.
 */
import React from 'react';
import {
  Switch,
  TouchableOpacity,
  View,
  type StyleProp,
  type SwitchProps,
  type ViewStyle,
} from 'react-native';

export interface TogglePressableProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  /** Ekran okuyucunun okuyacağı ayar adı. */
  label: string;
  /** Ek açıklama (örn. satırın alt metni). */
  hint?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  children: React.ReactNode;
}

/** Tüm satırı saran, `switch` rolünde tek dokunma/odak hedefi. */
export function TogglePressable({
  value,
  onValueChange,
  label,
  hint,
  disabled = false,
  style,
  testID,
  children,
}: TogglePressableProps) {
  return (
    <TouchableOpacity
      style={style}
      onPress={() => onValueChange(!value)}
      disabled={disabled}
      activeOpacity={0.7}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked: value, disabled }}
      testID={testID}
    >
      {children}
    </TouchableOpacity>
  );
}

/**
 * Satırın içindeki denetimi dokunuşa ve ekran okuyucuya kapatır; yalnız görsel durum
 * göstergesi kalır. Üst `TogglePressable` dokunuşu ve a11y odağını üstlenir.
 */
export function InertControl({ children }: { children: React.ReactNode }) {
  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      {children}
    </View>
  );
}

export interface ToggleRowProps
  extends
    Pick<SwitchProps, 'trackColor' | 'thumbColor' | 'ios_backgroundColor'>,
    Omit<TogglePressableProps, 'children'> {
  /** Satırın Switch'ten önceki içeriği (ikon + metin). */
  children: React.ReactNode;
}

/** Satır içeriği + sondaki Switch; tüm satır Switch'i çevirir. */
export function ToggleRow({
  children,
  trackColor,
  thumbColor,
  ios_backgroundColor,
  ...pressable
}: ToggleRowProps) {
  return (
    <TogglePressable {...pressable}>
      {children}
      <InertControl>
        <Switch
          value={pressable.value}
          disabled={pressable.disabled}
          trackColor={trackColor}
          thumbColor={thumbColor}
          ios_backgroundColor={ios_backgroundColor}
        />
      </InertControl>
    </TogglePressable>
  );
}
