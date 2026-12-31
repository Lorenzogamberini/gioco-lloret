import { CASELLE } from '../dati/caselle';
import { chiBeve, vicino } from './chiBeve';
import type { Conto, Id, Speciale, Stato } from './tipi';

export const contoVuoto = (): Conto => ({ sorsi: {}, fatti: {}, speciali: {}, specialiFatti: {} });

/** Quanto si beve con la carta aperta: un numero di sorsi, oppure qualcosa che in sorsi non si misura. */
export function quantita(s: Stato): number | Speciale {
  const f = s.fase;
  if (f.tipo !== 'carta') return 1;
  const e = CASELLE[f.casella - 1].effetto;
  switch (e.tipo) {
    case 'waterfall': return 'waterfall';
    case 'cocktail': return 'cocktail';
    case 'roulette': return 'vodka';
    case 'vittoria': return 'bicchiere';
    default: return 'sorsi' in e && e.sorsi ? e.sorsi : 1;
  }
}

/** Chi ha fatto bere `id` con la carta aperta; null se beve per conto suo. */
function colpevole(s: Stato, id: Id): Id | null {
  const f = s.fase, io = s.turno;
  if (f.tipo === 'carta' && f.iniziale) return null;
  if (id !== io) return io;
  const morra = f.tipo === 'carta' && CASELLE[f.casella - 1].effetto.tipo === 'morraCinese' && f.scelto === io;
  return morra ? vicino(s, io, 'destra') : null;
}

const somma = <K extends string>(r: Partial<Record<K, number>>, k: K, n: number) => { r[k] = (r[k] ?? 0) + n; };

/** Segna le bevute confermate con "Fatto". Va chiamata prima che la carta cambi posti e turno. */
export function segna(s: Stato) {
  const q = quantita(s), c = s.conto;
  for (const id of chiBeve(s)) {
    const da = colpevole(s, id);
    if (typeof q === 'number') { somma(c.sorsi, id, q); if (da) somma((c.fatti[da] ??= {}), id, q); }
    else { somma((c.speciali[id] ??= {}), q, 1); if (da) somma((c.specialiFatti[da] ??= {}), q, 1); }
  }
}

export interface Riga {
  id: Id; bevuti: number; fatti: number;
  /** A chi ha fatto bere e chi l'ha fatto bere, dal piu' colpito. */
  aChi: [Id, number][]; daChi: [Id, number][];
  speciali: [Speciale, number][]; specialiFatti: [Speciale, number][];
}
export interface Recap {
  righe: Riga[];
  spugne: Id[]; carnefici: Id[];
  coppie: { da: Id; a: Id; sorsi: number }[];
}

const ordina = <K extends string>(r: Partial<Record<K, number>> = {}) => (Object.entries(r) as [K, number][]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);

export function recap(s: Stato): Recap {
  const c = s.conto;
  const righe = s.giocatori.map(({ id }): Riga => {
    const aChi = ordina(c.fatti[id]);
    return {
      id, bevuti: c.sorsi[id] ?? 0, fatti: aChi.reduce((t, [, n]) => t + n, 0), aChi,
      daChi: ordina(Object.fromEntries(Object.entries(c.fatti).map(([da, r]) => [da, r[id] ?? 0]))),
      speciali: ordina(c.speciali[id]), specialiFatti: ordina(c.specialiFatti[id]),
    };
  }).sort((a, b) => b.bevuti - a.bevuti || b.fatti - a.fatti);
  const primi = (f: (r: Riga) => number) => { const max = Math.max(...righe.map(f)); return max > 0 ? righe.filter((r) => f(r) === max).map((r) => r.id) : []; };
  const tutte = righe.flatMap((r) => r.aChi.map(([a, sorsi]) => ({ da: r.id, a, sorsi }))), max = Math.max(0, ...tutte.map((x) => x.sorsi));
  return { righe, spugne: primi((r) => r.bevuti), carnefici: primi((r) => r.fatti), coppie: tutte.filter((x) => x.sorsi === max) };
}
