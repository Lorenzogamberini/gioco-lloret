import { archivio } from '../archivio';
import { componi, type Suono } from './partiture';

let contesto: AudioContext | null = null, uscita: AudioNode | null = null;
let muto = archivio.muto();
const attivi = new Set<GainNode>(), ultimo = new Map<Suono, number>();

export const eMuto = () => muto;
export function cambiaMuto(): boolean { muto = !muto; archivio.salvaMuto(muto); if (muto) zittisci(); return muto; }

/** I browser permettono l'audio solo dopo un tocco: lo si prepara (o risveglia) a ogni tocco. */
function risveglia() {
  if (muto) return;
  try {
    if (!contesto) {
      // "ambient": non interrompe la musica che gira gia' sul telefono
      const n = navigator as Navigator & { audioSession?: { type: string } };
      if (n.audioSession) n.audioSession.type = 'ambient';
      contesto = new AudioContext();
      const limite = contesto.createDynamicsCompressor(), volume = contesto.createGain();
      volume.gain.value = 0.8; volume.connect(limite).connect(contesto.destination); uscita = volume;
    }
    if (contesto.state !== 'running') void contesto.resume().catch(() => { /* al prossimo tocco */ });
  } catch { /* telefono senza audio: si gioca in silenzio */ }
}
for (const e of ['pointerup', 'click', 'keydown']) document.addEventListener(e, risveglia, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) { zittisci(); void contesto?.suspend().catch(() => {}); } else risveglia(); });

export function suona(nome: Suono, n = 0) {
  const c = contesto;
  if (muto || !c || !uscita || document.hidden) return;
  const adesso = performance.now();
  if (adesso - (ultimo.get(nome) ?? -1e9) < 60) return;
  ultimo.set(nome, adesso);
  const via = () => {
    if (muto || c.state !== 'running' || performance.now() - adesso > 300) return;
    const g = c.createGain(); g.connect(uscita!); attivi.add(g);
    try { componi(c, g, nome, c.currentTime + 0.01, n); } catch (e) { console.warn('suono non riuscito', e); }
    setTimeout(() => { g.disconnect(); attivi.delete(g); }, 3500);
  };
  if (c.state === 'running') via(); else void c.resume().then(via, () => {});
}

/** Ferma subito tutto, anche le note gia' in programma. */
export function zittisci() { attivi.forEach((g) => g.disconnect()); attivi.clear(); }
