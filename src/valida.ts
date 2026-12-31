/** Controlla cio' che si rilegge dal telefono: dati tagliati o rovinati non devono mai bloccare il gioco. */
import type { Dinamico, Fase, Giocatore, Id, Opzioni, Stato } from './motore/tipi';

type Sciolto = Record<string, unknown>;
const oggetto = (x: unknown): x is Sciolto => typeof x === 'object' && x !== null && !Array.isArray(x);
const intero = (x: unknown, da: number, a: number) => Number.isInteger(x) && (x as number) >= da && (x as number) <= a;

export const giocatoreValido = (g: unknown): g is Giocatore =>
  oggetto(g) && typeof g.id === 'string' && !!g.id && typeof g.nome === 'string' && typeof g.pedina === 'string' && typeof g.colore === 'string' && oggetto(g.profilo);
export const giocatoriValidi = (l: unknown): l is Giocatore[] =>
  Array.isArray(l) && l.length >= 2 && l.length <= 20 && l.every(giocatoreValido) && new Set(l.map((g: Giocatore) => g.id)).size === l.length;
export const opzioniValide = (o: unknown): o is Opzioni => oggetto(o) && (o.dado === 'digitale' || o.dado === 'fisico') && (o.dadi === 1 || o.dadi === 2);

function faseValida(f: unknown, noti: (x: unknown) => boolean, gente: (x: unknown) => boolean): f is Fase {
  if (!oggetto(f)) return false;
  const casella = intero(f.casella, 1, 53), bevute = gente(f.bevono) && gente(f.esclusi);
  switch (f.tipo) {
    case 'tiro': return gente(f.saltati);
    case 'sorsoCozza': return gente(f.saltati) && bevute;
    case 'scegliScambio': return casella && gente(f.candidati) && (f.candidati as Id[]).length > 0 && Array.isArray(f.attivate);
    case 'fermo': return casella;
    case 'carta': return casella && bevute && gente(f.daVerificare) && (f.scelto === undefined || noti(f.scelto)) && (f.tiri === undefined || oggetto(f.tiri));
    case 'fine': return noti(f.vincitore);
    default: return false;
  }
}

/** `conto` puo' mancare: le partite iniziate prima del recap non ce l'hanno. */
export function dinamicoValido(d: unknown, giocatori: Giocatore[]): d is Dinamico {
  if (!oggetto(d)) return false;
  const id = new Set<unknown>(giocatori.map((g) => g.id)), noti = (x: unknown) => id.has(x), gente = (x: unknown) => Array.isArray(x) && x.every(noti);
  const c = d.conto;
  return gente(d.posti) && (d.posti as Id[]).length === id.size && new Set(d.posti as Id[]).size === id.size && noti(d.turno) && (d.verso === 1 || d.verso === -1)
    && oggetto(d.posizioni) && giocatori.every((g) => intero((d.posizioni as Sciolto)[g.id], 1, 53))
    && gente(d.prigione) && gente(d.astemi)
    && Array.isArray(d.cozze) && d.cozze.every((x: unknown) => oggetto(x) && noti(x.chi) && noti(x.bersaglio) && intero(x.fatti, 0, 3))
    && (c === undefined || (oggetto(c) && oggetto(c.sorsi) && oggetto(c.fatti) && oggetto(c.speciali) && oggetto(c.specialiFatti)))
    && faseValida(d.fase, noti, gente);
}

export const partitaValida = (s: unknown): s is Stato =>
  oggetto(s) && s.versione === 1 && giocatoriValidi(s.giocatori) && opzioniValide(s.opzioni) && dinamicoValido(s, s.giocatori);
