import * as THREE from 'three';
import { cil, cono, fondi, p, toro } from './forme';
import { geometriaPedina } from './pedine';

/** Gabbia che sta intorno a una pedina (base di raggio 0.5). */
export function geometriaGabbia(): THREE.BufferGeometry {
  const barre = 10, r = 0.62, h = 1.62;
  return fondi([
    ...Array.from({ length: barre }, (_, i) => { const a = (i / barre) * Math.PI * 2; return p(cil(0.035, 0.035, h, 6), '#8b90a8', [Math.cos(a) * r, h / 2, Math.sin(a) * r]); }),
    p(toro(r, 0.055), '#5b607a', [0, 0.04, 0], [Math.PI / 2, 0, 0]), p(toro(r, 0.04), '#5b607a', [0, 0.85, 0], [Math.PI / 2, 0, 0]), p(toro(r, 0.055), '#5b607a', [0, h, 0], [Math.PI / 2, 0, 0]),
    p(cono(r + 0.03, 0.26, 10), '#5b607a', [0, h + 0.13, 0]), p(toro(0.09, 0.03, Math.PI * 2, 10), '#ffc233', [0, h + 0.33, 0]),
  ]);
}

export interface Brindisi { gruppo: THREE.Group; muovi: (t: number | null) => void }

/** Due boccali che si scontrano due volte, con gli schizzi di schiuma. `t` va da 0 a 1. */
export function creaBrindisi(materia: THREE.Material): Brindisi {
  const gruppo = new THREE.Group(), geo = geometriaPedina('boccale');
  const boccali = [-1, 1].map((lato) => { const g = new THREE.Group(), m = new THREE.Mesh(geo, materia); m.rotation.y = lato < 0 ? Math.PI : 0; g.add(m); g.scale.setScalar(1.55); gruppo.add(g); return g; });
  const N = 34, gocce = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 6, 5), new THREE.MeshBasicMaterial({ color: '#fff6e0' }), N);
  gocce.frustumCulled = false; gruppo.add(gocce); gruppo.visible = false;
  // schizzi sempre uguali: ventaglio regolare verso l'alto
  const lanci = Array.from({ length: N }, (_, i) => { const a = i * 2.4, v = 1.3 + ((i * 7) % 10) * 0.17; return new THREE.Vector3(Math.cos(a) * v, 2.4 + ((i * 5) % 9) * 0.3, Math.sin(a) * v * 0.7); });
  const m = new THREE.Matrix4(), URTO = 0.27;
  return {
    gruppo,
    muovi: (t) => {
      gruppo.visible = t !== null && t < 1.05;
      if (t === null || !gruppo.visible) return;
      // distanza dal centro: arrivano, urto, piccolo rimbalzo, secondo urto, si alzano per bere
      const d = t < URTO ? 4.2 * (1 - (t / URTO) ** 2) : t < 0.46 ? 0.5 * Math.sin(((t - URTO) / (0.46 - URTO)) * Math.PI) : 0;
      const su = t > 0.58 ? ((t - 0.58) / 0.42) ** 2 : 0;
      boccali.forEach((b, i) => {
        const lato = i ? 1 : -1;
        b.position.set(lato * (0.72 + d + su * 0.5), 0.85 + su * 4.5 + Math.sin(Math.min(1, t / URTO) * Math.PI) * 0.3, 1);
        b.rotation.z = lato * (0.2 - Math.min(0.3, d * 0.2) - su * 0.9);
      });
      const s = (t - URTO) * 1.9;
      lanci.forEach((v, i) => m.makeScale(s > 0 ? 1 : 0, s > 0 ? 1 : 0, s > 0 ? 1 : 0).setPosition(v.x * s, 2.2 + v.y * s - 4.9 * s * s, 1 + v.z * s) && gocce.setMatrixAt(i, m));
      gocce.instanceMatrix.needsUpdate = true;
    },
  };
}
