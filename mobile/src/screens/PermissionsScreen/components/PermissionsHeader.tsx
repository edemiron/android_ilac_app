/**
 * PermissionsHeader — İzinler başlığı: ortak ScreenHeader ("Dolu Göz" menü dili).
 * Büyük çan ikonu süstü; geri düğmesi yalnız geri gidilebiliyorsa görünür.
 */

import React from 'react';
import { ScreenHeader } from '../../../components/common/ScreenHeader';

interface PermissionsHeaderProps {
  language: string;
  onBack?: () => void;
}

export function PermissionsHeader({ language, onBack }: PermissionsHeaderProps) {
  const isTr = language === 'tr';

  return (
    <ScreenHeader
      title={isTr ? 'İzinler gerekli' : 'Permissions required'}
      subtitle={
        isTr
          ? 'İlaç hatırlatmalarının düzgün çalışması için aşağıdaki izinlere ihtiyacımız var.'
          : 'We need the following permissions for medication reminders to work properly.'
      }
      showBack={Boolean(onBack)}
      onBack={onBack}
      backLabel={isTr ? 'Geri Dön' : 'Go back'}
    />
  );
}
