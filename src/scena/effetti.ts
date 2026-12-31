import * as THREE from 'three';
import { cil, cono, fondi, p, sfera, tornio, toro } from './forme';
import { ASTEMIO, CAMBIO, COZZA } from './tempi';

/** Mezzo guscio di cozza: cerniera a terra nell'origine, pancia verso +x, madreperla all'interno. */
function geometriaValva(): THREE.BufferGeometry {
  const mezza = (r: number) => new THREE.SphereGeometry(r, 16, 14, 0, Math.PI).rotateY(Math.PI / 2);
  const g = fondi([p(mezza(1), '#27356e'), p(mezza(0.93), '#cdbcf2'), p(toro(0.965, 0.045, Math.PI * 2, 28), '#8fa2ff', [0, 0, 0], [0, Math.PI / 2, 0])]);
  const v = g.getAttribute('position');
  for (let i = 0; i < v.count; i++) {
    const y = v.getY(i), largo = 0.86 + 0.14 * y; // un po' piu' stretta alla cerniera
    v.setXYZ(i, v.getX(i) * 0.8 * largo, (y + 1) * 1.05, v.getZ(i) * 0.95 * largo);
  }
  g.computeVertexNormals();
  return g;
}

/** Cozza chiusa e piccola, attaccata alla pedina finche' dura l'effetto. */
export function geometriaCozzetta(): THREE.BufferGeometry {
  const v = geometriaValva(), g = fondi([v.clone(), v.clone().rotateY(Math.PI)]);
  v.dispose();
  return g.scale(0.4, 0.4, 0.4).rotateZ(-0.35).translate(0.42, 0.1, 0.4);
}
/** Anello d'acqua intorno alla base di chi non beve. */
export const geometriaAnelloAcqua = () => fondi([p(toro(0.68, 0.085, Math.PI * 2, 28), '#3fc3ff', [0, 0.1, 0], [Math.PI / 2, 0, 0])]);

/** Un effetto recitato una volta: `t` e' in millisecondi, null quando non c'e'. */
export interface Recita { gruppo: THREE.Group; muovi: (t: number | null, pos: THREE.Vector3, scala: number) => void }
const liscio = (x: number) => { const k = THREE.MathUtils.clamp(x, 0, 1); return k * k * (3 - 2 * k); };

/** La cozza si apre ai lati della pedina e si chiude di scatto. */
export function creaCozza(materia: THREE.Material): Recita {
  const gruppo = new THREE.Group(), geo = geometriaValva();
  const valve = [1, -1].map((lato) => { const cerniera = new THREE.Group(), m = new THREE.Mesh(geo, materia); m.rotation.y = lato > 0 ? 0 : Math.PI; cerniera.add(m); gruppo.add(cerniera); return cerniera; });
  gruppo.visible = false;
  return {
    gruppo,
    muovi: (t, pos, scala) => {
      gruppo.visible = t !== null && t < COZZA;
      if (t === null || !gruppo.visible) return;
      const x = t / COZZA, cresce = liscio(x / 0.18), via = liscio((x - 0.8) / 0.2);
      const chiude = x < 0.3 ? 0 : Math.min(1, ((x - 0.3) / 0.07) ** 2), riapre = liscio((x - 0.72) / 0.14);
      const angolo = 1.15 * (1 - chiude) + riapre * 1.15, trema = x > 0.37 && x < 0.7 ? Math.sin(t / 16) * 0.05 * (0.7 - x) * 3 : 0;
      valve[0].rotation.z = -angolo; valve[1].rotation.z = angolo;
      gruppo.position.copy(pos); gruppo.rotation.z = trema; gruppo.scale.setScalar(Math.max(0.001, scala * cresce * (1 - via)));
    },
  };
}

/** Un bicchiere d'acqua scende, si inclina e rinfresca la pedina. */
export function creaAcqua(materia: THREE.Material): Recita {
  const gruppo = new THREE.Group();
  const bicchiere = new THREE.Mesh(fondi([
    p(tornio([[0, 0], [0.3, 0], [0.37, 0.7]]), '#49c6ff'), p(tornio([[0.37, 0.7], [0.4, 0.95], [0.35, 0.95], [0.33, 0.72], [0, 0.72]]), '#e9fbff'),
    p(cil(0.33, 0.33, 0.03, 16), '#9be4ff', [0, 0.73, 0]), p(cil(0.03, 0.03, 1.1, 6), '#ff5a7d', [0.12, 0.75, 0], [0, 0, -0.25]), p(sfera(0.1, 8, 6), '#ffffff', [-0.12, 0.76, 0.08]),
  ]), materia);
  const N = 22, gocce = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 6, 5), new THREE.MeshBasicMaterial({ color: '#6fd6ff' }), N), m = new THREE.Matrix4();
  gocce.frustumCulled = false; gruppo.add(bicchiere, gocce); gruppo.visible = false;
  return {
    gruppo,
    muovi: (t, pos, scala) => {
      gruppo.visible = t !== null && t < ASTEMIO;
      if (t === null || !gruppo.visible) return;
      const x = t / ASTEMIO, giu = liscio(x / 0.25), versa = liscio((x - 0.25) / 0.14) * (1 - liscio((x - 0.72) / 0.12)), via = liscio((x - 0.82) / 0.18);
      gruppo.position.copy(pos); gruppo.scale.setScalar(scala);
      bicchiere.position.set(0.85, 1.75 + (1 - giu) * 3 + via * 3, 0.1); bicchiere.rotation.z = versa * 1.75;
      for (let i = 0; i < N; i++) {
        // ogni goccia parte dal bordo, cade sulla pedina e schizza di lato
        const g = (x - 0.36 - (i / N) * 0.32) * ASTEMIO / 420, a = i * 2.4, cade = Math.min(1, g), dopo = Math.max(0, g - 1);
        const si = g > 0 && g < 1.7 ? 1 : 0;
        m.makeScale(si, si, si).setPosition(THREE.MathUtils.lerp(0.05, Math.cos(a) * 0.1, cade) + Math.cos(a) * dopo * 1.1, 1.75 - cade * cade * 0.55 + dopo * 0.9 - dopo * dopo * 3, 0.1 + Math.sin(a) * (0.08 + dopo * 1.1));
        gocce.setMatrixAt(i, m);
      }
      gocce.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Due frecce ad arco che, viste dall'alto, girano in senso antiorario. */
function geometriaGiro(): THREE.BufferGeometry {
  const R = 2.7, arco = Math.PI * 0.78;
  return fondi([0, Math.PI].flatMap((da) => {
    const fine = da + arco;
    return [
      p(toro(R, 0.2, arco, 28), '#ffc233', [0, 0, 0], [0, 0, da]),
      p(cono(0.62, 1.15, 10), '#ff5a5a', [Math.cos(fine + 0.17) * R, Math.sin(fine + 0.17) * R, 0], [0, 0, fine + 0.17]),
    ];
  })).rotateX(-Math.PI / 2);
}
export interface Giro { gruppo: THREE.Group; muovi: (t: number | null, orario: boolean) => void }

/** Le frecce girano nel vecchio verso, si ribaltano e ripartono nel nuovo. */
export function creaGiro(materia: THREE.Material): Giro {
  const gruppo = new THREE.Group(), frecce = new THREE.Mesh(geometriaGiro(), materia);
  gruppo.add(frecce); gruppo.visible = false; gruppo.position.set(0, 1.5, 0);
  return {
    gruppo,
    muovi: (t, orario) => {
      gruppo.visible = t !== null && t < CAMBIO;
      if (t === null || !gruppo.visible) return;
      const x = t / CAMBIO, ribalta = liscio((x - 0.3) / 0.22), nuovo = orario ? -1 : 1;
      // giro compiuto: prima frena nel verso vecchio, poi accelera in quello nuovo
      const giro = -nuovo * 1.5 * Math.sin(Math.min(1, x / 0.4) * Math.PI / 2) + nuovo * 4.2 * Math.max(0, x - 0.4) ** 1.4 * 1.6;
      gruppo.rotation.y = giro;
      frecce.rotation.x = Math.PI * (orario ? ribalta : 1 - ribalta);
      gruppo.scale.setScalar(Math.max(0.001, liscio(x / 0.14) * (1 - liscio((x - 0.88) / 0.12))));
    },
  };
}
