import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cil, cono, cupola, fondi, p, scat, sfera, tubo } from './forme';
import { ALTA_53, CENTRI, COLONNE, LARGA_53, PASSO, RIGHE, centro, misura } from './percorso';

/** Generatore ripetibile: la spiaggia e' sempre la stessa. */
function caso(seme: number) { return () => { seme = (seme * 16807) % 2147483647; return seme / 2147483647; }; }

export const ALTEZZA_CASELLA = 0.16;
export const NEBBIA = '#7b3a63';

function tela(w: number, h: number, disegna: (c: CanvasRenderingContext2D) => void) {
  const t = document.createElement('canvas'); t.width = w; t.height = h;
  disegna(t.getContext('2d')!);
  const x = new THREE.CanvasTexture(t); x.colorSpace = THREE.SRGBColorSpace;
  return x;
}

function sabbia() {
  const r = caso(7);
  const t = tela(256, 256, (c) => {
    c.fillStyle = '#d9a877'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) { c.fillStyle = ['#e8bd8c', '#c08d5f', '#f3d0a0', '#b27f55'][i % 4]; c.globalAlpha = 0.5; c.fillRect(r() * 256, r() * 256, 1 + r() * 1.5, 1 + r() * 1.5); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(16, 16);
  return t;
}

function cielo() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d;
      void main(){ float h = clamp(normalize(d).y, 0., 1.);
        vec3 c = mix(vec3(1., .50, .24), vec3(.80, .24, .40), smoothstep(0., .13, h));
        c = mix(c, vec3(.27, .12, .42), smoothstep(.1, .34, h)); c = mix(c, vec3(.07, .045, .2), smoothstep(.3, .8, h));
        float s = distance(normalize(d), normalize(vec3(-.32, .055, -1.)));
        c += vec3(1., .72, .36) * smoothstep(.1, .085, s) + vec3(.55, .24, .08) * exp(-s * 5.);
        gl_FragColor = vec4(c, 1.);
      }`,
  });
  return new THREE.Mesh(new THREE.SphereGeometry(90, 24, 16), m);
}

function mare() {
  const m = new THREE.ShaderMaterial({
    transparent: true, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 u; void main(){ u = (modelMatrix * vec4(position, 1.)).xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 u; uniform float t;
      void main(){ float riva = -8.6 + sin(u.x * .5 + t * .5) * .3 + sin(u.x * 1.3 - t * .7) * .13; float f = riva - u.y;
        if (f < 0.) discard;
        float o = sin(u.y * 2.4 + t * 1.1 + sin(u.x * .8) * 1.4) * sin(u.x * 1.1 + t * .4);
        vec3 c = mix(vec3(.10, .52, .56), vec3(.07, .15, .36), smoothstep(0., 9., f)); c = mix(c, vec3(.86, .36, .36), smoothstep(8., 55., f));
        c += vec3(1., .6, .35) * smoothstep(.62, 1., o) * .35 * smoothstep(1., 8., f) * exp(-abs(u.x + (-u.y) * .30 - 1.) * .13);
        float schiuma = smoothstep(.42, .1, f) + smoothstep(.12, 0., abs(f - 1.1 - sin(u.x * .9 + t * .6) * .25)) * .5;
        gl_FragColor = vec4(mix(c, vec3(1., .93, .86), clamp(schiuma, 0., 1.)), smoothstep(0., .25, f) * .95);
      }`,
  });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(180, 80).rotateX(-Math.PI / 2), m);
  g.position.set(0, 0.03, -47);
  return { mesh: g, tempo: m.uniforms.t };
}

const palma = (x: number, z: number, h: number, piega: number, r: () => number) => {
  const cima: [number, number, number] = [x + piega, h, z];
  return [
    p(tubo([[x, -0.1, z], [x + piega * 0.25, h * 0.4, z], [x + piega * 0.65, h * 0.75, z], cima], 0.17, 10), '#7a4e2c'),
    ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2 + r(), c = Math.cos(a), s = Math.sin(a);
      return p(tubo([[0, 0, 0], [c * 0.8, 0.35, s * 0.8], [c * 1.6, 0.05, s * 1.6], [c * 2.1, -0.75, s * 2.1]], 0.2, 8), i % 2 ? '#1f7a4a' : '#2a9457', cima, [0, 0, 0], [1, 0.55, 1]); }),
    ...[0, 2, 4].map((a) => p(sfera(0.17, 8, 6), '#4d2d14', [cima[0] + Math.cos(a) * 0.24, h - 0.15, z + Math.sin(a) * 0.24])),
  ];
};
const ombrellone = (x: number, z: number, c: string) => [
  p(cil(0.04, 0.04, 2.1, 6), '#f7f1e2', [x, 1.05, z], [0, 0, 0.12]),
  ...Array.from({ length: 8 }, (_, i) => p(new THREE.ConeGeometry(1.15, 0.5, 2, 1, true, (i / 8) * Math.PI * 2, Math.PI / 4), i % 2 ? '#fff3e0' : c, [x - 0.13, 2.05, z], [0, 0, 0.12])),
];
const telo = (x: number, z: number, a: number, c: string) => [p(scat(0.85, 0.03, 1.7), c, [x, 0.03, z], [0, a, 0]), ...[-0.5, 0, 0.5].map((k) => p(scat(0.86, 0.035, 0.16), '#fff3e0', [x + Math.sin(a) * k, 0.03, z + Math.cos(a) * k], [0, a, 0]))];

function arredi() {
  const r = caso(11);
  return fondi([
    ...palma(-6.4, -5.6, 4.6, 1, r), ...palma(-7.6, -3.4, 3.6, -0.7, r), ...palma(6.6, -6.1, 5, -0.9, r), ...palma(8, -2.8, 3.8, 0.8, r),
    ...ombrellone(-6.6, 0.6, '#ff5a5f'), ...ombrellone(6.7, 1.4, '#23b5c9'), ...telo(-6.2, 2.2, 0.5, '#23b5c9'), ...telo(6.3, 3.1, -0.4, '#ff7a45'), ...telo(-6.5, 5, -0.2, '#c04ad0'),
    // chiosco
    p(scat(3, 1.1, 1), '#8a5630', [-0.4, 0.55, -7.4]), p(scat(3.3, 0.12, 1.3), '#c78a4e', [-0.4, 1.15, -7.4]), ...[-1.5, 1.5].flatMap((x) => [p(cil(0.07, 0.07, 2.6, 6), '#5f3a1f', [x - 0.4, 1.3, -6.9]), p(cil(0.07, 0.07, 2.6, 6), '#5f3a1f', [x - 0.4, 1.3, -8])]),
    p(cono(2.7, 0.95, 4).rotateY(Math.PI / 4), '#c98f38', [-0.4, 3, -7.45], [0, 0, 0], [1, 1, 0.55]), ...Array.from({ length: 7 }, (_, i) => p(cil(0.05, 0.08, 0.36, 7), ['#2fb457', '#ffb02e', '#ff4b6e', '#3fa9ff'][i % 4], [-1.6 + i * 0.4, 1.38, -7.4])),
    // falo'
    ...Array.from({ length: 6 }, (_, i) => p(cil(0.08, 0.08, 0.9, 6), '#5a3418', [-5.7 + Math.cos(i) * 0.16, 0.24, 6.2 + Math.sin(i) * 0.16], [Math.sin(i) * 1.1, 0, -Math.cos(i) * 1.1])), ...Array.from({ length: 9 }, (_, i) => p(sfera(0.13, 6, 5), '#75686b', [-5.7 + Math.cos(i * 0.7) * 0.58, 0.05, 6.2 + Math.sin(i * 0.7) * 0.58])),
    // casse, pallone, stelle marine
    p(scat(0.8, 0.5, 0.55), '#c33b32', [5.6, 0.25, 6.2], [0, 0.4, 0]), p(scat(0.84, 0.1, 0.6), '#fff3e0', [5.6, 0.53, 6.2], [0, 0.4, 0]), p(sfera(0.3), '#ffd23f', [6.6, 0.28, 5.3]),
    ...Array.from({ length: 10 }, () => p(sfera(0.12 + r() * 0.12, 6, 5), '#a58a78', [(r() < 0.5 ? -1 : 1) * (5 + r() * 4), 0.02, -8 + r() * 15], [0, 0, 0], [1.3, 0.5, 1])), p(cupola(0.5), '#e2b685', [6.9, 0, -0.6], [0, 0, 0], [1.6, 0.6, 1.2]),
    ...PALI.map(([x, z]) => p(cil(0.06, 0.08, 3.1, 7), '#6a4326', [x, 1.5, z])),
  ]);
}

/** Pali che reggono le luci intorno al tabellone. */
const PALI: [number, number][] = [[-5.2, 5.4], [-5.2, -0.4], [-5.2, -6], [0, -6.4], [5.2, -6], [5.2, -0.4], [5.2, 5.4]];
const TINTE = ['#ffd27a', '#ff8fb4', '#8fe8ff', '#ffb066', '#b6ff9a'];

function lucine() {
  const punti: THREE.Vector3[] = [], fili: THREE.BufferGeometry[] = [];
  for (let i = 1; i < PALI.length; i++) {
    const [ax, az] = PALI[i - 1], [bx, bz] = PALI[i], curva: [number, number, number][] = [];
    for (let k = 0; k <= 10; k++) { const t = k / 10; curva.push([ax + (bx - ax) * t, 3 - Math.sin(t * Math.PI) * 0.7, az + (bz - az) * t]); if (k % 2) punti.push(new THREE.Vector3(...curva[k])); }
    fili.push(p(tubo(curva, 0.015, 12), '#2b1a2e'));
  }
  const g = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({ fog: false }), punti.length), m = new THREE.Matrix4();
  punti.forEach((q, i) => { g.setMatrixAt(i, m.makeTranslation(q.x, q.y - 0.09, q.z)); g.setColorAt(i, new THREE.Color(TINTE[i % TINTE.length])); });
  return { mesh: g, fili: fondi(fili), punti };
}

const alone = () => tela(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fffffff0'); g.addColorStop(0.3, '#ffffff55'); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });

export interface Ambiente { gruppo: THREE.Group; anima: (t: number) => void }

export function creaAmbiente(leggera: boolean): Ambiente {
  const gruppo = new THREE.Group(), r = caso(3);
  const Materia = leggera ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
  const opaco = new Materia({ vertexColors: true, side: THREE.DoubleSide });
  const terra = new THREE.PlaneGeometry(70, 46, leggera ? 1 : 70, leggera ? 1 : 46).rotateX(-Math.PI / 2);
  if (!leggera) {
    const q = terra.getAttribute('position');
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i) + 14, lontano = Math.max(0, Math.max(Math.abs(x) - 5.5, z - 6)); q.setY(i, Math.min(0.5, lontano * 0.1) * (Math.sin(x * 1.3) * Math.cos(z * 0.9) + r() * 0.4) - 0.02); }
    terra.computeVertexNormals();
  }
  const suolo = new THREE.Mesh(terra, new Materia({ map: sabbia(), color: '#b9acd0' })); suolo.position.z = 14; suolo.receiveShadow = true;
  const acqua = mare(), luci = lucine();
  const mobili = new THREE.Mesh(arredi(), opaco); mobili.castShadow = !leggera; mobili.receiveShadow = !leggera;
  gruppo.add(cielo(), suolo, acqua.mesh, mobili, luci.mesh, new THREE.Mesh(luci.fili, new THREE.MeshBasicMaterial({ vertexColors: true })));

  // stelle
  const stelle = new Float32Array(240 * 3);
  for (let i = 0; i < 240; i++) { const a = r() * Math.PI * 2, h = 0.25 + r() * 0.75, k = Math.sqrt(1 - h * h); stelle.set([Math.cos(a) * k * 85, h * 85, Math.sin(a) * k * 85], i * 3); }
  gruppo.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(stelle, 3)), new THREE.PointsMaterial({ color: '#fff3e0', size: 2, sizeAttenuation: false, fog: false })));

  // fuoco
  const fiamme = [['#ff6a1f', 0.36, 0.95], ['#ffb02e', 0.25, 0.7], ['#fff0a8', 0.13, 0.42]].map(([c, raggio, h]) => {
    const f = new THREE.Mesh(new THREE.ConeGeometry(raggio as number, h as number, 8).translate(0, (h as number) / 2, 0), new THREE.MeshBasicMaterial({ color: c as string, fog: false, transparent: true, opacity: 0.92 }));
    f.position.set(-5.7, 0.25, 6.2); gruppo.add(f); return f;
  });
  const bagliori: THREE.Sprite[] = [];
  const tex = alone();
  const aggiungiAlone = (q: THREE.Vector3, colore: string, s: number, o: number) => { const a = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: colore, blending: THREE.AdditiveBlending, depthWrite: false, opacity: o, fog: false })); a.position.copy(q); a.scale.setScalar(s); gruppo.add(a); return a; };
  bagliori.push(aggiungiAlone(new THREE.Vector3(-5.7, 0.7, 6.2), '#ff8a3c', 4.2, 0.75));
  if (!leggera) luci.punti.forEach((q, i) => aggiungiAlone(q, TINTE[i % TINTE.length], 0.95, 0.5));

  // luce: tramonto caldo di lato, cielo viola, falo' e lampadine
  gruppo.add(new THREE.HemisphereLight('#8d86ff', '#7a5688', leggera ? 2.1 : 1.6));
  const sole = new THREE.DirectionalLight('#ffbe8e', leggera ? 1.5 : 1.7); sole.position.set(-9, 10, 6);
  if (!leggera) {
    sole.castShadow = true; sole.shadow.mapSize.set(1024, 1024); sole.shadow.bias = -0.0008; sole.shadow.normalBias = 0.03; sole.shadow.radius = 3;
    Object.assign(sole.shadow.camera, { left: -9, right: 9, top: 10, bottom: -10, near: 1, far: 34 });
  }
  gruppo.add(sole);
  // le lampadine scaldano il tabellone
  if (!leggera) for (const x of [-4.6, 4.6]) { const l = new THREE.PointLight('#ffc07a', 16, 11, 1.7); l.position.set(x, 3, -2); gruppo.add(l); }
  const fuoco = leggera ? null : new THREE.PointLight('#ff8a3c', 22, 10, 1.6);
  if (fuoco) { fuoco.position.set(-5.2, 1.3, 5.8); gruppo.add(fuoco); }

  return {
    gruppo,
    anima: (t) => {
      acqua.tempo.value = t;
      fiamme.forEach((f, i) => { const k = 1 + Math.sin(t * (9 + i * 3) + i) * 0.13 + Math.sin(t * 23 + i * 2) * 0.06; f.scale.set(1.05 - (k - 1) * 0.6, k, 1.05 - (k - 1) * 0.6); f.rotation.y = t * (1 + i); });
      bagliori[0].material.opacity = 0.68 + Math.sin(t * 11) * 0.08;
      if (fuoco) fuoco.intensity = 21 + Math.sin(t * 13) * 2 + Math.sin(t * 29) * 1.2;
    },
  };
}

const LATO = 256, COL = 8, ALT = 7;

/** Tutte le caselle in una sola immagine, col numero ben visibile nell'angolo. */
function atlante(percorsi: string[], grande: string, pronta: () => void, leggera: boolean) {
  const k = 1, lato = LATO, t = document.createElement('canvas');
  t.width = COL * lato; t.height = ALT * lato;
  const c = t.getContext('2d')!;
  c.fillStyle = '#4a2f1b'; c.fillRect(0, 0, t.width, t.height);
  const tex = new THREE.CanvasTexture(t); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = leggera ? 4 : 8;
  const numero = (n: number, x: number, y: number) => {
    const testo = String(n), a = lato * 0.27;
    c.font = `${lato * 0.24}px 'Lilita One', sans-serif`;
    const w = Math.max(a, c.measureText(testo).width + lato * 0.1);
    c.fillStyle = '#1d1140'; c.beginPath(); c.roundRect(x, y, w, a, [0, 0, lato * 0.09, 0]); c.fill();
    c.fillStyle = '#ffd23f'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(testo, x + w / 2, y + a * 0.54);
  };
  const carica = (src: string) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  void Promise.all([document.fonts?.load("24px 'Lilita One'"), ...percorsi.map(carica), carica(grande)]).then(([, ...img]) => {
    img.forEach((im, i) => {
      if (i === 52) { const y = 6 * lato, x = 4 * lato; if (im) c.drawImage(im as HTMLImageElement, x, y, 455 * k, 254 * k); numero(53, x, y); return; }
      const x = (i % COL) * lato, y = Math.floor(i / COL) * lato;
      if (im) c.drawImage(im as HTMLImageElement, x, y, lato, lato);
      numero(i + 1, x, y);
    });
    tex.needsUpdate = true; pronta();
  });
  return tex;
}

export function creaTabellone(percorsi: string[], grande: string, leggera: boolean, pronta: () => void): THREE.Group {
  const gruppo = new THREE.Group();
  const facce = CENTRI.map((q, i) => {
    const m = misura(i + 1), g = new THREE.PlaneGeometry(m.w - 0.05, m.h - 0.05).rotateX(-Math.PI / 2).translate(q.x, (i === 52 ? 0.12 : 0) + ALTEZZA_CASELLA + 0.004, q.z);
    const [x, y, w, h] = i === 52 ? [4 * LATO, 6 * LATO, 455, 254] : [(i % COL) * LATO, Math.floor(i / COL) * LATO, LATO, LATO];
    const uv = g.getAttribute('uv'), W = COL * LATO, H = ALT * LATO, e = 2;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (x + e + uv.getX(k) * (w - 2 * e)) / W, 1 - (y + e + (1 - uv.getY(k)) * (h - 2 * e)) / H);
    return g;
  });
  const tex = atlante(percorsi, grande, pronta, leggera);
  const cima = new THREE.Mesh(mergeGeometries(facce)!, leggera ? new THREE.MeshBasicMaterial({ map: tex, fog: false }) : new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.75 }));
  cima.receiveShadow = !leggera;

  const r = caso(5), legno: THREE.BufferGeometry[] = [
    p(scat(COLONNE * PASSO + 0.5, 0.1, RIGHE * PASSO + 0.5), '#8b5a33', [0, 0.02, 0]),
    ...Array.from({ length: 13 }, (_, i) => p(scat(0.03, 0.102, RIGHE * PASSO + 0.5), '#6b4225', [-4 + i * 0.666, 0.0205, 0])),
  ];
  // passerella chiara fra una casella e la successiva: si vede subito dove prosegue il percorso
  for (let n = 2; n <= 53; n++) {
    const a = centro(n - 1), b = centro(n), orizzontale = Math.abs(a.x - b.x) > Math.abs(a.z - b.z);
    legno.push(p(orizzontale ? scat(0.5, 0.05, 0.44) : scat(0.44, 0.05, 0.5), '#ffd23f', [n === 53 ? a.x : (a.x + b.x) / 2, 0.08, n === 53 ? a.z + 0.6 : (a.z + b.z) / 2]));
  }
  CENTRI.forEach((q, i) => {
    const m = misura(i + 1), speciale = i === 0 ? '#3ddc84' : i === 52 ? '#ffc233' : ['#7a4b2a', '#855430', '#6f4425'][Math.floor(r() * 3)];
    legno.push(p(scat(m.w, i === 52 ? ALTEZZA_CASELLA + 0.06 : ALTEZZA_CASELLA - 0.06, m.h), speciale, [q.x, i === 52 ? 0.17 : 0.11, q.z]));
  });
  // colonnine dorate ai lati del traguardo
  const f = centro(53);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) legno.push(p(cil(0.05, 0.07, 0.5, 8), '#ffc233', [f.x + sx * (LARGA_53 / 2 - 0.02), 0.3, f.z + sz * (ALTA_53 / 2 + 0.2)]), p(sfera(0.09, 8, 6), '#ff5a5f', [f.x + sx * (LARGA_53 / 2 - 0.02), 0.6, f.z + sz * (ALTA_53 / 2 + 0.2)]));
  const base = new THREE.Mesh(fondi(legno), new (leggera ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial)({ vertexColors: true }));
  base.receiveShadow = base.castShadow = !leggera;
  gruppo.add(base, cima);
  return gruppo;
}
