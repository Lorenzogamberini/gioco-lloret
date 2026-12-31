import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { archivio } from '../archivio';

export type StatoOffline = 'scarico' | 'senza rete' | 'pronto' | 'non disponibile';

let stato: StatoOffline = 'serviceWorker' in navigator && import.meta.env.PROD ? 'scarico' : 'non disponibile';
const ascoltatori = new Set<() => void>();
const imposta = (s: StatoOffline) => { if (stato !== s) { stato = s; ascoltatori.forEach((f) => f()); } };

/** Schermata da ritrovare se il gioco si ricarica da solo per aggiornarsi. */
const TORNA = 'lloret.torna';
let schermo = 'casa';
export const segnaSchermo = (s: string) => { schermo = s; };
export function schermoDaRitrovare(): string | null {
  try { const s = sessionStorage.getItem(TORNA); sessionStorage.removeItem(TORNA); return s; } catch { return null; }
}
function aggiornato() {
  // se il telefono non sta salvando, ricaricare farebbe perdere la partita
  if (schermo === 'partita' && !archivio.partitaAlSicuro()) return;
  try { sessionStorage.setItem(TORNA, schermo); } catch { /* si riparte dall'inizio */ }
  location.reload();
}

const RIPROVA = 6000;
const registra = () => { registerSW({ immediate: true, onNeedReload: aggiornato, onRegisterError: () => { /* ci riprova il controllo qui sotto */ } }); };

if (stato !== 'non disponibile') {
  registra();
  // "ready" arriva solo quando il service worker e' attivo, cioe' dopo aver salvato tutti i file.
  void navigator.serviceWorker.ready.then(() => { clearInterval(giro); imposta('pronto'); });
  // Se un file non arriva il browser rinuncia a tutto: si riparte da dove era rimasto.
  const controlla = async () => {
    if (stato === 'pronto') return;
    imposta(navigator.onLine ? 'scarico' : 'senza rete');
    if (!navigator.onLine) return;
    const r = await navigator.serviceWorker.getRegistration().catch(() => undefined);
    if (!r?.installing && !r?.waiting && !r?.active) registra();
  };
  const giro = setInterval(() => void controlla(), RIPROVA);
  for (const e of ['online', 'offline']) addEventListener(e, () => void controlla());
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
