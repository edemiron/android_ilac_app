import { useEffect, useState } from 'react';

const current = () => window.location.hash.slice(1);

/** Seçili sayfayı adreste tutar: yenileme ve geri tuşu doğru sayfada kalır. */
export function useHashPage(): string {
  const [hash, setHash] = useState(current);
  useEffect(() => {
    const update = () => setHash(current());
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  return hash;
}
