import * as THREE from 'three';
import { COLONNE, PASSO, RIGHE } from './percorso';

export const FOV = 38;
export interface Vista { pos: THREE.Vector3; mira: THREE.Vector3 }

export function daAngolo(mira: THREE.Vector3, distanza: number, elevazione: number, azimut = 0): Vista {
  const o = new THREE.Vector3(Math.sin(azimut) * Math.cos(elevazione), Math.sin(elevazione), Math.cos(azimut) * Math.cos(elevazione));
  return { mira: mira.clone(), pos: mira.clone().addScaledVector(o, distanza) };
}

/** Angoli del tabellone, con un po' d'aria sopra per le pedine e i nomi. */
export const ANGOLI = (() => {
  const x = (COLONNE * PASSO) / 2, z = (RIGHE * PASSO) / 2;
  return [[-x, 0, z], [x, 0, z], [-x, 0.5, -z], [x, 0.5, -z]].map((v) => new THREE.Vector3(...(v as [number, number, number])));
})();

/** Vista generale: la piu' vicina possibile che mostra tutto il tabellone, in verticale e in orizzontale. */
export function vistaGenerale(aspetto: number): Vista {
  // In verticale si guarda piu' dall'alto, in orizzontale piu' di taglio: il tabellone riempie meglio lo schermo.
  const elevazione = THREE.MathUtils.degToRad(THREE.MathUtils.clamp(74 - 14 * aspetto, 50, 66));
  const cam = new THREE.PerspectiveCamera(FOV, aspetto, 0.1, 200), mira = new THREE.Vector3(), q = new THREE.Vector3();
  const misura = (d: number) => {
    const v = daAngolo(mira, d, elevazione);
    cam.position.copy(v.pos); cam.lookAt(v.mira); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    let su = -9, giu = 9, lato = 0;
    for (const a of ANGOLI) { q.copy(a).project(cam); su = Math.max(su, q.y); giu = Math.min(giu, q.y); lato = Math.max(lato, Math.abs(q.x)); }
    return { su, giu, lato };
  };
  let d = 20;
  for (let giro = 0; giro < 6; giro++) {
    let min = 5, max = 80;
    for (let i = 0; i < 24; i++) { d = (min + max) / 2; const m = misura(d); if (m.lato < 0.97 && (m.su - m.giu) / 2 < 0.96) max = d; else min = d; }
    d = max;
    const m = misura(d);
    mira.z -= ((m.su + m.giu) / 2) * d * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) / Math.sin(elevazione);
  }
  return daAngolo(mira, d, elevazione);
}
