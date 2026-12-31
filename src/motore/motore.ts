import { CASELLE, type Effetto } from '../dati/caselle';
import { chiBeve, giroDaSinistra, pedineVicine, perCriterio, vicino } from './chiBeve';
import { contoVuoto, segna } from './conto';
import type { Azione, Carta, Dinamico, Evento, Giocatore, Id, Opzioni, Stato } from './tipi';

export const FINE = 53;
const MAX_STORIA = 30;

export const casella = (n: number) => CASELLE[n - 1];
export const nome = (s: Stato, id: Id) => s.giocatori.find((g) => g.id === id)?.nome ?? '?';

export function nuovaPartita(giocatori: Giocatore[], opzioni: Opzioni): Stato {
  const posti = giocatori.map((g) => g.id);
  return {
    versione: 1, giocatori, opzioni, posti, verso: 1, turno: posti[0],
    posizioni: Object.fromEntries(posti.map((id) => [id, 1])),
    prigione: [], astemi: [], cozze: [], conto: contoVuoto(), storia: [],
    fase: { tipo: 'carta', casella: 1, iniziale: true, bevono: [...posti], esclusi: [], daVerificare: [] },
  };
}

/** Applica un'azione. Le azioni fuori posto (es. doppio tocco) lasciano tutto com'e'. */
export function applica(prima: Stato, azione: Azione): { stato: Stato; eventi: Evento[] } {
  // Giocatori e fotografie della storia non vengono mai modificati: basta copiare la parte che cambia.
  const s: Stato = { ...prima, ...structuredClone(dinamico(prima)), storia: [...prima.storia] };
  const eventi: Evento[] = [];
  return esegui(s, azione, eventi) ? { stato: s, eventi } : { stato: prima, eventi: [] };
}

function esegui(s: Stato, a: Azione, ev: Evento[]): boolean {
  const f = s.fase;
  switch (a.tipo) {
    case 'annulla': {
      const ultima = s.storia.pop();
      if (!ultima) return false;
      Object.assign(s, structuredClone(ultima));
      return true;
    }
    case 'togliEffetto': {
      if (a.effetto === 'prigione') s.prigione = s.prigione.filter((x) => x !== a.id);
      if (a.effetto === 'astemio') s.astemi = s.astemi.filter((x) => x !== a.id);
      if (a.effetto === 'cozza') {
        s.cozze = s.cozze.filter((x) => x.chi !== a.id);
        // tolta proprio mentre le toccava il sorso: si passa direttamente al tiro
        if (f.tipo === 'sorsoCozza' && a.id === s.turno) s.fase = { tipo: 'tiro', saltati: f.saltati };
      }
      return true;
    }
    case 'tira': {
      if (f.tipo !== 'tiro') return false;
      const somma = a.valori.reduce((x, y) => x + y, 0);
      if (!Number.isInteger(somma) || somma < s.opzioni.dadi || somma > 6 * s.opzioni.dadi) return false;
      ricorda(s);
      ev.push({ tipo: 'dado', valori: a.valori });
      const da = s.posizioni[s.turno], arrivo = da + somma;
      if (arrivo > FINE) {
        const indietro = 2 * FINE - arrivo;
        sposta(s, FINE, ev);
        ev.push({ tipo: 'avviso', testo: `Troppo! Rimbalzi alla ${indietro}` });
        sposta(s, indietro, ev);
      } else sposta(s, arrivo, ev);
      attiva(s, [], ev);
      return true;
    }
    case 'scegli': {
      if (f.tipo === 'scegliScambio') {
        if (!f.candidati.includes(a.id)) return false;
        scambiaPedine(s, a.id, f.casella, ev);
        attiva(s, f.attivate, ev);
        return true;
      }
      const d = domanda(s);
      if (f.tipo !== 'carta' || !d || !d.candidati.includes(a.id)) return false;
      const togli = f.scelto === a.id && !d.obbligatoria;
      f.scelto = togli ? undefined : a.id;
      if (['scegliChiBeve', 'morraCinese', 'roulette'].includes(casella(f.casella).effetto.tipo)) {
        f.bevono = togli ? [] : [a.id];
        f.esclusi = [];
      }
      return true;
    }
    case 'alterna': {
      if ((f.tipo !== 'carta' && f.tipo !== 'sorsoCozza') || !s.posti.includes(a.id) || s.astemi.includes(a.id)) return false;
      if (chiBeve(s).includes(a.id)) {
        f.bevono = f.bevono.filter((x) => x !== a.id);
        f.esclusi.push(a.id);
      } else {
        f.esclusi = f.esclusi.filter((x) => x !== a.id);
        if (!f.bevono.includes(a.id)) f.bevono.push(a.id);
      }
      return true;
    }
    case 'dadoSfida': {
      if (f.tipo !== 'carta' || f.dado !== undefined || ![1, 2, 3, 4, 5, 6].includes(a.valore)) return false;
      const e = casella(f.casella).effetto;
      if (e.tipo !== 'dadoBevi') return false;
      f.dado = a.valore;
      f.bevono = (a.valore % 2 === 0) === (e.se === 'pari') ? [s.turno] : [];
      ev.push({ tipo: 'dado', valori: [a.valore] });
      return true;
    }
    case 'tiriSfida': {
      if (f.tipo !== 'carta' || f.tiri || casella(f.casella).effetto.tipo !== 'dadoPiuBasso') return false;
      const altri = s.posti.filter((x) => x !== s.turno);
      if (altri.some((x) => ![1, 2, 3, 4, 5, 6].includes(a.valori[x]))) return false;
      f.tiri = Object.fromEntries(altri.map((x) => [x, a.valori[x]]));
      const bassi = piuBassi(f.tiri);
      if (bassi.length === 1) f.scelto = bassi[0];
      return true;
    }
    case 'moneta': {
      if (f.tipo !== 'carta' || f.moneta || casella(f.casella).effetto.tipo !== 'moneta') return false;
      f.moneta = a.esito;
      f.bevono = a.esito === 'testa' ? [s.turno] : [];
      ev.push({ tipo: 'moneta', esito: a.esito });
      return true;
    }
    case 'stabile': {
      if (f.tipo !== 'carta' || casella(f.casella).effetto.tipo !== 'equilibrio') return false;
      f.stabile = a.valore;
      f.bevono = a.valore ? [s.turno] : [];
      f.esclusi = [];
      return true;
    }
    case 'fatto':
    case 'salta': {
      if (f.tipo === 'fermo') { fineTurno(s, ev); return true; }
      if (a.tipo === 'fatto' && (f.tipo === 'sorsoCozza' || (f.tipo === 'carta' && pronta(s)))) segna(s);
      if (f.tipo === 'sorsoCozza') { s.fase = { tipo: 'tiro', saltati: f.saltati }; return true; }
      if (f.tipo !== 'carta' || (a.tipo === 'fatto' && !pronta(s))) return false;
      chiudiCarta(s, f, a.tipo === 'salta', ev);
      return true;
    }
  }
}

const dinamico = ({ posti, verso, turno, posizioni, prigione, astemi, cozze, conto, fase }: Stato): Dinamico =>
  ({ posti, verso, turno, posizioni, prigione, astemi, cozze, conto, fase });

function ricorda(s: Stato) {
  s.storia = [...s.storia, structuredClone(dinamico(s))].slice(-MAX_STORIA);
}

function sposta(s: Stato, a: number, ev: Evento[]) {
  const da = s.posizioni[s.turno], passo = Math.sign(a - da);
  if (!passo) return;
  ev.push({ tipo: 'salto', id: s.turno, percorso: Array.from({ length: Math.abs(a - da) }, (_, i) => da + passo * (i + 1)) });
  s.posizioni[s.turno] = a;
}

/** Fa valere la casella su cui si trova chi gioca, seguendo la catena fino in fondo. */
function attiva(s: Stato, attivate: number[], ev: Evento[]) {
  const io = s.turno;
  for (;;) {
    const n = s.posizioni[io];
    if (attivate.includes(n)) { s.fase = { tipo: 'fermo', casella: n }; return; }
    attivate = [...attivate, n];
    const e = casella(n).effetto;
    if (e.tipo === 'muovi') {
      const a = e.a ?? n + e.di!;
      const verbo = n === 19 ? 'torna all’inizio' : e.a ? `vai alla ${a}` : a > n ? `avanza alla ${a}` : `torna alla ${a}`;
      ev.push({ tipo: 'avviso', testo: `${n}: ${verbo}` });
      sposta(s, a, ev);
    } else if (e.tipo === 'scambiaPedina') {
      const candidati = conChiScambiare(s, e.con);
      if (!candidati.length) {
        ev.push({ tipo: 'avviso', testo: `${n}: siete tutti qui, nessuno si muove` });
        s.fase = { tipo: 'fermo', casella: n };
        return;
      }
      if (candidati.length > 1) { s.fase = { tipo: 'scegliScambio', casella: n, candidati, attivate }; return; }
      scambiaPedine(s, candidati[0], n, ev);
    } else { s.fase = apriCarta(s, n, e); if (n === FINE) ev.push({ tipo: 'vittoria', id: io }); return; }
  }
}

/** Chi e' primo (o ultimo) anche a pari merito si scambia con l'estremo opposto. */
function conChiScambiare(s: Stato, con: 'primo' | 'ultimo'): Id[] {
  const io = s.posizioni[s.turno], altri = s.posti.filter((x) => x !== s.turno);
  const max = Math.max(...altri.map((x) => s.posizioni[x])), min = Math.min(...altri.map((x) => s.posizioni[x]));
  const meta = con === 'primo' ? (io >= max ? min : max) : (io <= min ? max : min);
  return meta === io ? [] : altri.filter((x) => s.posizioni[x] === meta);
}

function scambiaPedine(s: Stato, altro: Id, n: number, ev: Evento[]) {
  const io = s.turno, meta = s.posizioni[altro];
  ev.push({ tipo: 'avviso', testo: `${n}: scambio con ${nome(s, altro)}, vai alla ${meta}` });
  s.posizioni[altro] = n;
  s.posizioni[io] = meta;
  ev.push({ tipo: 'scambio', a: io, b: altro, casellaA: meta, casellaB: n });
}

function apriCarta(s: Stato, n: number, e: Effetto): Carta {
  const io = s.turno;
  const carta: Carta = { tipo: 'carta', casella: n, bevono: [], esclusi: [], daVerificare: [] };
  switch (e.tipo) {
    case 'brindisi': case 'waterfall': carta.bevono = giroDaSinistra(s, io); break;
    case 'bevi': case 'cocktail': case 'bodyShot': carta.bevono = [io]; break;
    case 'dadoPiuBasso': if (e.sfida === 'piede') carta.bevono = [io]; break;
    case 'bevonoTutti': { const r = perCriterio(s, e.chi); carta.bevono = r.si; carta.daVerificare = r.boh; break; }
    case 'vicino': carta.bevono = [vicino(s, io, e.lato)]; break;
    case 'pedinaVicina': carta.bevono = [io, ...pedineVicine(s, io)]; break;
    case 'vittoria': carta.bevono = s.posti.filter((x) => x !== io); break;
  }
  return carta;
}

const piuBassi = (tiri: Record<Id, number>) => {
  const min = Math.min(...Object.values(tiri));
  return Object.keys(tiri).filter((x) => tiri[x] === min);
};

export interface Domanda { testo: string; candidati: Id[]; obbligatoria: boolean }

/** La scelta di una persona richiesta dalla carta aperta, se c'e'. */
export function domanda(s: Stato): Domanda | null {
  const f = s.fase;
  if (f.tipo !== 'carta') return null;
  const io = s.turno, altri = giroDaSinistra(s, io).slice(1);
  switch (casella(f.casella).effetto.tipo) {
    case 'scegliChiBeve': {
      const candidati = altri.filter((x) => !s.astemi.includes(x));
      return { testo: 'Chi fai bere?', candidati, obbligatoria: candidati.length > 0 };
    }
    case 'scambiaPosto': return { testo: 'Chi ha più alcol nel bicchiere?', candidati: altri, obbligatoria: true };
    case 'cozza': return { testo: 'Di chi diventi la cozza?', candidati: altri, obbligatoria: true };
    case 'morraCinese': return { testo: 'Chi ha perso?', candidati: [io, vicino(s, io, 'destra')], obbligatoria: true };
    case 'roulette': return { testo: 'Chi ha preso la vodka?', candidati: [io, ...altri].filter((x) => !s.astemi.includes(x)), obbligatoria: false };
    case 'dadoPiuBasso': {
      if (s.opzioni.dado === 'fisico') return { testo: 'Chi ha fatto il numero più basso?', candidati: altri, obbligatoria: true };
      if (!f.tiri) return null;
      const candidati = piuBassi(f.tiri);
      return { testo: candidati.length > 1 ? 'Pari merito: scegli tu' : 'Numero più basso', candidati, obbligatoria: true };
    }
    default: return null;
  }
}

/** Vero quando la carta ha tutto cio' che serve per premere "Fatto". */
export function pronta(s: Stato): boolean {
  const f = s.fase;
  if (f.tipo !== 'carta') return f.tipo === 'fermo' || f.tipo === 'sorsoCozza';
  switch (casella(f.casella).effetto.tipo) {
    case 'dadoBevi': return f.dado !== undefined;
    case 'moneta': return f.moneta !== undefined;
    case 'equilibrio': return f.stabile !== undefined;
    case 'dadoPiuBasso': return f.scelto !== undefined;
    default: return !domanda(s)?.obbligatoria || f.scelto !== undefined;
  }
}

function chiudiCarta(s: Stato, f: Carta, saltata: boolean, ev: Evento[]) {
  const io = s.turno, e = casella(f.casella).effetto;
  if (f.iniziale) { iniziaTurno(s, ev); return; }
  if (e.tipo === 'vittoria') { s.fase = { tipo: 'fine', vincitore: io }; return; }
  // "Salta / acqua" annulla la sfida, non gli effetti sul gioco (astemio, prigione, cambio giro).
  if (e.tipo === 'astemio') s.astemi = [...s.astemi.filter((x) => x !== io), io];
  if (e.tipo === 'prigione') s.prigione = [...s.prigione.filter((x) => x !== io), io];
  if (e.tipo === 'cambioGiro') s.verso = s.verso === 1 ? -1 : 1;
  if (!saltata && f.scelto) {
    if (e.tipo === 'cozza') s.cozze = [...s.cozze.filter((c) => !(c.chi === io && c.bersaglio === f.scelto)), { chi: io, bersaglio: f.scelto, fatti: 0 }];
    if (e.tipo === 'scambiaPosto') s.posti = s.posti.map((x) => (x === io ? f.scelto! : x === f.scelto ? io : x));
  }
  fineTurno(s, ev);
}

const TURNI_COZZA = 3;

function fineTurno(s: Stato, ev: Evento[]) {
  scadenzaCozze(s);
  passa(s);
  iniziaTurno(s, ev);
}

const scadenzaCozze = (s: Stato) => { s.cozze = s.cozze.filter((c) => !(c.chi === s.turno && c.fatti >= TURNI_COZZA)); };
const passa = (s: Stato) => {
  const n = s.posti.length;
  s.turno = s.posti[(s.posti.indexOf(s.turno) + s.verso + n) % n];
};

function iniziaTurno(s: Stato, ev: Evento[]) {
  const saltati: Id[] = [];
  for (;;) {
    const io = s.turno;
    s.astemi = s.astemi.filter((x) => x !== io);
    for (const c of s.cozze) if (c.chi === io) c.fatti++;
    if (!s.prigione.includes(io)) break;
    s.prigione = s.prigione.filter((x) => x !== io);
    saltati.push(io);
    ev.push({ tipo: 'prigione', id: io });
    scadenzaCozze(s);
    passa(s);
  }
  s.fase = s.cozze.some((c) => c.chi === s.turno)
    ? { tipo: 'sorsoCozza', saltati, bevono: [s.turno], esclusi: [] }
    : { tipo: 'tiro', saltati };
}

/** Ordine dei prossimi turni, a partire da chi gioca ora. */
export function ordineTurni(s: Stato): Id[] {
  const n = s.posti.length, i = s.posti.indexOf(s.turno);
  return s.posti.map((_, k) => s.posti[(i + k * s.verso + n * n) % n]);
}
