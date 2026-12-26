/**
 * CaregiverInviteScreen — Bakıcı Daveti Kabul Ekranı
 *
 * Design Pattern: Presenter Pattern / Declarative View
 * 6 haneli davet kodu doğrulama, URL'den kod çıkarma, kabul etme ve QR tarayıcı
 * işlemleri `useCaregiverInviteController` Presenter Hook'una aktarılmıştır.
 */

import React from 'react';
import { StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Alt Bileşenler (Modular UI)
import { CaregiverInviteHeader } from './CaregiverInviteScreen/components/CaregiverInviteHeader';
import { CaregiverCodeInput } from './CaregiverInviteScreen/components/CaregiverCodeInput';
import { CaregiverHowItWorksBox } from './CaregiverInviteScreen/components/CaregiverHowItWorksBox';

// Presenter Hook
import { useCaregiverInviteController } from './CaregiverInviteScreen/hooks/useCaregiverInviteController';
import { ClinicalButton } from '../components/common/ClinicalButton';

interface CaregiverInviteScreenProps {
  route?: {
    params?: {
      inviteCode?: string;
    };
  };
}

export default function CaregiverInviteScreen({ route }: CaregiverInviteScreenProps) {
  const { colors, t, code, setCode, isLoading, handleAccept, handleScan, handleClear } =
    useCaregiverInviteController({ route });

  // Pasif görünüm ve yükleniyor durumu ortak düğmede (devre dışı + meşgul) çizilir.
  const acceptDisabled = code.length !== 6 || isLoading;

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.content}
      >
        {/* 1. Başlık & İkon */}
        <CaregiverInviteHeader title={t.title} subtitle={t.subtitle} colors={colors} />

        {/* 2. Kod Giriş Alanı (6 Kutu + Gizli Giriş + QR + Temizle) */}
        <CaregiverCodeInput
          code={code}
          onChangeCode={setCode}
          onScan={handleScan}
          onClear={handleClear}
          clearText={t.clear}
          colors={colors}
        />

        {/* 4. Daveti kabul et düğmesi */}
        <ClinicalButton
          title={t.accept}
          size="lg"
          onPress={handleAccept}
          disabled={acceptDisabled}
          loading={isLoading}
          fullWidth
          style={styles.acceptButton}
        />

        {/* 5. Nasıl Çalışır Bilgi Kutusu */}
        <CaregiverHowItWorksBox title={t.infoTitle} text={t.infoText} colors={colors} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  acceptButton: {
    marginTop: 24,
  },
});
