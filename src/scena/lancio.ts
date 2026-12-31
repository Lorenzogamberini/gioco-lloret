import * as THREE from 'three';
import { fondi, p, toro } from './forme';
import { facciaInAlto, geometriaDado, posaLancio, preparaLancio } from './dado';
import { libera } from './scena';
import { LANCIO } from './tempi';

export type Lanciato = { tipo: 'dado'; valore: number } | { tipo: 'moneta'; esito: 'testa' | 'croce' };

function faccia(scritta: string, disegna: (c: CanvasRenderingContext2D) => void) {
  const t = document.createElement('canvas'); t.width = t.height = 256;
  const c = t.getContext('2d')!;
  c.fillStyle = '#ffc233'; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = '#a86a08'; c.fillStyle = '#7a4a00'; c.lineWidth = 9; c.lineCap = 'round';
  c.beginPath(); c.arc(128, 128, 108, 0, 7); c.stroke();
  c.font = "46px 'Lilita One', sans-serif"; c.textAlign = 'center'; c.fillText(scritta, 128, 206);
  disegna(c);
  const x = new THREE.CanvasTexture(t); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4;
  return x;
}

function creaMoneta() {
  // testa: un beone che ride; croce: due bottiglie incrociate
  const testa = faccia('TESTA', (c) => { c.beginPath(); c.arc(128, 100, 52, 0, 7); c.stroke(); c.beginPath(); c.arc(110, 88, 7, 0, 7); c.arc(146, 88, 7, 0, 7); c.fill(); c.beginPath(); c.arc(128, 104, 27, 0.15, Math.PI - 0.15); c.closePath(); c.fill(); });
  const croce = faccia('CROCE', (c) => { for (const s of [-1, 1]) { c.save(); c.translate(128, 98); c.rotate(s * 0.75); c.beginPath(); c.roundRect(-13, -14, 26, 66, 7); c.fill(); c.fillRect(-6, -56, 12, 46); c.restore(); } });
  const lato = new THREE.MeshStandardMaterial({ color: '#e09b1a', roughness: 0.4 });
  const m = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, roughness: 0.45, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.25 });
  // il disco inferiore e' capovolto, cosi' la scritta si legge dritta quando la moneta si gira sull'asse x
  const g = new THREE.Group(), disco = new THREE.CircleGeometry(1, 48);
  const su = new THREE.Mesh(disco.clone().rotateX(-Math.PI / 2).translate(0, 0.081, 0), m(testa)), giu = new THREE.Mesh(disco.rotateX(Math.PI / 2).translate(0, -0.081, 0), m(croce));
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.16, 48, 1, true), lato), new THREE.Mesh(fondi([p(toro(1, 0.05, Math.PI * 2, 48), '#ffd76b', [0, 0.08, 0], [Math.PI / 2, 0, 0]), p(toro(1, 0.05, Math.PI * 2, 48), '#ffd76b', [0, -0.08, 0], [Math.PI / 2, 0, 0])]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 })), su, giu);
  return g;
}

/** Piccola scena sulla carta: un dado o una moneta che si fermano sul risultato gia' estratto. */
export function mostraLancio(tela: HTMLCanvasElement, cosa: Lanciato, anima: boolean): () => void {
  const renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true, alpha: true }), scena = new THREE.Scene();
  const w = tela.clientWidth, h = tela.clientHeight, camera = new THREE.PerspectiveCamera(24, w / h, 0.1, 50);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
  camera.position.set(0, 7.4, 3.7); camera.lookAt(0, 0.35, 0);
  const sole = new THREE.DirectionalLight('#ffe2c0', 2.4); sole.position.set(-3, 7, 4);
  scena.add(new THREE.HemisphereLight('#cfc4ff', '#8a6a9c', 1.9), sole);
  const oggetto: THREE.Object3D = cosa.tipo === 'dado' ? new THREE.Mesh(geometriaDado(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })) : creaMoneta();
  const ombra = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0b0520', transparent: true, opacity: 0.45 }));
  oggetto.scale.setScalar(cosa.tipo === 'dado' ? 1.75 : 1.15);
  scena.add(ombra, oggetto);
  const base = new THREE.Vector3(0, cosa.tipo === 'dado' ? 0.875 : 0.1, 0);
  const lancio = cosa.tipo === 'dado' ? preparaLancio(cosa.valore, base) : null;
  const x = new THREE.Vector3(1, 0, 0), giri = 5 + (cosa.tipo === 'moneta' && cosa.esito === 'croce' ? 0.5 : 0);

  let inizio = 0, raf = 0;
  const disegna = (t: number) => {
    if (lancio) posaLancio(lancio, t, oggetto.position, oggetto.quaternion);
    else { const k = Math.min(1, t / 0.94), a = 1 - (1 - k) ** 1.5; oggetto.position.copy(base); oggetto.position.y += Math.sin(k * Math.PI) * 2.3; oggetto.quaternion.setFromAxisAngle(x, a * giri * Math.PI * 2); }
    ombra.position.set(oggetto.position.x, 0, oggetto.position.z); ombra.scale.setScalar(1.25 + (oggetto.position.y - base.y) * 0.15);
    renderer.render(scena, camera);
    if (t >= 1) tela.dataset.esito = cosa.tipo === 'dado' ? String(facciaInAlto(oggetto.quaternion)) : new THREE.Vector3(0, 1, 0).applyQuaternion(oggetto.quaternion).y > 0 ? 'testa' : 'croce';
  };
  const giro = (ora: number) => { inizio ||= ora; const t = Math.min(1, (ora - inizio) / (LANCIO * 0.93)); disegna(t); if (t < 1) raf = requestAnimationFrame(giro); };
  if (anima) raf = requestAnimationFrame(giro); else disegna(1);
  return () => { cancelAnimationFrame(raf); libera(scena); renderer.dispose(); renderer.forceContextLoss(); };
}
