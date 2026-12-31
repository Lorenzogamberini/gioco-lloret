import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { creaAcqua, creaCozza, creaGiro, geometriaAnelloAcqua, geometriaCozzetta } from '../../src/scena/effetti';

describe('scenette', () => {
  const m = new THREE.MeshBasicMaterial(), qui = new THREE.Vector3(1, 0.16, 2);
  it('visibili durante, sparite dopo, senza numeri impossibili', () => {
    const giro = creaGiro(m), tutte = [creaCozza(m), creaAcqua(m), { gruppo: giro.gruppo, muovi: (t: number | null) => giro.muovi(t, true) }];
    for (const x of tutte) {
      x.muovi(null, qui, 0.5); expect(x.gruppo.visible).toBe(false);
      for (let t = 0; t < 1800; t += 20) {
        x.muovi(t, qui, 0.5); expect(x.gruppo.visible).toBe(true);
        x.gruppo.updateMatrixWorld(true);
        x.gruppo.traverse((o) => { if (!o.matrixWorld.elements.every(Number.isFinite)) throw new Error(`matrice rotta a ${t}`); });
      }
      x.muovi(1801, qui, 0.5); expect(x.gruppo.visible).toBe(false);
    }
  });
  it('segni piccoli e leggeri, sopra il tabellone', () => {
    for (const g of [geometriaCozzetta(), geometriaAnelloAcqua()]) {
      g.computeBoundingBox();
      expect(g.boundingBox!.min.y).toBeGreaterThanOrEqual(-0.01);
      expect(g.getAttribute('position').count / 3).toBeLessThan(5000);
    }
  });
});
