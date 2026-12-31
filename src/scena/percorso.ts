/** Dove stanno le caselle e le pedine. Solo numeri: si prova senza grafica. */

/** Distanza fra i centri di due caselle vicine (il lato di una casella e' 1). */
export const PASSO = 1.17;
export const COLONNE = 7, RIGHE = 8;
/** La 53 e' orizzontale e occupa il centro della spirale. */
export const LARGA_53 = 2.14, ALTA_53 = 2.14 * (571 / 1024);

export interface Punto { x: number; z: number }

/** Spirale rettangolare in senso antiorario: dalla casella 1, davanti a sinistra, fino al centro. */
export const CENTRI: readonly Punto[] = (() => {
  const punti: Punto[] = [];
  const metti = (c: number, r: number) => { if (punti.length < 52) punti.push({ x: (c - 3) * PASSO, z: (r - 3.5) * PASSO }); };
  for (let a = 0; punti.length < 52; a++) {
    const c0 = a, c1 = COLONNE - 1 - a, r0 = a, r1 = RIGHE - 1 - a;
    for (let c = c0; c <= c1; c++) metti(c, r1);
    for (let r = r1 - 1; r >= r0; r--) metti(c1, r);
    for (let c = c1 - 1; c >= c0; c--) metti(c, r0);
    for (let r = r0 + 1; r < r1; r++) metti(c0, r);
  }
  // Restano liberi quattro posti (colonne 2-3, righe 3-4): li' sta il traguardo.
  punti.push({ x: -0.5 * PASSO, z: 0 });
  return punti;
})();

export const centro = (casella: number) => CENTRI[casella - 1];
export const misura = (casella: number) => (casella === 53 ? { w: LARGA_53, h: ALTA_53 } : { w: 1, h: 1 });

/** Casella piu' vicina a un punto toccato, se ce n'e' una. */
export function casellaIn(x: number, z: number): number | null {
  const i = CENTRI.findIndex((c, k) => { const m = misura(k + 1); return Math.abs(x - c.x) <= m.w / 2 + 0.08 && Math.abs(z - c.z) <= m.h / 2 + 0.08; });
  return i < 0 ? null : i + 1;
}

export interface Posto { dx: number; dz: number; /** diametro della base */ d: number }

/**
 * Posto della pedina `i` su `n` nella stessa casella: lungo il bordo, a distanze uguali
 * e con gli angoli sempre occupati, cosi' le basi non si toccano e il centro resta libero.
 */
export function posto(casella: number, i: number, n: number): Posto {
  const { w, h } = misura(casella);
  if (n === 1) return { dx: w * 0.5 - 0.27, dz: h * 0.5 - 0.27, d: 0.56 };
  const perLato = Math.max(1, Math.ceil(n / 4)), d = Math.min(0.36, (0.84 / perLato) * 0.94);
  const lx = w - Math.max(0.16, d * 0.9), lz = h - Math.max(0.16, d * 0.9);
  // i primi vanno davanti e ai lati, dove si vedono meglio; si riempie un lato alla volta a rotazione
  const lato = i % 4, k = Math.floor(i / 4) / perLato;
  const [ux, uz] = [[-0.5 + k, 0.5], [0.5, 0.5 - k], [0.5 - k, -0.5], [-0.5, -0.5 + k]][lato];
  return { dx: ux * lx, dz: uz * lz, d: Math.min(d, (Math.min(lx, lz) / perLato) * 0.94) };
}
