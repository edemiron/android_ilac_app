/**
 * TtsHeader — Sesli bildirimler başlığı: ortak ScreenHeader ("Dolu Göz" menü dili).
 */

import React from 'react';
import { ScreenHeader } from '../../../components/common/ScreenHeader';

interface TtsHeaderProps {
  onBack: () => void;
  language: string;
}

export function TtsHeader({ onBack, language }: TtsHeaderProps) {
  const isTr = language === 'tr';

  return (
    <ScreenHeader
      title={isTr ? 'Sesli bildirimler (TTS)' : 'Voice notifications (TTS)'}
      subtitle={
        isTr ? 'Alarm ve hatırlatmalarda sesli okuma motoru' : 'Voice engine for medicine alarms'
      }
      showBack
      onBack={onBack}
      backLabel={isTr ? 'Geri Dön' : 'Go back'}
    />
  );
}
