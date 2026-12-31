import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CASELLE } from '../../src/dati/caselle';

const cartella = 'public/caselle';
const file = (n: number, sotto = '') => `${cartella}/${sotto}${String(n).padStart(2, '0')}.webp`;

/** Larghezza e altezza dal blocco VP8 di un WebP con perdita. */
function misure(percorso: string) {
  const b = readFileSync(percorso);
  const i = b.indexOf('VP8 ') + 14;
  return [b.readUInt16LE(i) & 0x3fff, b.readUInt16LE(i + 2) & 0x3fff];
}

describe('caselle', () => {
  it('sono 53, in ordine e complete', () => {
    expect(CASELLE.map((c) => c.numero)).toEqual(Array.from({ length: 53 }, (_, i) => i + 1));
    for (const c of CASELLE) { expect(c.titolo).toBeTruthy(); expect(c.testo).toBeTruthy(); }
  });
  it('le caselle di movimento sono solo quelle previste', () => {
    const n = CASELLE.filter((c) => ['muovi', 'scambiaPedina'].includes(c.effetto.tipo)).map((c) => c.numero);
    expect(n).toEqual([19, 22, 35, 39, 40, 49]);
  });
  it('hanno immagine e miniatura con proporzioni corrette', () => {
    for (const { numero } of CASELLE) {
      expect(existsSync(file(numero, 'mini/'))).toBe(true);
      expect(misure(file(numero))).toEqual(numero === 53 ? [1024, 571] : [1024, 1024]);
    }
  });
  it('le immagini pesano meno di 20 MB', () => {
    const tot = readdirSync(cartella, { recursive: true }).reduce((s, f) => s + statSync(`${cartella}/${f}`).size, 0);
    expect(tot).toBeLessThan(20_000_000);
  });
});
