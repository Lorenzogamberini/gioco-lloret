import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { fondi, p } from './forme';

const SU = new THREE.Vector3(0, 1, 0);

/** Verso di ogni faccia: la somma di due facce opposte fa sempre 7. */
export const FACCE: Record<number, THREE.Vector3> = {
  1: new THREE.Vector3(0, 1, 0), 6: new THREE.Vector3(0, -1, 0),
  2: new THREE.Vector3(0, 0, 1), 5: new THREE.Vector3(0, 0, -1),
  3: new THREE.Vector3(1, 0, 0), 4: new THREE.Vector3(-1, 0, 0),
};
const PUNTI: Record<number, [number, number][]> = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

/** Centri dei puntini di una faccia, su un dado di lato 1. */
export function puntini(valore: number): THREE.Vector3[] {
  const n = FACCE[valore], u = new THREE.Vector3(n.y, n.z, n.x), v = new THREE.Vector3().crossVectors(n, u);
  return PUNTI[valore].map(([a, b]) => n.clone().multiplyScalar(0.5).addScaledVector(u, a * 0.25).addScaledVector(v, b * 0.25));
}

export function geometriaDado(): THREE.BufferGeometry {
  const pezzi = [p(new RoundedBoxGeometry(1, 1, 1, 3, 0.13), '#fff6e4')];
  for (let v = 1; v <= 6; v++) {
    const q = new THREE.Quaternion().setFromUnitVectors(SU, FACCE[v]), e = new THREE.Euler().setFromQuaternion(q);
    for (const c of puntini(v)) pezzi.push(p(new THREE.CylinderGeometry(v === 1 ? 0.13 : 0.095, v === 1 ? 0.13 : 0.095, 0.012, 16), v === 1 ? '#d8342b' : '#2a1400', c.toArray(), [e.x, e.y, e.z]));
  }
  return fondi(pezzi);
}

/** Orientamento finale con `valore` in alto e il dado girato di `yaw`. */
export const orientamento = (valore: number, yaw = 0) =>
  new THREE.Quaternion().setFromAxisAngle(SU, yaw).multiply(new THREE.Quaternion().setFromUnitVectors(FACCE[valore], SU));

/** Il numero che si legge davvero in alto con questo orientamento. */
export function facciaInAlto(q: THREE.Quaternion): number {
  return Number(Object.entries(FACCE).map(([v, n]) => [v, n.clone().applyQuaternion(q).y] as const).sort((a, b) => b[1] - a[1])[0][0]);
}

export interface Lancio { fine: THREE.Quaternion; asse: THREE.Vector3; giri: number; da: THREE.Vector3; a: THREE.Vector3 }

/** Prepara un lancio che si ferma per forza su `valore`: il caso decide solo la traiettoria. */
export function preparaLancio(valore: number, a: THREE.Vector3, caso = Math.random): Lancio {
  const lato = caso() < 0.5 ? -1 : 1;
  return {
    fine: orientamento(valore, (caso() - 0.5) * 0.9), a,
    asse: new THREE.Vector3(1, caso() * 0.5, -lato * (0.5 + caso() * 0.6)).normalize(), giri: 3 + caso() * 1.5,
    da: a.clone().add(new THREE.Vector3(lato * 4.5, 0, 5)),
  };
}

/** Posa del dado all'istante t (0..1): corre rallentando, rimbalza tre volte, si ferma. */
export function posaLancio(l: Lancio, t: number, pos: THREE.Vector3, rot: THREE.Quaternion) {
  const k = 1 - (1 - t) ** 2.4;
  pos.lerpVectors(l.da, l.a, k);
  const s = t < 0.42 ? [t / 0.42, 2.6] : t < 0.72 ? [(t - 0.42) / 0.3, 1] : t < 0.9 ? [(t - 0.72) / 0.18, 0.28] : [1, 0];
  pos.y = l.a.y + (t < 0.42 ? s[1] * (1 - s[0] ** 2) : 4 * s[1] * s[0] * (1 - s[0]));
  rot.setFromAxisAngle(l.asse, -((1 - Math.min(1, t / 0.92)) ** 1.6) * l.giri * Math.PI * 2).multiply(l.fine);
}
