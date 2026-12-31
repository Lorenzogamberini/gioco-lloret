import { describe, expect, it } from 'vitest';
import { chiBeve, protetti } from '../../src/motore/chiBeve';
import { applica, domanda, ordineTurni, pronta } from '../../src/motore/motore';
import type { Profilo, Stato } from '../../src/motore/tipi';
import { arriva, carta, fai, partita, tira } from './aiuti';

const P: Record<string, Profilo> = {
  a: { sesso: 'M', nascita: '1990-07-01', altezza: 181, occhi: 'chiari', biondo: true, tatuaggi: false, studente: false, lavoratore: true, coppia: 'b' },
  b: { sesso: 'F', nascita: '2004-12-31', altezza: 160, occhi: 'scuri', biondo: false, tatuaggi: true, studente: true, lavoratore: false, coppia: 'a' },
  c: { sesso: 'X', nascita: '1985-06-30', altezza: 180, occhi: 'scuri', biondo: false, tatuaggi: false, studente: true, lavoratore: true, coppia: 'esterno' },
  d: { sesso: 'M', nascita: '2004-12-31', altezza: 195, occhi: 'chiari', biondo: false, tatuaggi: false, studente: false, lavoratore: false, coppia: 'nessuno' },
};
const FATTO = { tipo: 'fatto' } as const;

describe('chi beve, casella per casella', () => {
  const attesi: Record<number, string> = {
    2: 'a', 4: 'a', 5: 'bd', 6: 'd', 7: 'ad', 8: 'abd', 9: 'abcd', 10: 'b', 11: '', 12: 'b', 13: 'ad', 14: '', 16: 'a', 17: '', 18: 'a',
    20: 'abc', 24: 'a', 25: '', 28: 'b', 29: '', 30: '', 32: 'a', 33: 'c', 36: 'b', 37: '', 38: 'c', 42: '', 44: 'ad', 46: 'bd', 48: 'ac', 50: 'bc', 52: 'bc',
  };
  for (const [n, chi] of Object.entries(attesi)) {
    it(`${n} → ${chi || 'nessuno'}`, () => {
      const s = arriva(Number(n), 4, {}, P);
      expect(chiBeve(s).join('')).toBe(chi);
      expect(carta(s).daVerificare).toEqual([]);
      expect(pronta(s)).toBe(true);
    });
  }
  it('1: brindisi iniziale per tutti, poi tocca al primo', () => {
    const s = arriva(19, 4, {}, P);
    expect(chiBeve(s).join('')).toBe('abcd');
  });
  it('15: tu e i più vicini, anche a pari merito', () => {
    expect(chiBeve(arriva(15, 4, { b: 12, c: 18, d: 1 })).join('')).toBe('abc');
    expect(chiBeve(arriva(15, 3, { b: 15, c: 14 })).join('')).toBe('ab');
  });
  it('34: il più vicino alla fine, a pari merito tutti', () => {
    expect(chiBeve(arriva(34, 3, { b: 50, c: 50 })).join('')).toBe('bc');
    expect(chiBeve(arriva(34, 3, { b: 5, c: 6 })).join('')).toBe('a');
  });
  it('profilo mancante: da verificare, aggiungibile a mano', () => {
    const s = arriva(24, 3, {}, { a: { biondo: true } });
    expect(carta(s).daVerificare).toEqual(['b', 'c']);
    expect(chiBeve(fai(s, { tipo: 'alterna', id: 'c' })).join('')).toBe('ac');
  });
  it('correzione a mano: togliere e rimettere', () => {
    let s = fai(arriva(2), { tipo: 'alterna', id: 'a' }, { tipo: 'alterna', id: 'd' });
    expect(chiBeve(s)).toEqual(['d']);
    s = fai(s, { tipo: 'alterna', id: 'a' });
    expect(chiBeve(s)).toEqual(['a', 'd']);
  });
});

describe('scelte e sfide', () => {
  it('3: serve scegliere chi beve', () => {
    const s = arriva(3);
    expect(pronta(s)).toBe(false);
    expect(applica(s, FATTO).stato).toBe(s);
    expect(chiBeve(fai(s, { tipo: 'scegli', id: 'c' }))).toEqual(['c']);
    expect(applica(s, { tipo: 'scegli', id: 'a' }).stato).toBe(s);
  });
  it('21: scambio di posto; tocca a chi siede dopo il nuovo posto; destra e sinistra aggiornate', () => {
    const s = fai(arriva(21), { tipo: 'scegli', id: 'c' }, FATTO);
    expect(s.posti.join('')).toBe('cbad');
    expect(s.turno).toBe('d');
    const t = tira({ ...s, posizioni: { ...s.posizioni, d: 5 } }, 1);
    expect(chiBeve(t)).toEqual(['a']); // 6: alla destra di d ora c'e' a
  });
  it('23 e 26: pari e dispari con un dado solo', () => {
    for (const [n, beve] of [[23, (v: number) => v % 2 === 1], [26, (v: number) => v % 2 === 0]] as const)
      for (let v = 1; v <= 6; v++) expect(chiBeve(fai(arriva(n), { tipo: 'dadoSfida', valore: v })).length === 1).toBe(beve(v));
    expect(pronta(arriva(23))).toBe(false);
  });
  it('30: si inverte il giro ma non destra e sinistra', () => {
    const s = fai(arriva(30), FATTO);
    expect(s.turno).toBe('d');
    expect(ordineTurni(s).join('')).toBe('dcba');
    expect(chiBeve(tira({ ...s, posizioni: { ...s.posizioni, d: 5 } }, 1))).toEqual(['c']);
  });
  it('31 e 41: il più basso si cerca solo tra gli altri; a pari merito sceglie chi gioca', () => {
    const s = fai(arriva(41), { tipo: 'tiriSfida', valori: { b: 2, c: 5, d: 6 } });
    expect(carta(s).scelto).toBe('b');
    expect(chiBeve(s)).toEqual(['a']);
    const t = fai(arriva(31), { tipo: 'tiriSfida', valori: { b: 2, c: 5, d: 2 } });
    expect(pronta(t)).toBe(false);
    expect(domanda(t)!.candidati).toEqual(['b', 'd']);
    expect(chiBeve(fai(t, { tipo: 'scegli', id: 'd' }))).toEqual([]);
    const f = arriva(41, 3, {}, {}, { dado: 'fisico', dadi: 1 });
    expect(domanda(f)!.candidati).toEqual(['b', 'c']);
  });
  it('43: beve solo con testa', () => {
    expect(chiBeve(fai(arriva(43), { tipo: 'moneta', esito: 'testa' }))).toEqual(['a']);
    expect(chiBeve(fai(arriva(43), { tipo: 'moneta', esito: 'croce' }))).toEqual([]);
  });
  it('45: chi perde tra te e chi è a destra', () => {
    const s = arriva(45);
    expect(domanda(s)!.candidati).toEqual(['a', 'd']);
    expect(chiBeve(fai(s, { tipo: 'scegli', id: 'd' }))).toEqual(['d']);
  });
  it('47: indicare chi ha preso la vodka è facoltativo', () => {
    expect(pronta(arriva(47))).toBe(true);
    expect(chiBeve(fai(arriva(47), { tipo: 'scegli', id: 'c' }))).toEqual(['c']);
  });
  it('51: beve solo se è stabile', () => {
    expect(pronta(arriva(51))).toBe(false);
    expect(chiBeve(fai(arriva(51), { tipo: 'stabile', valore: true }))).toEqual(['a']);
    expect(chiBeve(fai(arriva(51), { tipo: 'stabile', valore: false }))).toEqual([]);
  });
  it('"Salta / acqua" chiude qualsiasi carta e passa il turno', () => {
    for (let n = 2; n < 53; n++) {
      const s = arriva(n, 4, { b: 11, c: 12, d: 13 });
      if (s.fase.tipo === 'scegliScambio') continue;
      expect(fai(s, { tipo: 'salta' }).fase.tipo).toBe('tiro');
    }
    expect(fai(fai(arriva(27), { tipo: 'scegli', id: 'b' }), { tipo: 'salta' }).cozze).toEqual([]);
  });
});

describe('effetti che durano', () => {
  /** Fa giocare un turno innocuo (casella 11 o 37) a chi tocca. */
  const turnoVuoto = (s: Stato) => {
    if (s.fase.tipo === 'sorsoCozza') s = fai(s, FATTO);
    return fai(tira({ ...s, posizioni: { ...s.posizioni, [s.turno]: 10 } }, 1), FATTO);
  };
  it('42: salta un turno solo', () => {
    let s = fai(arriva(42, 3), FATTO);
    s = turnoVuoto(turnoVuoto(s));
    expect(s.turno).toBe('b');
    expect(s.fase).toMatchObject({ saltati: ['a'] });
    expect(turnoVuoto(turnoVuoto(s)).turno).toBe('a');
  });
  it('42 in due: l’altro gioca due volte', () => {
    expect(turnoVuoto(fai(arriva(42, 2), FATTO)).turno).toBe('b');
  });
  it('tutti in prigione: non si blocca', () => {
    const s = { ...partita(3, { a: 10 }), prigione: ['b', 'c'] };
    expect(turnoVuoto(s).turno).toBe('a');
  });
  it('25: astemio fino al suo prossimo turno, senza sostituti', () => {
    let s = fai(arriva(25, 3), FATTO);
    expect(s.astemi).toEqual(['a']);
    const t = tira({ ...s, posizioni: { ...s.posizioni, b: 5 } }, 1); // 6: a destra di b c'e' a
    expect(chiBeve(t)).toEqual([]);
    expect(protetti(t)).toEqual(['a']);
    expect(applica(t, { tipo: 'alterna', id: 'a' }).stato).toBe(t);
    s = turnoVuoto(turnoVuoto(s));
    expect(s.turno).toBe('a');
    expect(s.astemi).toEqual([]);
  });
  it('27: sorso a inizio turno per 3 turni e ogni volta che beve l’altro', () => {
    let s = fai(arriva(27, 3), { tipo: 'scegli', id: 'b' }, FATTO);
    expect(chiBeve(tira({ ...s, posizioni: { ...s.posizioni, b: 1 } }, 1)).sort()).toEqual(['a', 'b']);
    for (let giro = 1; giro <= 3; giro++) {
      s = turnoVuoto(turnoVuoto(s));
      expect(s.turno).toBe('a');
      expect(s.fase.tipo).toBe('sorsoCozza');
      expect(chiBeve(s)).toEqual(['a']);
      s = turnoVuoto(s);
      expect(s.cozze.length).toBe(giro < 3 ? 1 : 0);
    }
    s = turnoVuoto(turnoVuoto(s));
    expect(s.fase.tipo).toBe('tiro');
  });
  it('27: la correzione a mano decide anche per la cozza', () => {
    const s = { ...partita(3, { a: 1 }), cozze: [{ chi: 'c', bersaglio: 'a', fatti: 0 }] };
    const t = tira(s, 1);
    expect(chiBeve(t)).toEqual(['a', 'c']);
    expect(chiBeve(fai(t, { tipo: 'alterna', id: 'a' }))).toEqual([]);
    expect(chiBeve(fai(t, { tipo: 'alterna', id: 'c' }))).toEqual(['a']);
  });
  it('cozze reciproche e a catena: ognuno beve una volta', () => {
    const s = { ...partita(3, { a: 1 }), cozze: [{ chi: 'c', bersaglio: 'b', fatti: 0 }, { chi: 'b', bersaglio: 'a', fatti: 0 }, { chi: 'a', bersaglio: 'b', fatti: 0 }] };
    expect(chiBeve(tira(s, 1))).toEqual(['a', 'b', 'c']);
    expect(chiBeve(tira({ ...s, astemi: ['b'] }, 1))).toEqual(['a']);
  });
  it('prigione e cozza: il turno saltato conta, senza sorso', () => {
    let s: Stato = { ...partita(2, { b: 10 }), turno: 'b', prigione: ['a'], cozze: [{ chi: 'a', bersaglio: 'b', fatti: 2 }] };
    s = turnoVuoto(s);
    expect(s.turno).toBe('b');
    expect(s.cozze).toEqual([]);
  });
  it('prigione e astemio: la protezione finisce anche se il turno salta', () => {
    const s = turnoVuoto({ ...partita(2, { b: 10 }), turno: 'b', prigione: ['a'], astemi: ['a'] });
    expect(s.astemi).toEqual([]);
  });
  it('gli effetti si possono togliere a mano', () => {
    const s = { ...partita(2), prigione: ['a'], astemi: ['b'], cozze: [{ chi: 'a', bersaglio: 'b', fatti: 0 }] };
    const t = fai(s, { tipo: 'togliEffetto', effetto: 'prigione', id: 'a' }, { tipo: 'togliEffetto', effetto: 'astemio', id: 'b' }, { tipo: 'togliEffetto', effetto: 'cozza', id: 'a' });
    expect([t.prigione, t.astemi, t.cozze]).toEqual([[], [], []]);
  });
});

describe('annulla', () => {
  const dinamico = ({ storia: _, ...r }: Stato) => r;
  it('ripristina posizioni, posti, verso, effetti e turno per ogni casella', () => {
    for (let n = 2; n <= 53; n++) {
      const prima: Stato = { ...partita(4, { a: n - 1, b: 11, c: 14, d: 30 }), astemi: ['c'], cozze: [{ chi: 'd', bersaglio: 'a', fatti: 1 }] };
      let s = tira(prima, 1);
      if (domanda(s)?.candidati.length) s = fai(s, { tipo: 'scegli', id: domanda(s)!.candidati[0] });
      expect(dinamico(fai(s, { tipo: 'annulla' }))).toEqual(dinamico(prima));
      s = applica(s, { tipo: 'salta' }).stato;
      expect(dinamico(fai(s, { tipo: 'annulla' }))).toEqual(dinamico(prima));
    }
  });
  it('più volte di seguito, e nulla da annullare all’inizio', () => {
    const p = partita(3);
    expect(applica(p, { tipo: 'annulla' }).stato).toBe(p);
    const s = tira(fai(tira(p, 1), FATTO), 1);
    expect(dinamico(fai(s, { tipo: 'annulla' }, { tipo: 'annulla' }))).toEqual(dinamico(p));
  });
  it('sopravvive a salvataggio e riapertura', () => {
    const s = fai(arriva(27), { tipo: 'scegli', id: 'b' }, FATTO);
    expect(JSON.parse(JSON.stringify(s))).toEqual(s);
  });
});
it('tiri impossibili rifiutati', () => {
  const s = partita(2);
  for (const v of [[0], [7], [1.5], []]) expect(applica(s, { tipo: 'tira', valori: v }).stato).toBe(s);
  expect(applica(arriva(2), { tipo: 'tira', valori: [3] }).eventi).toEqual([]);
});
