/**
 * PrivacySection — "Gizlilik": verilen rızalar ve gizlilik politikası.
 *
 * Geri alma, verme kadar kolaydır: anahtar kapatılır. Yapay zekâda hiçbir şey kaybolmadığı
 * için onay istenmez; eşitlemede bakıcı bildirimleri duracağı için sonucu söylenip sorulur.
 * Alarm ve doz takibi iki anahtardan da etkilenmez.
 */
import React from 'react';
import { Switch } from 'react-native';
import { SettingRow, SettingsSection } from '../../../components/settings';
import { isPrivacyPolicyAvailable } from '../../../config/legal';
import { useAlert } from '../../../contexts/AlertContext';
import type { ConsentKind } from '../../../domain/consent';
import { GUEST_USER_ID } from '../../../domain/sessionBoundary';
import { useConsentStatus } from '../../../hooks/useConsentStatus';
import { decideConsent } from '../../../services/consentActions';
import { requestConsent } from '../../../services/consentPrompt';
import { useConsentStore } from '../../../stores/consentStore';
import { openPrivacyPolicy } from '../../../utils/privacyPolicy';

interface PrivacySectionProps {
  language: string;
}

function formatDate(iso: string | undefined): string {
  const date = new Date(iso ?? '');
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`;
}

export function PrivacySection({ language }: PrivacySectionProps) {
  const isTr = language === 'tr';
  const { showConfirm, showError } = useAlert();
  const userId = useConsentStore(state => state.activeUserId);
  const ai = useConsentStatus('ai');
  const cloudSync = useConsentStatus('cloudSync');
  const canSync = !!userId && userId !== GUEST_USER_ID;

  const allowedOn = (decidedAt?: string) =>
    isTr
      ? `${formatDate(decidedAt)} tarihinde izin verdiniz`
      : `Allowed on ${formatDate(decidedAt)}`;

  const withdraw = async (kind: ConsentKind) => {
    if (!userId) return;
    try {
      await decideConsent(kind, userId, false);
    } catch {
      showError(
        isTr ? 'Kaydedilemedi' : 'Could not save',
        isTr
          ? 'İzniniz şimdi kapatıldı ama kaydedilemedi. Uygulamayı yeniden açınca bu ekranı kontrol edin.'
          : 'Your consent is off now but could not be saved. Check this screen after reopening the app.'
      );
    }
  };

  const confirmSyncOff = () =>
    showConfirm(
      isTr ? 'Bulut eşitlemesi kapatılsın mı?' : 'Turn off cloud sync?',
      isTr
        ? 'Yeni ilaç ve doz bilgileriniz buluta gitmez; bakıcınız bunları göremez ve bildirim almaz. Alarmlarınız çalışmaya devam eder.\n\nBuluttaki mevcut kopya silinmez; bakıcınız eski kayıtları görmeye devam eder. Kopyayı silmek için Ayarlar’daki “Hesabımı ve verilerimi sil” düğmesini kullanın.'
        : 'New medicine and dose information will not go to the cloud; your caregiver will not see it or get notifications. Your alarms keep working.\n\nThe existing cloud copy is not deleted; your caregiver still sees the old records. To delete it, use “Delete my account and data” in Settings.',
      () => void withdraw('cloudSync'),
      {
        confirmText: isTr ? 'Kapat' : 'Turn off',
        cancelText: isTr ? 'Vazgeç' : 'Cancel',
        destructive: true,
      }
    );

  const openPolicy = async () => {
    if (await openPrivacyPolicy()) return;
    showError(
      isTr ? 'Açılamadı' : 'Could not open',
      isTr ? 'Gizlilik politikası açılamadı.' : 'The privacy policy could not be opened.'
    );
  };

  return (
    <SettingsSection title={isTr ? 'Gizlilik' : 'Privacy'}>
      <SettingRow
        icon="sparkles"
        label={isTr ? 'Yapay zekâ özellikleri' : 'AI features'}
        description={
          ai.status === 'granted'
            ? allowedOn(ai.decidedAt)
            : isTr
              ? 'Kapalı: fotoğraf ve ilaç listesi yapay zekâya gitmez'
              : 'Off: photos and your medicine list are not sent to AI'
        }
        rightElement={
          <Switch
            value={ai.status === 'granted'}
            onValueChange={next => void (next ? requestConsent('ai') : withdraw('ai'))}
          />
        }
      />

      {canSync ? (
        <SettingRow
          icon="cloud-upload"
          label={isTr ? 'Bulut eşitlemesi' : 'Cloud sync'}
          description={
            cloudSync.status === 'granted'
              ? allowedOn(cloudSync.decidedAt)
              : isTr
                ? 'Kapalı: ilaç ve doz bilgileri yalnız bu telefonda'
                : 'Off: medicine and dose data stays on this phone'
          }
          rightElement={
            <Switch
              value={cloudSync.status === 'granted'}
              onValueChange={next => (next ? void requestConsent('cloudSync') : confirmSyncOff())}
            />
          }
        />
      ) : null}

      {isPrivacyPolicyAvailable() ? (
        <SettingRow
          icon="document-text"
          label={isTr ? 'Gizlilik politikası' : 'Privacy policy'}
          onPress={() => void openPolicy()}
          showChevron
        />
      ) : null}
    </SettingsSection>
  );
}
