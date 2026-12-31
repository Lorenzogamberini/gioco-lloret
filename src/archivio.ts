/** Tutto resta nel browser: nessun dato esce mai dal telefono. */
import type { Giocatore, Opzioni, Stato } from './motore/tipi';

export interface Bozza { giocatori: Giocatore[]; opzioni: Opzioni }
export interface Gruppo { nome: string; giocatori: Giocatore[] }

const PREFISSO = 'lloret.';

function leggi<T>(chiave: string): T | null {
  try { return JSON.parse(localStorage.getItem(PREFISSO + chiave) ?? 'null') as T | null; } catch { return null; }
}
/** Falso se il browser non puo' salvare (memoria piena o navigazione privata). */
function scrivi(chiave: string, valore: unknown): boolean {
  try { localStorage.setItem(PREFISSO + chiave, JSON.stringify(valore)); return true; } catch { return false; }
}
const togli = (chiave: string) => { try { localStorage.removeItem(PREFISSO + chiave); } catch { /* niente da fare */ } };

export const archivio = {
  partita: () => { const s = leggi<Stato>('partita'); return s?.versione === 1 && s.fase && s.giocatori?.length ? s : null; },
  salvaPartita: (s: Stato) => scrivi('partita', s),
  chiudiPartita: () => togli('partita'),
  bozza: () => leggi<Bozza>('bozza'),
  salvaBozza: (b: Bozza) => scrivi('bozza', b),
  gruppi: () => leggi<Gruppo[]>('gruppi') ?? [],
  salvaGruppo: (g: Gruppo) => scrivi('gruppi', [g, ...archivio.gruppi().filter((x) => x.nome !== g.nome)]),
  eliminaGruppo: (nome: string) => scrivi('gruppi', archivio.gruppi().filter((x) => x.nome !== nome)),
  veloce: () => leggi<boolean>('veloce') === true,
  salvaVeloce: (v: boolean) => scrivi('veloce', v),
  muto: () => leggi<boolean>('muto') === true,
  salvaMuto: (m: boolean) => scrivi('muto', m),
  grafica: () => leggi<'auto' | 'leggera' | 'completa'>('grafica') ?? 'auto',
  salvaGrafica: (g: 'auto' | 'leggera' | 'completa') => { togli('lento'); scrivi('grafica', g); },
  /** Vero se su questo telefono la grafica completa e' andata a scatti. */
  lento: () => leggi<boolean>('lento') === true,
  segnaLento: () => scrivi('lento', true),
  cancellaTutto: () => { try { Object.keys(localStorage).filter((k) => k.startsWith(PREFISSO)).forEach((k) => localStorage.removeItem(k)); } catch { /* niente da fare */ } },
};
