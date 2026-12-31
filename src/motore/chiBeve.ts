import type { Criterio } from '../dati/caselle';
import type { Giocatore, Id, Stato } from './tipi';

interface Esito { si: Id[]; boh: Id[] }

export const vicino = (s: Stato, id: Id, lato: 'destra' | 'sinistra'): Id => {
  const n = s.posti.length;
  return s.posti[(s.posti.indexOf(id) + (lato === 'sinistra' ? 1 : n - 1)) % n];
};

/** Tutti i giocatori da `id` in senso orario (cioe' andando verso sinistra). */
export const giroDaSinistra = (s: Stato, id: Id): Id[] => {
  const i = s.posti.indexOf(id);
  return [...s.posti.slice(i), ...s.posti.slice(0, i)];
};

function seVero(g: Giocatore[], f: (g: Giocatore) => boolean | undefined): Esito {
  return { si: g.filter((x) => f(x) === true).map((x) => x.id), boh: g.filter((x) => f(x) === undefined).map((x) => x.id) };
}

/** Chi ha il valore estremo; a pari merito tutti. */
function estremo<T extends string | number>(g: Giocatore[], f: (g: Giocatore) => T | undefined, quale: 'min' | 'max'): Esito {
  const noti = g.filter((x) => f(x) !== undefined);
  const valori = noti.map((x) => f(x)!).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const v = quale === 'min' ? valori[0] : valori[valori.length - 1];
  return { si: noti.filter((x) => f(x) === v).map((x) => x.id), boh: g.filter((x) => f(x) === undefined).map((x) => x.id) };
}

const mese = (g: Giocatore) => (g.profilo.nascita ? Number(g.profilo.nascita.slice(5, 7)) : undefined);
const seDefinito = <T>(v: T | undefined, f: (v: T) => boolean) => (v === undefined ? undefined : f(v));

export function perCriterio(s: Stato, chi: Criterio): Esito {
  const g = s.giocatori;
  switch (chi) {
    case 'piuGiovane': return estremo(g, (x) => x.profilo.nascita, 'max');
    case 'piuGrande': return estremo(g, (x) => x.profilo.nascita, 'min');
    case 'altiOltre180': return seVero(g, (x) => seDefinito(x.profilo.altezza, (h) => h > 180));
    case 'bassiSotto180': return seVero(g, (x) => seDefinito(x.profilo.altezza, (h) => h < 180));
    case 'estremiAltezza': {
      const alto = estremo(g, (x) => x.profilo.altezza, 'max'), basso = estremo(g, (x) => x.profilo.altezza, 'min');
      return { si: [...new Set([...alto.si, ...basso.si])], boh: alto.boh };
    }
    case 'natiLuglioDicembre': return seVero(g, (x) => seDefinito(mese(x), (m) => m >= 7));
    case 'natiGennaioGiugno': return seVero(g, (x) => seDefinito(mese(x), (m) => m <= 6));
    case 'ragazze': return seVero(g, (x) => seDefinito(x.profilo.sesso, (v) => v === 'F'));
    case 'ragazzi': return seVero(g, (x) => seDefinito(x.profilo.sesso, (v) => v === 'M'));
    case 'coppie': return seVero(g, (x) => seDefinito(x.profilo.coppia, (v) => v !== 'nessuno'));
    case 'biondi': return seVero(g, (x) => x.profilo.biondo);
    case 'tatuati': return seVero(g, (x) => x.profilo.tatuaggi);
    case 'studenti': return seVero(g, (x) => x.profilo.studente);
    case 'lavoratori': return seVero(g, (x) => x.profilo.lavoratore);
    case 'occhiChiari': return seVero(g, (x) => seDefinito(x.profilo.occhi, (v) => v === 'chiari'));
    case 'occhiScuri': return seVero(g, (x) => seDefinito(x.profilo.occhi, (v) => v === 'scuri'));
    case 'piuVicinoAllaFine': return estremo(g, (x) => s.posizioni[x.id], 'max');
  }
}

/** Le pedine piu' vicine a `id`, misurate in caselle; a pari merito tutte. */
export function pedineVicine(s: Stato, id: Id): Id[] {
  const altri = s.posti.filter((x) => x !== id);
  const distanza = (x: Id) => Math.abs(s.posizioni[x] - s.posizioni[id]);
  const min = Math.min(...altri.map(distanza));
  return altri.filter((x) => distanza(x) === min);
}

/**
 * Elenco definitivo di chi beve: toglie astemi ed esclusi a mano e aggiunge le cozze,
 * anche a catena (se A segue B e B segue C, quando beve C bevono tutti e tre).
 */
export function chiBeve(s: Stato): Id[] {
  const f = s.fase;
  if (f.tipo !== 'carta' && f.tipo !== 'sorsoCozza') return [];
  const bevono = new Set<Id>();
  const coda = [...f.bevono];
  while (coda.length) {
    const id = coda.shift()!;
    if (bevono.has(id) || s.astemi.includes(id) || f.esclusi.includes(id)) continue;
    bevono.add(id);
    for (const c of s.cozze) if (c.bersaglio === id) coda.push(c.chi);
  }
  return giroDaSinistra(s, s.turno).filter((id) => bevono.has(id));
}

/** Astemi che altrimenti avrebbero bevuto. */
export function protetti(s: Stato): Id[] {
  const f = s.fase;
  if (f.tipo !== 'carta') return [];
  return s.astemi.filter((id) => f.bevono.includes(id));
}
