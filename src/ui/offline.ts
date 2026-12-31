import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

export type StatoOffline = 'scarico' | 'pronto' | 'non disponibile';

let stato: StatoOffline = 'serviceWorker' in navigator && import.meta.env.PROD ? 'scarico' : 'non disponibile';
const ascoltatori = new Set<() => void>();
const imposta = (s: StatoOffline) => { stato = s; ascoltatori.forEach((f) => f()); };

if (stato === 'scarico') {
  registerSW({ immediate: true, onRegisterError: () => imposta('non disponibile') });
  // "ready" arriva solo quando il service worker e' attivo, cioe' dopo aver salvato tutti i file.
  void navigator.serviceWorker.ready.then(() => imposta('pronto'));
}

export function useOffline() {
  const [s, setS] = useState(stato);
  useEffect(() => {
    const f = () => setS(stato);
    f(); ascoltatori.add(f);
    return () => { ascoltatori.delete(f); };
  }, []);
  return s;
}
