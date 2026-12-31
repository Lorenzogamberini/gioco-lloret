/** Tutto resta nel browser: nessun dato esce mai dal telefono. */
import type { Giocatore, Opzioni, Stato } from './motore/tipi';

import { contoVuoto } from './motore/conto';
import { dinamicoValido, giocatoriValidi, opzioniValide, partitaValida } from './valida';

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

/** Le partite salvate prima del recap non hanno il conto: si parte da zero, anche tornando indietro. */
function conConto(s: Stato): Stato {
  const vuoto = () => ({ ...contoVuoto(), parziale: true });
  return { ...s, conto: s.conto ?? vuoto(), storia: (Array.isArray(s.storia) ? s.storia : []).filter((d) => dinamicoValido(d, s.giocatori)).map((d) => ({ ...d, conto: d.conto ?? vuoto() })) };
}

let alSicuro = true;
const GRAFICHE = ['auto', 'leggera', 'completa'] as const;

export const archivio = {
  partita: () => { const s = leggi<unknown>('partita'); return partitaValida(s) ? conConto(s) : null; },
  salvaPartita: (s: Stato) => (alSicuro = scrivi('partita', s)),
  /** Falso se l'ultima mossa non e' stata salvata. */
  partitaAlSicuro: () => alSicuro,
  chiudiPartita: () => togli('partita'),
  bozza: (): Bozza | null => { const b = leggi<Bozza>('bozza'); return giocatoriValidi(b?.giocatori) ? { giocatori: b!.giocatori, opzioni: opzioniValide(b!.opzioni) ? b!.opzioni : { dado: 'digitale', dadi: 1 } } : null; },
  salvaBozza: (b: Bozza) => scrivi('bozza', b),
  gruppi: (): Gruppo[] => { const l = leggi<Gruppo[]>('gruppi'); return Array.isArray(l) ? l.filter((g) => typeof g?.nome === 'string' && giocatoriValidi(g.giocatori)) : []; },
  salvaGruppo: (g: Gruppo) => scrivi('gruppi', [g, ...archivio.gruppi().filter((x) => x.nome !== g.nome)]),
  eliminaGruppo: (nome: string) => scrivi('gruppi', archivio.gruppi().filter((x) => x.nome !== nome)),
  veloce: () => leggi<boolean>('veloce') === true,
  salvaVeloce: (v: boolean) => scrivi('veloce', v),
  muto: () => leggi<boolean>('muto') === true,
  salvaMuto: (m: boolean) => scrivi('muto', m),
  grafica: () => GRAFICHE.find((g) => g === leggi('grafica')) ?? 'auto',
  salvaGrafica: (g: 'auto' | 'leggera' | 'completa') => { togli('lento'); scrivi('grafica', g); },
  /** Vero se su questo telefono la grafica completa e' andata a scatti. */
  lento: () => leggi<boolean>('lento') === true,
  segnaLento: () => scrivi('lento', true),
  cancellaTutto: () => { try { Object.keys(localStorage).filter((k) => k.startsWith(PREFISSO)).forEach((k) => localStorage.removeItem(k)); } catch { /* niente da fare */ } },
};
