import { describe, expect, it } from 'vitest';
import { applica } from '../../src/motore/motore';
import { arriva, carta, fai, partita, tira } from './aiuti';

const avvisi = (s: ReturnType<typeof partita>, ...v: number[]) =>
  applica(s, { tipo: 'tira', valori: v }).eventi.flatMap((e) => (e.tipo === 'avviso' ? [e.testo] : []));

describe('catene', () => {
  it('19 → 1: torna all’inizio e si rifà il brindisi', () => {
    const s = arriva(19);
    expect(s.posizioni.a).toBe(1);
    expect(carta(s).casella).toBe(1);
    expect(carta(s).iniziale).toBeUndefined();
    expect(fai(s, { tipo: 'fatto' }).turno).toBe('b');
  });
  it('35 → 32', () => { const s = arriva(35); expect(s.posizioni.a).toBe(32); expect(carta(s).casella).toBe(32); });
  it('39 → 41', () => { const s = arriva(39); expect(s.posizioni.a).toBe(41); expect(carta(s).casella).toBe(41); });
  it('49 → 39 → 41 nello stesso turno, con gli avvisi giusti', () => {
    const p = partita(4, { a: 43 });
    const s = tira(p, 6);
    expect(s.posizioni.a).toBe(41);
    expect(carta(s).casella).toBe(41);
    expect(s.turno).toBe('a');
    expect(avvisi(p, 6)).toEqual(['49: vai alla 39', '39: avanza alla 41']);
  });
  it('rimbalzo semplice: 51 + 4 → 51', () => {
    const p = partita(3, { a: 51 }), s = tira(p, 4);
    expect(s.posizioni.a).toBe(51);
    expect(carta(s).casella).toBe(51);
    const salti = applica(p, { tipo: 'tira', valori: [4] }).eventi.flatMap((e) => (e.tipo === 'salto' ? [e.percorso] : []));
    expect(salti).toEqual([[52, 53], [52, 51]]);
  });
  it('rimbalzo + 49 + 39: 52 + 5 → 49 → 39 → 41', () => {
    const p = partita(3, { a: 52 });
    expect(tira(p, 5).posizioni.a).toBe(41);
    expect(avvisi(p, 5)).toEqual(['Troppo! Rimbalzi alla 49', '49: vai alla 39', '39: avanza alla 41']);
  });
  it('numero esatto: vince', () => {
    const s = tira(partita(3, { a: 50 }), 3);
    expect(carta(s).casella).toBe(53);
    expect(carta(s).bevono).toEqual(['b', 'c']);
    expect(fai(s, { tipo: 'fatto' }).fase).toEqual({ tipo: 'fine', vincitore: 'a' });
  });
  it('22: scambio col primo e sfida della nuova casella; l’altro viene solo spostato', () => {
    const s = arriva(22, 4, { b: 37, c: 5, d: 8 });
    expect(s.posizioni).toEqual({ a: 37, b: 22, c: 5, d: 8 });
    expect(carta(s).casella).toBe(37);
  });
  it('22 da primo: scambio con l’ultimo', () => {
    const s = arriva(22, 3, { b: 10, c: 5 });
    expect(s.posizioni).toEqual({ a: 5, b: 10, c: 22 });
  });
  it('22 da primo a pari merito: conta come primo', () => {
    expect(arriva(22, 3, { b: 22, c: 5 }).posizioni).toEqual({ a: 5, b: 22, c: 22 });
  });
  it('40: scambio con l’ultimo; da ultimo (anche pari merito) col primo', () => {
    expect(arriva(40, 3, { b: 45, c: 5 }).posizioni).toEqual({ a: 5, b: 45, c: 40 });
    expect(arriva(40, 3, { b: 45, c: 42 }).posizioni).toEqual({ a: 45, b: 40, c: 42 });
    expect(arriva(40, 3, { b: 40, c: 42 }).posizioni).toEqual({ a: 42, b: 40, c: 40 });
  });
  it('a pari merito sceglie il giocatore di turno e poi la catena riprende', () => {
    const s = arriva(22, 4, { b: 49, c: 49, d: 5 });
    expect(s.fase).toMatchObject({ tipo: 'scegliScambio', candidati: ['b', 'c'] });
    const dopo = fai(s, { tipo: 'scegli', id: 'c' });
    expect(dopo.posizioni).toEqual({ a: 41, b: 49, c: 22, d: 5 }); // 22 → 49 → 39 → 41
    expect(dopo.turno).toBe('a');
  });
  it('22 → 40 → si torna sulla 22: ci si ferma senza sfida', () => {
    // a va alla 40 al posto di b (che finisce sulla 22, ultimo); la 40 lo rimanda sulla 22.
    const s = arriva(22, 3, { b: 40, c: 30 });
    expect(s.posizioni).toEqual({ a: 22, b: 40, c: 30 });
    expect(s.fase).toEqual({ tipo: 'fermo', casella: 22 });
    expect(fai(s, { tipo: 'fatto' }).turno).toBe('b');
  });
  it('40 → 22 → si torna sulla 40: ci si ferma', () => {
    const s = arriva(40, 3, { b: 22, c: 30 });
    expect(s.posizioni).toEqual({ a: 40, b: 22, c: 30 });
    expect(s.fase).toEqual({ tipo: 'fermo', casella: 40 });
  });
  it('22 → 40 → un terzo ancora più indietro', () => {
    const s = arriva(22, 3, { b: 40, c: 11 });
    expect(s.posizioni).toEqual({ a: 11, b: 22, c: 40 });
    expect(carta(s).casella).toBe(11);
  });
  it('22 → 35 → 32, 22 → 19 → 1, 40 → 19 → 1', () => {
    expect(arriva(22, 3, { b: 35, c: 4 }).posizioni.a).toBe(32);
    expect(arriva(22, 3, { b: 21, c: 19 }).posizioni.a).toBe(1);
    expect(arriva(40, 3, { b: 45, c: 19 }).posizioni.a).toBe(1);
  });
  it('22 → 39 → 41 e 40 → 39 → 41', () => {
    expect(arriva(22, 3, { b: 39, c: 4 }).posizioni.a).toBe(41);
    expect(arriva(40, 3, { b: 45, c: 39 }).posizioni.a).toBe(41);
  });
  it('tutti sulla stessa casella: nessuno si muove', () => {
    const s = arriva(22, 3, { b: 22, c: 22 });
    expect(s.posizioni).toEqual({ a: 22, b: 22, c: 22 });
    expect(s.fase.tipo).toBe('fermo');
  });
  it('ogni partenza e ogni tiro finiscono su una casella che non sposta, o fermi per il loop', () => {
    const mobili = [19, 22, 35, 39, 40, 49];
    for (let da = 1; da < 53; da++) for (let d = 1; d <= 12; d++) for (const b of [1, 19, 22, 30, 39, 40, 49, 52]) for (const c of [3, 22, 40, 51]) {
      const s = tira(partita(3, { a: da, b, c }, {}, { dado: 'digitale', dadi: 2 }), Math.max(1, d - 6), Math.min(6, Math.max(1, d - Math.max(1, d - 6))));
      if (s.fase.tipo === 'carta') expect(mobili).not.toContain(s.posizioni.a);
      else expect(['fermo', 'scegliScambio']).toContain(s.fase.tipo);
    }
  });
});
