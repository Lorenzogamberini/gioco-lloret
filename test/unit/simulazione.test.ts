import { expect, it } from 'vitest';
import { chiBeve } from '../../src/motore/chiBeve';
import { quantita, recap } from '../../src/motore/conto';
import { applica, casella, domanda, nuovaPartita, pronta } from '../../src/motore/motore';
import type { Azione, Stato } from '../../src/motore/tipi';
import { NOMI } from './aiuti';

/** Generatore ripetibile: se una partita fallisce, il seme la riproduce. */
function caso(seme: number) {
  return () => { seme = (seme + 0x6d2b79f5) | 0; let t = Math.imul(seme ^ (seme >>> 15), 1 | seme); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
}

function prossima(s: Stato, r: () => number): Azione {
  const d6 = () => 1 + Math.floor(r() * 6), uno = <T>(l: T[]) => l[Math.floor(r() * l.length)];
  const f = s.fase;
  if (f.tipo === 'tiro') return { tipo: 'tira', valori: Array.from({ length: s.opzioni.dadi }, d6) };
  if (f.tipo === 'scegliScambio') return { tipo: 'scegli', id: uno(f.candidati) };
  if (f.tipo === 'carta') {
    if (r() < 0.05) return { tipo: 'salta' };
    if (r() < 0.05 && s.storia.length) return { tipo: 'annulla' };
    if (!pronta(s)) {
      const e = casella(f.casella).effetto.tipo;
      if (e === 'dadoBevi') return { tipo: 'dadoSfida', valore: d6() };
      if (e === 'moneta') return { tipo: 'moneta', esito: r() < 0.5 ? 'testa' : 'croce' };
      if (e === 'equilibrio') return { tipo: 'stabile', valore: r() < 0.5 };
      if (e === 'dadoPiuBasso' && s.opzioni.dado === 'digitale' && !f.tiri) return { tipo: 'tiriSfida', valori: Object.fromEntries(s.posti.map((x) => [x, d6()])) };
      return { tipo: 'scegli', id: uno(domanda(s)!.candidati) };
    }
  }
  return { tipo: 'fatto' };
}

it('2000 partite casuali da 2 a 20 giocatori finiscono sempre, senza stati impossibili', () => {
  for (let seme = 0; seme < 2000; seme++) {
    const r = caso(seme), n = 2 + (seme % 19);
    const g = NOMI.slice(0, n).map((id) => ({ id, nome: id, pedina: 'x', colore: '#fff', profilo: r() < 0.5 ? {} : { altezza: 150 + Math.floor(r() * 50), nascita: '1999-05-05' } }));
    let s = nuovaPartita(g, { dado: seme % 3 ? 'digitale' : 'fisico', dadi: seme % 2 ? 1 : 2 });
    let mosse = 0;
    while (s.fase.tipo !== 'fine') {
      const mossa = prossima(s, r), dopo = applica(s, mossa).stato;
      // il conto cresce esattamente di quanto dice la carta
      const totale = (x: Stato) => Object.values(x.conto.sorsi).reduce<number>((t, v) => t + v!, 0), q = quantita(s);
      if (mossa.tipo !== 'annulla' && totale(dopo) - totale(s) !== (mossa.tipo === 'fatto' && typeof q === 'number' ? chiBeve(s).length * q : 0)) throw new Error(`seme ${seme}: conto sbagliato`);
      if (dopo === s) throw new Error(`seme ${seme}: bloccato in ${JSON.stringify(s.fase)}`);
      s = dopo;
      if (++mosse > 20000) throw new Error(`seme ${seme}: partita infinita`);
      const ok = Object.values(s.posizioni).every((p) => p >= 1 && p <= 53) && new Set(s.posti).size === n && s.posti.includes(s.turno)
        && !chiBeve(s).some((x) => s.astemi.includes(x)) && s.cozze.every((c) => c.fatti <= 3 && c.chi !== c.bersaglio)
        && (s.fase.tipo !== 'tiro' || !s.prigione.includes(s.turno));
      if (!ok) throw new Error(`seme ${seme}: stato impossibile ${JSON.stringify({ ...s, storia: 0 })}`);
    }
    expect(s.posizioni[s.fase.vincitore]).toBe(53);
    for (const x of recap(s).righe) if (x.daChi.reduce((t, [, v]) => t + v, 0) > x.bevuti) throw new Error(`seme ${seme}: fatto bere piu' del bevuto`);
  }
}, 60_000);
