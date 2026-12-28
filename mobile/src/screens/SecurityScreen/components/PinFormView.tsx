/**
 * PinFormView — 2026 Modern PIN Oluşturma & Değiştirme Formu
 *
 * 2026 Sağlık & Güvenlik UI Standartları:
 * - Tek başlık: ortak ScreenHeader (geri düğmesi dahil)
 * - 6 Haneli interaktif basamak kutucukları (Pill Boxes [ ● ][ ● ][ ● ][ · ][ · ][ · ])
 * - Aktif basamak odaklanma efekti (Teal Glow)
 * - Canlı PIN güç analizi ve anlık eşleşme rozetleri (Real-time Validation)
 * - Göz (Göster/Gizle) ergonomisi
 * - Büyük, erişilebilir dokunmatik butonlar (WCAG AAA)
 */

import { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type { PinMode } from '../hooks/useSecurityController';
import type { ThemeColors } from '../../../contexts/ThemeContext';
import { withAlpha, ALPHA } from '../../../utils/colors';
import { MIN_FONT_SIZE } from '../../../theme/a11y';
import { ClinicalButton } from '../../../components/common/ClinicalButton';
import { ScreenHeader } from '../../../components/common/ScreenHeader';
import { primaryTintInk } from '../../../theme/primaryTint';

const WEAK_PINS = [
  '123456',
  '654321',
  '000000',
  '111111',
  '222222',
  '333333',
  '444444',
  '555555',
  '666666',
  '777777',
  '888888',
  '999999',
  '123123',
  '121212',
];

interface PinFormViewProps {
  pinMode: PinMode;
  onBack: () => void;
  pin: string;
  onChangePin: (text: string) => void;
  confirmPin: string;
  onChangeConfirmPin: (text: string) => void;
  oldPin: string;
  onChangeOldPin: (text: string) => void;
  showPin: boolean;
  onToggleShowPin: () => void;
  hasPin: boolean;
  onSave: () => void;
  onRemovePin: () => void;
  colors: ThemeColors;
  language: string;
}

interface PinDigitRowProps {
  value: string;
  onChangeText: (text: string) => void;
  showPin: boolean;
  colors: ThemeColors;
  isFocused: boolean;
  onFocus: () => void;
}

function PinDigitRow({
  value,
  onChangeText,
  showPin,
  colors,
  isFocused,
  onFocus,
}: PinDigitRowProps) {
  const inputRef = useRef<TextInput>(null);

  const handleBoxPress = () => {
    onFocus();
    inputRef.current?.focus();
  };

  const digits = Array.from({ length: 6 }, (_, index) => {
    const char = value[index];
    const isCurrentActive = isFocused && index === value.length;
    const isFilled = Boolean(char);

    return (
      <View
        key={index}
        style={[
          styles.digitBox,
          {
            backgroundColor: isFilled ? withAlpha(colors.primary, 0.08) : colors.inputBackground,
            borderColor: isCurrentActive
              ? colors.primary
              : isFilled
                ? withAlpha(colors.primary, 0.4)
                : withAlpha(colors.text, 0.15),
          },
          isCurrentActive && {
            borderWidth: 2,
            shadowColor: colors.primary,
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.35,
            shadowRadius: 6,
            elevation: 3,
          },
        ]}
      >
        {isFilled ? (
          showPin ? (
            <Text style={[styles.digitText, { color: colors.text }]}>{char}</Text>
          ) : (
            <View style={[styles.bulletDot, { backgroundColor: colors.primary }]} />
          )
        ) : isCurrentActive ? (
          <View style={[styles.cursorBar, { backgroundColor: colors.primary }]} />
        ) : null}
      </View>
    );
  });

  return (
    <TouchableOpacity activeOpacity={1} onPress={handleBoxPress} style={styles.digitRowContainer}>
      <View style={styles.digitRow}>{digits}</View>
      <TextInput
        ref={inputRef}
        style={styles.hiddenInput}
        value={value}
        onChangeText={text => {
          const clean = text.replace(/[^0-9]/g, '').slice(0, 6);
          onChangeText(clean);
        }}
        keyboardType="number-pad"
        // Alan görünmez ama düz metin kalırsa ekran okuyucu ve klavye PIN'i okuyabilir.
        secureTextEntry={!showPin}
        importantForAutofill="no"
        maxLength={6}
        autoFocus={isFocused}
        onFocus={onFocus}
        caretHidden
      />
    </TouchableOpacity>
  );
}

export function PinFormView({
  pinMode,
  onBack,
  pin,
  onChangePin,
  confirmPin,
  onChangeConfirmPin,
  oldPin,
  onChangeOldPin,
  showPin,
  onToggleShowPin,
  hasPin,
  onSave,
  onRemovePin,
  colors,
  language,
}: PinFormViewProps) {
  const isTr = language === 'tr';
  const [activeField, setActiveField] = useState<'old' | 'pin' | 'confirm'>(
    pinMode === 'change' ? 'old' : 'pin'
  );

  const isWeak = WEAK_PINS.includes(pin);
  const isPinComplete = pin.length === 6;
  const isConfirmComplete = confirmPin.length === 6;
  const isMatch = isPinComplete && isConfirmComplete && pin === confirmPin;
  const isMismatch = isConfirmComplete && pin !== confirmPin;
  const isOldPinValid = pinMode !== 'change' || oldPin.length === 6;

  const canSave = isPinComplete && isMatch && !isWeak && isOldPinValid;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      {/* 1. Üst başlık: ortak ScreenHeader (geri düğmesi 48dp, etiket "Geri Dön") */}
      <ScreenHeader
        title={
          pinMode === 'create'
            ? isTr
              ? '6 haneli PIN belirleyin'
              : 'Set 6-digit PIN'
            : isTr
              ? 'PIN kodunu değiştirin'
              : 'Change PIN code'
        }
        subtitle={
          isTr
            ? 'Sağlık verilerinizi ve uygulama açılışını korumak için kullanılır.'
            : 'Protects your health data and locks the app.'
        }
        showBack
        onBack={onBack}
        backLabel={isTr ? 'Geri Dön' : 'Go back'}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* 2. PIN Giriş Kartı */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.card,
              borderColor: withAlpha(colors.text, ALPHA.veil),
            },
          ]}
        >
          {/* Göster / Gizle Butonu */}
          <View style={styles.cardTopRow}>
            <View style={styles.shieldBadge}>
              <Ionicons name="shield-checkmark" size={16} color={colors.primaryText} />
              <Text style={[styles.shieldBadgeText, { color: colors.primaryText }]}>
                {isTr ? 'PIN bu cihazda saklanır' : 'PIN stays on this device'}
              </Text>
            </View>

            <ClinicalButton
              title={showPin ? (isTr ? 'Gizle' : 'Hide') : isTr ? 'Göster' : 'Show'}
              icon={showPin ? 'eye-off-outline' : 'eye-outline'}
              variant="secondary"
              size="sm"
              onPress={onToggleShowPin}
            />
          </View>

          {/* A) MEVCUT PIN (Sadece Değiştir Modunda) */}
          {pinMode === 'change' && (
            <View style={styles.fieldSection}>
              <View style={styles.labelRow}>
                <Text style={[styles.fieldLabel, { color: colors.text }]}>
                  {isTr ? 'Mevcut PIN' : 'Current PIN'}
                </Text>
                <Text style={[styles.counterText, { color: colors.textSecondary }]}>
                  {oldPin.length}/6
                </Text>
              </View>
              <PinDigitRow
                value={oldPin}
                onChangeText={onChangeOldPin}
                showPin={showPin}
                colors={colors}
                isFocused={activeField === 'old'}
                onFocus={() => setActiveField('old')}
              />
            </View>
          )}

          {/* B) YENİ PIN */}
          <View style={styles.fieldSection}>
            <View style={styles.labelRow}>
              <Text style={[styles.fieldLabel, { color: colors.text }]}>
                {pinMode === 'change'
                  ? isTr
                    ? 'Yeni PIN'
                    : 'New PIN'
                  : isTr
                    ? 'Güvenlik PIN’i'
                    : 'Security PIN'}
              </Text>
              <Text style={[styles.counterText, { color: colors.textSecondary }]}>
                {pin.length}/6
              </Text>
            </View>
            <PinDigitRow
              value={pin}
              onChangeText={onChangePin}
              showPin={showPin}
              colors={colors}
              isFocused={activeField === 'pin'}
              onFocus={() => setActiveField('pin')}
            />

            {/* PIN Güç Bildirimi */}
            {isPinComplete && (
              <View
                style={[
                  styles.badgeRow,
                  {
                    backgroundColor: isWeak
                      ? withAlpha(colors.error, 0.12)
                      : withAlpha(colors.success, 0.12),
                  },
                ]}
              >
                <Ionicons
                  name={isWeak ? 'alert-circle' : 'checkmark-circle'}
                  size={16}
                  color={isWeak ? colors.error : colors.success}
                />
                <Text
                  style={[
                    styles.badgeText,
                    {
                      color: isWeak ? colors.error : colors.successText,
                    },
                  ]}
                >
                  {isWeak
                    ? isTr
                      ? 'Zayıf PIN: 123456 gibi ardışık veya aynı rakamları seçmeyin.'
                      : 'Weak PIN: Avoid sequential or repeated numbers.'
                    : isTr
                      ? 'Güçlü ve güvenli PIN'
                      : 'Strong and Secure PIN'}
                </Text>
              </View>
            )}
          </View>

          {/* C) PIN TEKRAR */}
          <View style={styles.fieldSection}>
            <View style={styles.labelRow}>
              <Text style={[styles.fieldLabel, { color: colors.text }]}>
                {isTr ? 'PIN tekrar (doğrulama)' : 'Confirm PIN'}
              </Text>
              <Text style={[styles.counterText, { color: colors.textSecondary }]}>
                {confirmPin.length}/6
              </Text>
            </View>
            <PinDigitRow
              value={confirmPin}
              onChangeText={onChangeConfirmPin}
              showPin={showPin}
              colors={colors}
              isFocused={activeField === 'confirm'}
              onFocus={() => setActiveField('confirm')}
            />

            {/* PIN Eşleşme Bildirimi */}
            {confirmPin.length > 0 && (
              <View
                style={[
                  styles.badgeRow,
                  {
                    backgroundColor: isMatch
                      ? withAlpha(colors.success, 0.12)
                      : isMismatch
                        ? withAlpha(colors.error, 0.12)
                        : withAlpha(colors.primary, 0.08),
                  },
                ]}
              >
                <Ionicons
                  name={
                    isMatch
                      ? 'checkmark-done-circle'
                      : isMismatch
                        ? 'close-circle'
                        : 'ellipsis-horizontal-circle'
                  }
                  size={16}
                  color={
                    isMatch ? colors.success : isMismatch ? colors.error : primaryTintInk(colors)
                  }
                />
                <Text
                  style={[
                    styles.badgeText,
                    {
                      color: isMatch
                        ? colors.success
                        : isMismatch
                          ? colors.error
                          : primaryTintInk(colors),
                    },
                  ]}
                >
                  {isMatch
                    ? isTr
                      ? 'PIN kodları eşleşti'
                      : 'PIN codes match'
                    : isMismatch
                      ? isTr
                        ? 'PIN kodları birbiriyle uyuşmuyor'
                        : 'PIN codes do not match'
                      : isTr
                        ? 'PIN kodunu tekrar yazın...'
                        : 'Re-enter PIN code...'}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* 3. Kaydet ve onayla */}
        <ClinicalButton
          title={
            pinMode === 'create'
              ? isTr
                ? 'PIN’i kaydet ve kilidi aç'
                : 'Save PIN and enable lock'
              : isTr
                ? 'Yeni PIN’i güncelle'
                : 'Update PIN code'
          }
          icon="lock-closed"
          variant="primary"
          fullWidth
          disabled={!canSave}
          onPress={onSave}
        />

        {/* 4. PIN kaldırma (varsa): yıkıcı eylem ayrı blokta, dolgusuz; onayı denetleyicide */}
        {hasPin && pinMode !== 'create' && (
          <ClinicalButton
            title={isTr ? 'PIN korumasını kaldır' : 'Remove PIN protection'}
            variant="secondary"
            fullWidth
            onPress={onRemovePin}
            style={[styles.removeButton, { borderColor: colors.error }]}
            textStyle={{ color: colors.error }}
          />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 36,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    marginBottom: 20,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },
  shieldBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  shieldBadgeText: {
    flexShrink: 1,
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
  },
  fieldSection: {
    marginBottom: 20,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  counterText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '500',
  },
  digitRowContainer: {
    alignItems: 'center',
    position: 'relative',
  },
  digitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 8,
  },
  digitBox: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitText: {
    fontSize: 22,
    fontWeight: '700',
  },
  bulletDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  cursorBar: {
    width: 2,
    height: 22,
    borderRadius: 1,
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    width: 1,
    height: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  badgeText: {
    fontSize: MIN_FONT_SIZE,
    fontWeight: '600',
    flex: 1,
  },
  removeButton: {
    marginTop: 12,
  },
});
