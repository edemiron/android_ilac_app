import { useEffect, useState } from 'react';

/** SOS penceresinin arayacağı bakıcı numarası; hesap yoksa boş kalır. */
export function useCaregiverPhone(userId: string | undefined): string {
  const [phone, setPhone] = useState('');

  useEffect(() => {
    // Hesap değişince önceki hesabın bakıcısı SOS penceresinde kalmasın.
    setPhone('');
    if (!userId) return;
    let active = true;
    import('../../../services/caregiverService')
      .then(({ getUserPhoneNumber }) => getUserPhoneNumber(userId))
      .then(value => {
        if (active && value) setPhone(value);
      })
      .catch(() => {
        // Numara alınamazsa SOS penceresi arama satırı olmadan açılır.
      });
    return () => {
      active = false;
    };
  }, [userId]);

  return phone;
}
