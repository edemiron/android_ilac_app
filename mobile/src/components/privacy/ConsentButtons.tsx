/**
 * ConsentButtons — kabul / ret. İkisi aynı boyuttadır; önceden seçili bir yanıt yoktur.
 * `labels` verilirse aynı düğmeler "buluttaki kopya da silinsin mi?" sorusunda kullanılır.
 */
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../contexts/ThemeContext';
import { getMenuColors } from '../../theme/menu';
import { spacing } from '../../theme/tokens';
import { ClinicalButton } from '../common/ClinicalButton';

interface ConsentButtonsProps {
  language: string;
  labels?: { accept: string; reject: string; failed: string };
  /** Kararı kaydeder; hata fırlatırsa düğmeler açık kalır ve kullanıcıya söylenir. */
  onDecide: (granted: boolean) => Promise<void>;
}

export function ConsentButtons({ language, labels, onDecide }: ConsentButtonsProps) {
  const { colors } = useTheme();
  const menu = getMenuColors(colors);
  const isTr = language === 'tr';
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const decide = async (granted: boolean) => {
    if (saving) return;
    setSaving(true);
    setFailed(false);
    try {
      await onDecide(granted);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      {failed ? (
        <Text style={[styles.error, { color: menu.danger }]} accessibilityLiveRegion="polite">
          {labels?.failed ??
            (isTr
              ? 'Kararınız kaydedilemedi. Lütfen yeniden deneyin.'
              : 'Your choice could not be saved. Please try again.')}
        </Text>
      ) : null}
      <ClinicalButton
        title={labels?.accept ?? (isTr ? 'İzin veriyorum' : 'I allow it')}
        variant={labels ? 'danger' : 'primary'}
        onPress={() => void decide(true)}
        disabled={saving}
        fullWidth
      />
      <ClinicalButton
        title={labels?.reject ?? (isTr ? 'İzin vermiyorum' : 'I do not allow it')}
        variant="secondary"
        onPress={() => void decide(false)}
        disabled={saving}
        fullWidth
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },
  error: {
    fontSize: 15,
    lineHeight: 22,
  },
});
