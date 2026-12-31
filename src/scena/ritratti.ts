import * as THREE from 'three';
import { PEDINE } from '../dati/pedine';
import { geometriaPedina } from './pedine';

/** Fotografa una volta sola i 20 modelli, per usarli accanto ai nomi. */
export async function ritratti(): Promise<Record<string, string>> {
  const L = 128, tela = document.createElement('canvas'); tela.width = tela.height = L;
  const r = new THREE.WebGLRenderer({ canvas: tela, alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setSize(L, L, false);
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(24, 1, 0.1, 30), sole = new THREE.DirectionalLight('#fff1dc', 2.6);
  sole.position.set(-3, 5, 6); s.add(sole, new THREE.HemisphereLight('#ffffff', '#b08a9c', 2));
  const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); s.add(m);
  const esito: Record<string, string> = {}, q = new THREE.Vector3();
  for (const [id] of PEDINE) {
    m.geometry = geometriaPedina(id); m.rotation.y = -0.35;
    m.geometry.computeBoundingSphere();
    const b = m.geometry.boundingSphere!;
    q.copy(b.center).applyEuler(m.rotation);
    c.position.set(q.x, q.y + 0.9, q.z + b.radius * 4.6); c.lookAt(q); r.render(s, c);
    esito[id] = tela.toDataURL('image/png');
    m.geometry.dispose();
    await new Promise((ok) => setTimeout(ok));
  }
  m.material.dispose(); r.dispose(); r.forceContextLoss();
  return esito;
}
