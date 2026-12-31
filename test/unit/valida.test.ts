import { expect, it } from 'vitest';
import { partitaValida } from '../../src/valida';
import { nuovaPartita } from '../../src/motore/motore';
import { applica } from '../../src/motore/motore';
import { fai, partita, tira } from './aiuti';

const copia = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

it('ogni stato raggiunto giocando si rilegge dal telefono', () => {
  // anche il primo istante e la fine
  let s = nuovaPartita(partita(3).giocatori, { dado: 'fisico', dadi: 1 });
  let seme = 7; const d6 = () => 1 + ((seme = (seme * 16807) % 2147483647) % 6);
  for (let i = 0; i < 4000 && s.fase.tipo !== 'fine'; i++) {
    expect(partitaValida(copia(s)), JSON.stringify(s.fase)).toBe(true);
    const f = s.fase, ids = s.posti;
    const prove = f.tipo === 'tiro' ? [{ tipo: 'tira', valori: [d6()] }] : f.tipo === 'scegliScambio' ? [{ tipo: 'scegli', id: f.candidati[0] }]
      : [{ tipo: 'fatto' }, { tipo: 'dadoSfida', valore: d6() }, { tipo: 'moneta', esito: 'testa' }, { tipo: 'stabile', valore: true }, ...ids.map((id) => ({ tipo: 'scegli', id }))];
    for (const a of prove) { const d = applica(s, a as Parameters<typeof applica>[1]).stato; if (d !== s) { s = d; break; } }
  }
  expect(s.fase.tipo).toBe('fine'); expect(partitaValida(copia(s))).toBe(true);
});
it('i dati rovinati si scartano', () => {
  const s = partita(3);
  for (const x of [null, 5, [], {}, { ...s, turno: 'z' }, { ...s, posti: ['a', 'a', 'b'] }, { ...s, posizioni: { a: 1, b: 0, c: 2 } }, { ...s, fase: { tipo: 'carta', casella: 54 } }, { ...s, giocatori: [] }, { ...s, opzioni: null }, { ...s, conto: { sorsi: {} } }]) expect(partitaValida(x)).toBe(false);
});
it('cozza tolta a mano mentre le tocca il sorso: si passa al tiro', () => {
  const s = fai(tira({ ...partita(3), cozze: [{ chi: 'b', bersaglio: 'c', fatti: 0 }] }, 1), { tipo: 'fatto' });
  expect(s.fase.tipo).toBe('sorsoCozza');
  expect(fai(s, { tipo: 'togliEffetto', effetto: 'cozza', id: 'b' })).toMatchObject({ cozze: [], fase: { tipo: 'tiro' } });
});
