/**
 * PrivacySection — "Gizlilik": verilen rızalar ve gizlilik politikası.
 *
 * Geri alma, verme kadar kolaydır: anahtar kapatılır. Yapay zekâda hiçbir şey kaybolmadığı
 * için onay istenmez; eşitlemede bakıcı bildirimleri duracağı için sonucu söylenip sorulur.
 * Eşitleme kapanınca buluttaki eski kopyanın silinip silinmeyeceği ayrıca sorulur; "Kalsın"
 * diyen kişi sonra aynı bölümdeki satırdan silebilir.
 * Alarm ve doz takibi iki anahtardan da etkilenmez.
 */
import React from 'react';
import { Switch } from 'react-native';
import { getCloudCopyQuestion } from '../../../components/privacy/consentCopy';
import { SettingRow, SettingsSection } from '../../../components/settings';
import { isPrivacyPolicyAvailable } from '../../../config/legal';
import { useAlert } from '../../../contexts/AlertContext';
import type { ConsentKind } from '../../../domain/consent';
import { GUEST_USER_ID } from '../../../domain/sessionBoundary';
import { useConsentStatus } from '../../../hooks/useConsentStatus';
import { decideConsent, deleteCloudCopy } from '../../../services/consentActions';
import { requestConsent } from '../../../services/consentPrompt';
import { useConsentStore } from '../../../stores/consentStore';
import { useMedicineStore } from '../../../stores/medicineStore';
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
  const { showConfirm, showError, showInfo } = useAlert();
  const userId = useConsentStore(state => state.activeUserId);
  const ai = useConsentStatus('ai');
  const cloudSync = useConsentStatus('cloudSync');
  const canSync = !!userId && userId !== GUEST_USER_ID;

  const allowedOn = (decidedAt?: string) =>
    isTr
      ? `${formatDate(decidedAt)} tarihinde izin verdiniz`
      : `Allowed on ${formatDate(decidedAt)}`;

  /** Kaydedildiyse `true`. */
  const withdraw = async (kind: ConsentKind): Promise<boolean> => {
    if (!userId) return false;
    try {
      await decideConsent(kind, userId, false);
      return true;
    } catch {
      showError(
        isTr ? 'Kaydedilemedi' : 'Could not save',
        isTr
          ? 'İzniniz şimdi kapatıldı ama kaydedilemedi. Uygulamayı yeniden açınca bu ekranı kontrol edin.'
          : 'Your consent is off now but could not be saved. Check this screen after reopening the app.'
      );
      return false;
    }
  };

  const removeCloudCopy = async (failed: string) => {
    if (!userId) return;
    try {
      await deleteCloudCopy(userId);
      showInfo(
        isTr ? 'Silindi' : 'Deleted',
        isTr
          ? 'Bulutta ilaç ve doz kaydınız kalmadı.'
          : 'No medicine or dose records are left in the cloud.'
      );
    } catch {
      showError(isTr ? 'Silinemedi' : 'Could not delete', failed);
    }
  };

  const askAboutCloudCopy = () => {
    const hasLocalMedicines = useMedicineStore.getState().medicines.length > 0;
    const question = getCloudCopyQuestion(language, hasLocalMedicines);
    showConfirm(question.title, question.message, () => void removeCloudCopy(question.failed), {
      confirmText: question.accept,
      cancelText: question.reject,
      destructive: true,
    });
  };

  const turnSyncOff = async () => {
    if (await withdraw('cloudSync')) askAboutCloudCopy();
  };

  const confirmSyncOff = () =>
    showConfirm(
      isTr ? 'Bulut eşitlemesi kapatılsın mı?' : 'Turn off cloud sync?',
      isTr
        ? 'Yeni ilaç ve doz bilgileriniz buluta gitmez; bakıcınız bunları göremez ve bildirim almaz. Alarmlarınız çalışmaya devam eder.\n\nBuluttaki eski kopyanın silinip silinmeyeceği ardından sorulur.'
        : 'New medicine and dose information will not go to the cloud; your caregiver will not see it or get notifications. Your alarms keep working.\n\nYou will then be asked whether to delete the old cloud copy.',
      () => void turnSyncOff(),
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

      {canSync && cloudSync.status !== 'granted' ? (
        <SettingRow
          icon="trash"
          label={isTr ? 'Buluttaki kopyayı sil' : 'Delete the cloud copy'}
          description={
            isTr
              ? 'Eşitleme açıkken kopyalanmış eski ilaç ve doz kayıtları'
              : 'Old medicine and dose records copied while sync was on'
          }
          onPress={askAboutCloudCopy}
          destructive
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
