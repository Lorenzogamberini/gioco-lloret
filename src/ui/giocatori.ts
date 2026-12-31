import { COLORI, PEDINE } from '../dati/pedine';
import type { Giocatore, Id, Profilo } from '../motore/tipi';

export const MIN = 2, MAX = 20;

const nuovoId = () => 'g' + Array.from(crypto.getRandomValues(new Uint32Array(2)), (n) => n.toString(36)).join('');

/** Aggiunge un giocatore con la prima pedina libera. */
export function aggiungi(lista: Giocatore[]): Giocatore[] {
  const i = lista.length;
  const pedina = PEDINE.find((p) => !lista.some((g) => g.pedina === p[0]))?.[0] ?? PEDINE[i % PEDINE.length][0];
  const colore = COLORI.find((c) => !lista.slice(-(COLORI.length - 1)).some((g) => g.colore === c[0]))?.[0] ?? COLORI[i % COLORI.length][0];
  return [...lista, { id: nuovoId(), nome: '', pedina, colore, profilo: {} }];
}

/** Toglie un giocatore; chi era in coppia con lui torna "non indicato". */
export const togli = (lista: Giocatore[], id: Id) => lista.filter((g) => g.id !== id)
  .map((g) => (g.profilo.coppia === id ? { ...g, profilo: { ...g.profilo, coppia: undefined } } : g));

export const nomeDi = (g: Giocatore, i: number) => g.nome.trim() || `Giocatore ${i + 1}`;

/** Aggiorna il profilo tenendo le coppie sempre reciproche. */
export function aggiornaProfilo(lista: Giocatore[], id: Id, cambio: Partial<Profilo>): Giocatore[] {
  const p = { ...lista.find((g) => g.id === id)!.profilo, ...cambio };
  return lista.map((g) => {
    if (g.id === id) return { ...g, profilo: p };
    if (!('coppia' in cambio)) return g;
    if (g.id === p.coppia) return { ...g, profilo: { ...g.profilo, coppia: id } };
    // chi era in coppia con uno dei due resta libero
    if (g.profilo.coppia === id || (g.profilo.coppia && g.profilo.coppia === p.coppia && p.coppia !== 'nessuno' && p.coppia !== 'esterno'))
      return { ...g, profilo: { ...g.profilo, coppia: undefined } };
    return g;
  });
}

const VOCI: (keyof Profilo)[] = ['sesso', 'nascita', 'altezza', 'occhi', 'biondo', 'tatuaggi', 'studente', 'lavoratore', 'coppia'];
export const compilate = (p: Profilo) => VOCI.filter((v) => p[v] !== undefined).length;
export const TOTALE_VOCI = VOCI.length;

/** Ultima data di nascita ammessa: 18 anni compiuti oggi. */
export function limiteMaggiorenni(oggi = new Date()): string {
  const m = String(oggi.getMonth() + 1).padStart(2, '0'), g = String(oggi.getDate()).padStart(2, '0');
  return `${oggi.getFullYear() - 18}-${m}-${g}`;
}

/** Primo problema che impedisce di iniziare, oppure null. */
export function problema(lista: Giocatore[]): string | null {
  if (lista.length < MIN) return `Servono almeno ${MIN} giocatori`;
  const visti = new Set<string>();
  for (const [i, g] of lista.entries()) {
    const n = nomeDi(g, i).toLocaleLowerCase('it');
    if (visti.has(n)) return `Ci sono due «${nomeDi(g, i)}»: cambia un nome`;
    visti.add(n);
    if (g.profilo.nascita && g.profilo.nascita < '1920') return `Controlla la data di nascita di ${nomeDi(g, i)}`;
    if (g.profilo.nascita && g.profilo.nascita > limiteMaggiorenni()) return `${nomeDi(g, i)} è minorenne: non può giocare`;
  }
  return null;
}
