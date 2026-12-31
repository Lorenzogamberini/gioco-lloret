import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { PEDINE } from '../../src/dati/pedine';
import { FACCE, facciaInAlto, geometriaDado, orientamento, posaLancio, preparaLancio, puntini } from '../../src/scena/dado';
import { ANGOLI, FOV, vistaGenerale } from '../../src/scena/inquadratura';
import { geometriaPedina } from '../../src/scena/pedine';
import { CENTRI, PASSO, casellaIn, centro, misura, posto } from '../../src/scena/percorso';

describe('spirale', () => {
  it('53 caselle, ognuna accanto alla precedente, senza sovrapposizioni', () => {
    expect(CENTRI).toHaveLength(53);
    for (let n = 2; n <= 52; n++) expect(Math.hypot(centro(n).x - centro(n - 1).x, centro(n).z - centro(n - 1).z)).toBeCloseTo(PASSO);
    for (let a = 1; a <= 53; a++) for (let b = a + 1; b <= 53; b++) {
      const A = centro(a), B = centro(b), ma = misura(a), mb = misura(b);
      expect(Math.abs(A.x - B.x) >= (ma.w + mb.w) / 2 || Math.abs(A.z - B.z) >= (ma.h + mb.h) / 2, `${a}/${b}`).toBe(true);
    }
  });
  it('toccando il centro di una casella si trova quella casella', () => {
    for (let n = 1; n <= 53; n++) expect(casellaIn(centro(n).x, centro(n).z)).toBe(n);
    expect(casellaIn(50, 0)).toBeNull();
  });
});

it('da 1 a 20 pedine: basi mai sovrapposte, dentro la casella, centro dell’immagine libero', () => {
  for (const c of [1, 24, 53]) for (let n = 1; n <= 20; n++) {
    const posti = Array.from({ length: n }, (_, i) => posto(c, i, n)), { w, h } = misura(c);
    posti.forEach((a, i) => {
      expect(Math.abs(a.dx) + a.d / 2).toBeLessThanOrEqual(w / 2 + 0.1);
      expect(Math.abs(a.dz) + a.d / 2).toBeLessThanOrEqual(h / 2 + 0.1);
      if (n > 1) expect(Math.max(Math.abs(a.dx) / w, Math.abs(a.dz) / h)).toBeGreaterThan(0.3);
      posti.slice(i + 1).forEach((b) => expect(Math.hypot(a.dx - b.dx, a.dz - b.dz), `casella ${c}, ${n} pedine`).toBeGreaterThanOrEqual((a.d + b.d) / 2));
    });
  }
});

describe('dado', () => {
  it('ha i puntini giusti su ogni faccia e le opposte sommano 7', () => {
    for (let v = 1; v <= 6; v++) {
      expect(puntini(v)).toHaveLength(v);
      for (const c of puntini(v)) expect(c.dot(FACCE[v])).toBeCloseTo(0.5);
      expect(FACCE[v].clone().add(FACCE[7 - v]).length()).toBeCloseTo(0);
    }
    expect(geometriaDado().getAttribute('position').count).toBeGreaterThan(100);
  });
  it('si ferma sempre sul numero estratto, piatto e a terra', () => {
    const pos = new THREE.Vector3(), q = new THREE.Quaternion(), a = new THREE.Vector3(0, 1, 0);
    for (let k = 0; k < 600; k++) {
      const v = 1 + (k % 6);
      posaLancio(preparaLancio(v, a), 1, pos, q);
      expect(facciaInAlto(q)).toBe(v);
      expect(FACCE[v].clone().applyQuaternion(q).y).toBeCloseTo(1);
      expect(pos.distanceTo(a)).toBeCloseTo(0);
    }
    expect(facciaInAlto(orientamento(4, 2))).toBe(4);
  });
  it('non va mai sotto il tavolo', () => {
    const pos = new THREE.Vector3(), q = new THREE.Quaternion(), l = preparaLancio(3, new THREE.Vector3(0, 1, 0));
    for (let t = 0; t <= 1; t += 0.01) { posaLancio(l, t, pos, q); expect(pos.y).toBeGreaterThanOrEqual(0.999); }
  });
});

it('la vista generale contiene tutto il tabellone, da stretto a largo', () => {
  for (const aspetto of [0.45, 0.6, 0.8, 0.95, 1.2, 1.5, 2.2]) {
    const v = vistaGenerale(aspetto), cam = new THREE.PerspectiveCamera(FOV, aspetto, 0.1, 200);
    cam.position.copy(v.pos); cam.lookAt(v.mira); cam.updateMatrixWorld();
    const q = ANGOLI.map((a) => a.clone().project(cam));
    for (const n of q) { expect(Math.abs(n.x)).toBeLessThan(1); expect(Math.abs(n.y)).toBeLessThan(1); }
    // e lo riempie: almeno una direzione e' quasi piena
    expect(Math.max(...q.map((n) => Math.max(Math.abs(n.x), Math.abs(n.y))))).toBeGreaterThan(0.9);
  }
});

it('le 20 pedine sono modelli diversi, appoggiati a terra e dentro la base', () => {
  const impronte = new Set<string>();
  for (const [id] of PEDINE) {
    const g = geometriaPedina(id); g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    expect(min.y, id).toBeGreaterThanOrEqual(-0.02);
    expect(min.y, id).toBeLessThan(0.12);
    expect(max.y, id).toBeGreaterThan(0.55);
    expect(max.y, id).toBeLessThan(1.65);
    for (const v of [min.x, max.x, min.z, max.z]) expect(Math.abs(v), id).toBeLessThan(0.68);
    expect(g.getAttribute('position').count, id).toBeLessThan(9000);
    impronte.add([g.getAttribute('position').count, max.y.toFixed(3)].join());
  }
  expect(impronte.size).toBe(20);
});
