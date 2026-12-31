import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Terna = [number, number, number];

/** Un pezzo colorato e gia' posizionato, pronto da fondere con gli altri. */
export function p(geo: THREE.BufferGeometry, colore: THREE.ColorRepresentation, pos: Terna = [0, 0, 0], rot: Terna = [0, 0, 0], scala: Terna | number = 1): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const s = typeof scala === 'number' ? new THREE.Vector3(scala, scala, scala) : new THREE.Vector3(...scala);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), s));
  const c = new THREE.Color(colore), n = g.getAttribute('position').count, v = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(v, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(v, 3));
  for (const nome of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(nome)) g.deleteAttribute(nome);
  return g;
}
/** Fonde i pezzi in una sola geometria: un solo disegno per la scheda grafica. */
export function fondi(pezzi: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = mergeGeometries(pezzi)!;
  pezzi.forEach((x) => x.dispose());
  return g;
}

export const cil = (alto: number, basso: number, h: number, seg = 14, aperto = false) => new THREE.CylinderGeometry(alto, basso, h, seg, 1, aperto);
export const sfera = (r: number, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b);
/** Mezza sfera appoggiata a terra. */
export const cupola = (r: number) => new THREE.SphereGeometry(r, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
export const scat = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const cono = (r: number, h: number, seg = 12) => new THREE.ConeGeometry(r, h, seg);
export const toro = (r: number, t: number, arco = Math.PI * 2, seg = 20) => new THREE.TorusGeometry(r, t, 8, seg, arco);
export const tornio = (profilo: [number, number][], seg = 16) => new THREE.LatheGeometry(profilo.map(([x, y]) => new THREE.Vector2(x, y)), seg);
export const tubo = (punti: Terna[], r: number, seg = 14) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punti.map((q) => new THREE.Vector3(...q))), seg, r, 7);
