import { afterEach, describe, expect, it, vi } from 'vitest';
import { recap } from '../../src/motore/conto';
import { applica, nuovaPartita } from '../../src/motore/motore';
import type { Id, Stato } from '../../src/motore/tipi';
import { NOMI, arriva, fai, partita, tira } from './aiuti';

const FATTO = { tipo: 'fatto' } as const;
const riga = (s: Stato, id: Id) => recap(s).righe.find((r) => r.id === id)!;
/** Differenza rispetto al brindisi iniziale, che vale 1 sorso a testa. */
const bevuti = (s: Stato) => Object.fromEntries(s.posti.map((id) => [id, riga(s, id).bevuti - 1]).filter(([, n]) => n));

describe('conto delle bevute', () => {
  it('START: 1 sorso a testa, merito di nessuno', () => {
    const s = partita(3);
    expect(s.conto.sorsi).toEqual({ a: 1, b: 1, c: 1 });
    expect(recap(s).carnefici).toEqual([]);
  });
  it('bevi per la tua carta: conta come bevuto, non come fatto bere', () => {
    const s = fai(arriva(2), FATTO);
    expect(bevuti(s)).toEqual({ a: 2 }); expect(riga(s, 'a').fatti).toBe(0);
    expect(bevuti(fai(arriva(4), FATTO))).toEqual({ a: 1 });
    expect(bevuti(fai(arriva(18), FATTO))).toEqual({ a: 2 });
    expect(bevuti(fai(arriva(32), FATTO))).toEqual({ a: 1 });
  });
  it('3: i 3 sorsi sono merito di chi sceglie', () => {
    const s = fai(arriva(3), { tipo: 'scegli', id: 'c' }, FATTO);
    expect(bevuti(s)).toEqual({ c: 3 }); expect(riga(s, 'a').aChi).toEqual([['c', 3]]); expect(riga(s, 'c').daChi).toEqual([['a', 3]]);
    expect(recap(s).coppie).toEqual([{ da: 'a', a: 'c', sorsi: 3 }]);
  });
  it('un gruppo che beve e\' merito di chi e\' di turno, anche con le correzioni a mano', () => {
    const p = { a: { sesso: 'F' }, b: { sesso: 'F' }, c: { sesso: 'F' }, d: { sesso: 'M' } } as const;
    const s = fai(arriva(10, 4, {}, p), { tipo: 'alterna', id: 'b' }, { tipo: 'alterna', id: 'd' }, FATTO);
    expect(bevuti(s)).toEqual({ a: 1, c: 1, d: 1 });
    expect(Object.fromEntries(riga(s, 'a').aChi)).toEqual({ c: 1, d: 1 });
  });
  it('45: il merito e\' di chi vince la sfida', () => {
    const perdeAltro = fai(arriva(45), { tipo: 'scegli', id: 'd' }, FATTO), perdoIo = fai(arriva(45), { tipo: 'scegli', id: 'a' }, FATTO);
    expect(riga(perdeAltro, 'a').aChi).toEqual([['d', 2]]);
    expect(riga(perdoIo, 'd').aChi).toEqual([['a', 2]]); expect(bevuti(perdoIo)).toEqual({ a: 2 });
  });
  it('waterfall, cocktail, vodka e bicchiere finale stanno a parte', () => {
    const w = fai(arriva(9), FATTO);
    expect(bevuti(w)).toEqual({}); expect(riga(w, 'b').speciali).toEqual([['waterfall', 1]]); expect(riga(w, 'a').specialiFatti).toEqual([['waterfall', 3]]);
    expect(riga(fai(arriva(16), FATTO), 'a').speciali).toEqual([['cocktail', 1]]);
    const v = fai(arriva(47), { tipo: 'scegli', id: 'b' }, FATTO);
    expect(riga(v, 'b').speciali).toEqual([['vodka', 1]]);
    const f = fai(arriva(53), FATTO);
    expect(f.fase.tipo).toBe('fine'); expect(riga(f, 'a').speciali).toEqual([]); expect(riga(f, 'a').specialiFatti).toEqual([['bicchiere', 3]]);
  });
  it('cozza: a inizio turno per conto suo, al seguito quanto dice la carta', () => {
    const cozza = [{ chi: 'b', bersaglio: 'a', fatti: 0 }];
    const s = fai(tira({ ...partita(3, { a: 1 }), cozze: cozza }, 1), FATTO);
    expect(bevuti(s)).toEqual({ a: 2, b: 2 }); expect(riga(s, 'a').aChi).toEqual([['b', 2]]);
    expect(s.fase.tipo).toBe('sorsoCozza');
    const t = fai(s, FATTO);
    expect(bevuti(t)).toEqual({ a: 2, b: 3 }); expect(riga(t, 'b').daChi).toEqual([['a', 2]]);
  });
  it('saltare non conta, l\'astemio non beve, annulla corregge il conto', () => {
    expect(bevuti(fai(arriva(2), { tipo: 'salta' }))).toEqual({});
    expect(bevuti(fai(tira({ ...partita(4, { a: 8 }), posizioni: { a: 5, b: 1, c: 1, d: 1 }, astemi: ['d'] }, 1), FATTO))).toEqual({});
    const s = fai(arriva(2), FATTO);
    expect(bevuti(fai(s, { tipo: 'annulla' }))).toEqual({});
  });
  it('pari merito: compaiono tutti; la rivincita riparte da zero', () => {
    expect(recap(partita(3)).spugne).toHaveLength(3);
    expect(nuovaPartita(partita(3).giocatori, { dado: 'digitale', dadi: 1 }).conto.sorsi).toEqual({});
  });
});

describe('partite salvate prima del recap', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('si riprendono, contano da li\' in poi e si possono annullare', async () => {
    const vecchia = JSON.parse(JSON.stringify(fai(arriva(2), FATTO)));
    delete vecchia.conto; vecchia.storia.forEach((d: { conto?: unknown }) => delete d.conto);
    vi.stubGlobal('localStorage', { getItem: (k: string) => (k === 'lloret.partita' ? JSON.stringify(vecchia) : null) });
    const { archivio } = await import('../../src/archivio');
    const s = archivio.partita()!;
    expect(s.conto).toMatchObject({ sorsi: {}, parziale: true });
    expect(applica(s, { tipo: 'annulla' }).stato.conto.sorsi).toEqual({});
    expect(recap(s).righe).toHaveLength(4);
    expect(NOMI).toHaveLength(20);
  });
});
