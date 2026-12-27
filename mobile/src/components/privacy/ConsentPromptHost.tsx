/**
 * ConsentPromptHost — `requestConsent(...)` çağrılınca açılan rıza penceresi.
 * Uygulama kökünde bir kez durur. Alarm ekranı açılırken App.tsx bu pencereyi kapatır.
 */
import React from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { decideConsent } from '../../services/consentActions';
import { closeConsentPrompt, useConsentPromptStore } from '../../services/consentPrompt';
import { useConsentStore } from '../../stores/consentStore';
import { ModalSheet } from '../common/ModalSheet';
import { ConsentButtons } from './ConsentButtons';
import { ConsentText } from './ConsentText';
import { getConsentCopy } from './consentCopy';

export function ConsentPromptHost() {
  const { language } = useLanguage();
  const kind = useConsentPromptStore(state => state.kind);
  const userId = useConsentStore(state => state.activeUserId);
  if (!kind || !userId) return null;

  return (
    <ModalSheet
      visible
      title={getConsentCopy(kind, language).title}
      scrollable
      dismissOnBackdrop={false}
      closeLabel={language === 'tr' ? 'Karar vermeden kapat' : 'Close without deciding'}
      onClose={() => closeConsentPrompt(false)}
      actions={
        <ConsentButtons
          language={language}
          onDecide={async granted => {
            await decideConsent(kind, userId, granted);
            closeConsentPrompt(granted);
          }}
        />
      }
    >
      <ConsentText kind={kind} language={language} />
    </ModalSheet>
  );
}
