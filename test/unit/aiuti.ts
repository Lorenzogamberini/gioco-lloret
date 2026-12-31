import { applica, nuovaPartita } from '../../src/motore/motore';
import type { Azione, Carta, Opzioni, Profilo, Stato } from '../../src/motore/tipi';

export const NOMI = 'abcdefghijklmnopqrst'.split('');

/** Partita con giocatori a, b, c... gia' oltre il brindisi iniziale. */
export function partita(n: number, posizioni: Record<string, number> = {}, profili: Record<string, Profilo> = {}, opzioni: Opzioni = { dado: 'digitale', dadi: 1 }): Stato {
  const g = NOMI.slice(0, n).map((id) => ({ id, nome: id.toUpperCase(), pedina: 'boccale', colore: '#fff', profilo: profili[id] ?? {} }));
  const s = applica(nuovaPartita(g, opzioni), { tipo: 'fatto' }).stato;
  return { ...s, posizioni: { ...s.posizioni, ...posizioni } };
}
export const fai = (s: Stato, ...azioni: Azione[]) => azioni.reduce((x, a) => {
  const r = applica(x, a).stato;
  if (r === x) throw new Error(`azione rifiutata: ${JSON.stringify(a)} in ${JSON.stringify(x.fase)}`);
  return r;
}, s);
export const tira = (s: Stato, ...valori: number[]) => fai(s, { tipo: 'tira', valori });
export const carta = (s: Stato) => {
  if (s.fase.tipo !== 'carta') throw new Error('attesa una carta, trovato ' + JSON.stringify(s.fase));
  return s.fase as Carta;
};
/** Porta `a` sulla casella n partendo da n-1. */
export const arriva = (n: number, giocatori = 4, posizioni: Record<string, number> = {}, profili: Record<string, Profilo> = {}, o?: Opzioni) =>
  tira(partita(giocatori, { a: n - 1, ...posizioni }, profili, o), 1);
