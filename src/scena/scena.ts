import * as THREE from 'three';
import type { Giocatore, Id } from '../motore/tipi';
import { ALTEZZA_CASELLA, NEBBIA, creaAmbiente, creaTabellone, type Ambiente } from './ambiente';
import { facciaInAlto, geometriaDado, posaLancio, preparaLancio, type Lancio } from './dado';
import { FOV, daAngolo, vistaGenerale, type Vista } from './inquadratura';
import { geometriaPedina } from './pedine';
import { casellaIn, centro, posto } from './percorso';
import { creaBrindisi, geometriaGabbia, type Brindisi } from './feste';
import { creaAcqua, creaCozza, creaGiro, geometriaAnelloAcqua, geometriaCozzetta, type Giro, type Recita } from './effetti';
import { BRINDISI, LANCIO, SCAMBIO } from './tempi';

export interface Situazione {
  posizioni: Record<Id, number>;
  turno: Id;
  viaggio: boolean;
  /** Durata del saltello in corso. */
  passo: number;
  dadi: { valori: number[]; gira: boolean } | null;
  festa: { tipo: 'brindisi' | 'prigione' | 'libera' | 'vittoria' | 'cozza' | 'astemio' | 'cambio'; ids: Id[]; orario?: boolean } | null;
  prigione: Id[];
  /** Chi ha addosso la cozza o l'anello d'acqua. */
  cozze: Id[]; astemi: Id[];
  /** Casella guardata da vicino. */
  zoom: number | null;
  /** La carta copre tutto: inutile disegnare. */
  coperta: boolean;
}
export interface Riquadro { x: number; y: number; w: number; h: number }

interface Pedina {
  /** Gabbia: 0 in alto e invisibile, 1 a terra. */
  gabbia: THREE.Mesh; chiusa: number;
  /** Segni che restano per tutto l'effetto: crescono e spariscono con dolcezza. */
  cozzetta: THREE.Mesh; acqua: THREE.Mesh;
  gruppo: THREE.Group; corpo: THREE.Mesh; etichetta: THREE.Sprite; rapporto: number; altezza: number;
  casella: number; meta: THREE.Vector3; scala: number;
  salto: { da: THREE.Vector3; t: number; durata: number; alto: number } | null;
  livello: number; affollata: boolean;
  /** Con tante pedine i nomi dei lati vanno verso l'esterno: -1 a sinistra, 1 a destra. */
  fianco: number;
}

const RAD = THREE.MathUtils.degToRad;
/** Avvicinamento morbido, uguale a qualunque frequenza di fotogrammi. */
const verso = (k: number, dt: number) => 1 - Math.exp(-k * dt);

function etichetta(nome: string, colore: string) {
  const t = document.createElement('canvas'), c = t.getContext('2d')!, f = "52px 'Lilita One', sans-serif";
  c.font = f;
  const w = Math.ceil(c.measureText(nome).width) + 52, h = 76;
  t.width = w; t.height = h;
  c.font = f; c.lineWidth = 7; c.strokeStyle = colore; c.fillStyle = '#1d1140';
  c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 34); c.fill(); c.stroke();
  c.fillStyle = '#fff6e4'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(nome, w / 2, h / 2 + 3);
  const map = new THREE.CanvasTexture(t); map.colorSpace = THREE.SRGBColorSpace;
  return { sprite: new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, fog: false })), rapporto: w / h };
}

export class Scena {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scena = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 200);
  private readonly mira = new THREE.Vector3(0, 1.5, -6);
  private readonly ambiente: Ambiente;
  private readonly pedine = new Map<Id, Pedina>();
  private readonly dadi: THREE.Mesh[] = [];
  private readonly ombreDadi: THREE.Mesh[] = [];
  private lanci: { lancio: Lancio; t: number }[] = [];
  private readonly brindisi: Brindisi;
  private readonly cozza: Recita;
  private readonly bicchiere: Recita;
  private readonly giro: Giro;
  private inizioFesta = 0;
  private readonly anello: THREE.Mesh;
  private readonly freccia: THREE.Mesh;
  private s: Situazione | null = null;
  private generale: Vista = vistaGenerale(1);
  private aspetto = 1;
  private raf = 0;
  private prima = 0;
  private sveglia = true;
  private tempi: number[] = [];
  private misurata = false;
  private avvii = 0;

  constructor(private readonly tela: HTMLCanvasElement, private readonly giocatori: Giocatore[], private readonly o: {
    leggera: boolean; miniature: string[]; grande: string; onLenta?: () => void; onRotta?: () => void;
  }) {
    this.renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: !o.leggera, powerPreference: o.leggera ? 'default' : 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, o.leggera ? 1.5 : 2));
    this.renderer.shadowMap.enabled = !o.leggera;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scena.fog = new THREE.Fog(NEBBIA, 26, 75);
    this.ambiente = creaAmbiente(o.leggera);
    this.scena.add(this.ambiente.gruppo, creaTabellone(o.miniature, o.grande, o.leggera, () => { this.sveglia = true; tela.dataset.pronta = 'si'; }));

    const Materia = o.leggera ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
    const modello = new Materia({ vertexColors: true, side: THREE.DoubleSide, ...(o.leggera ? {} : { roughness: 0.55 }) });
    const geoBase = new THREE.CylinderGeometry(0.5, 0.56, 0.16, 24).translate(0, 0.08, 0), geoOmbra = new THREE.CircleGeometry(0.72, 20).rotateX(-Math.PI / 2).translate(0, 0.006, 0);
    const matOmbra = new THREE.MeshBasicMaterial({ color: '#12081f', transparent: true, opacity: 0.42, depthWrite: false });
    const geoCozzetta = geometriaCozzetta(), geoAcqua = geometriaAnelloAcqua(), matAcqua = new THREE.MeshBasicMaterial({ vertexColors: true });
    const geoGabbia = geometriaGabbia(), ferro = new Materia({ vertexColors: true });
    for (const g of giocatori) {
      const gruppo = new THREE.Group(), geo = geometriaPedina(g.pedina);
      geo.computeBoundingBox();
      const corpo = new THREE.Mesh(geo, modello), base = new THREE.Mesh(geoBase, new Materia({ color: g.colore, emissive: g.colore, emissiveIntensity: 0.25 }));
      corpo.position.y = 0.16; corpo.rotation.y = -0.25;
      corpo.castShadow = base.castShadow = !o.leggera;
      const e = etichetta(g.nome, g.colore), altezza = geo.boundingBox!.max.y + 0.16;
      const gabbia = new THREE.Mesh(geoGabbia, ferro); gabbia.visible = false; gabbia.castShadow = !o.leggera;
      const cozzetta = new THREE.Mesh(geoCozzetta, modello), acqua = new THREE.Mesh(geoAcqua, matAcqua);
      for (const x of [cozzetta, acqua]) { x.visible = false; x.scale.setScalar(0.001); }
      gruppo.add(new THREE.Mesh(geoOmbra, matOmbra), base, corpo, gabbia, cozzetta, acqua);
      this.scena.add(gruppo, e.sprite);
      this.pedine.set(g.id, { gruppo, corpo, gabbia, chiusa: 0, cozzetta, acqua, etichetta: e.sprite, rapporto: e.rapporto, altezza, casella: 0, meta: new THREE.Vector3(), scala: 0.4, salto: null, livello: 0, affollata: false, fianco: 0 });
    }

    const oro = new THREE.MeshBasicMaterial({ color: '#5fffc8', transparent: true, opacity: 0.95, fog: false });
    this.anello = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.075, 8, 32).rotateX(Math.PI / 2), oro);
    this.freccia = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.22, 4).rotateX(Math.PI), oro);
    this.scena.add(this.anello, this.freccia);

    const geoDado = geometriaDado(), matDado = new Materia({ vertexColors: true, });
    for (let i = 0; i < 2; i++) {
      const d = new THREE.Mesh(geoDado, matDado), ombra = new THREE.Mesh(geoOmbra, matOmbra);
      d.castShadow = !o.leggera; d.visible = ombra.visible = false;
      this.dadi.push(d); this.ombreDadi.push(ombra); this.scena.add(d, ombra);
    }
    this.brindisi = creaBrindisi(new Materia({ vertexColors: true }));
    this.cozza = creaCozza(modello); this.bicchiere = creaAcqua(modello); this.giro = creaGiro(modello);
    this.scena.add(this.brindisi.gruppo, this.cozza.gruppo, this.bicchiere.gruppo, this.giro.gruppo);
    // Si parte bassi sulla spiaggia, con mare e tramonto, e si sale verso il tabellone.
    this.camera.position.set(3.5, 2.2, 15);
    this.raf = requestAnimationFrame(this.fotogramma);
  }

  /** `visibile`: la parte di schermo non coperta dai comandi. */
  misura(w: number, h: number, visibile: Riquadro) {
    if (!w || !h || !visibile.w || !visibile.h) return;
    this.renderer.setSize(w, h, false);
    this.aspetto = visibile.w / visibile.h;
    this.camera.aspect = this.aspetto;
    this.camera.setViewOffset(visibile.w, visibile.h, -visibile.x, -visibile.y, w, h);
    this.generale = vistaGenerale(this.aspetto);
    this.sveglia = true; this.tela.dataset.ferma = 'no';
  }

  aggiorna(s: Situazione) {
    const vecchia = this.s;
    this.s = s;
    if (s.festa !== vecchia?.festa && s.festa?.tipo !== vecchia?.festa?.tipo) this.inizioFesta = performance.now();
    this.disponi(vecchia);
    if (s.dadi?.gira && !(vecchia?.dadi?.gira)) this.lancia(s.dadi.valori);
    if (!s.dadi) this.lanci = [];
    this.sveglia = true; this.tela.dataset.ferma = 'no';
  }

  /** Da coordinate dello schermo alla casella toccata. */
  tocca(x: number, y: number): number | null {
    const r = this.tela.getBoundingClientRect(), raggio = new THREE.Raycaster(), q = new THREE.Vector3();
    raggio.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2), this.camera);
    return raggio.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -ALTEZZA_CASELLA), q) ? casellaIn(q.x, q.z) : null;
  }

  private quota = (casella: number) => ALTEZZA_CASELLA + (casella === 53 ? 0.12 : 0);

  private disponi(vecchia: Situazione | null) {
    const s = this.s!, perCasella = new Map<number, Id[]>();
    const inViaggio = (id: Id) => (s.viaggio && id === s.turno) || (s.festa?.tipo === 'vittoria' && s.festa.ids.includes(id));
    for (const g of this.giocatori) if (!inViaggio(g.id)) { const n = s.posizioni[g.id]; perCasella.set(n, [...(perCasella.get(n) ?? []), g.id]); }
    for (const g of this.giocatori) {
      const q = this.pedine.get(g.id)!, n = s.posizioni[g.id], c = centro(n), y = this.quota(n), da = q.casella;
      if (inViaggio(g.id)) { q.meta.set(c.x, y, c.z + 0.1); q.scala = 0.52; q.livello = 0; q.fianco = 0; q.affollata = false; }
      else {
        const qui = perCasella.get(n)!, i = qui.indexOf(g.id), t = posto(n, i, qui.length);
        q.meta.set(c.x + t.dx, y, c.z + t.dz); q.scala = t.d / 1.12; q.affollata = qui.length > 3; q.livello = q.affollata ? Math.floor(i / 4) % 3 : 0; q.fianco = qui.length > 8 ? [0, 1, 0, -1][i % 4] : 0;
      }
      q.casella = n;
      if (!vecchia) { q.chiusa = s.prigione.includes(g.id) ? 1 : 0; q.gruppo.position.copy(q.meta); q.gruppo.scale.setScalar(q.scala); }
      else if (da !== n && s.viaggio) {
        const vicina = Math.abs(da - n) === 1;
        q.salto = { da: q.gruppo.position.clone(), t: 0, durata: (vicina ? s.passo * 0.9 : SCAMBIO * 0.85) / 1000, alto: vicina ? 0.55 : 2.4 };
      } else if (!s.viaggio && vecchia.viaggio === false && da !== n) q.salto = { da: q.gruppo.position.clone(), t: 0, durata: 0.5, alto: 1.2 };
    }
  }

  private lancia(valori: number[]) {
    this.lanci = valori.map((v, i) => ({ t: 0, lancio: preparaLancio(v, new THREE.Vector3(valori.length === 1 ? 0 : i ? 1.15 : -1.15, ALTEZZA_CASELLA + 0.86, 0.6)) }));
    delete this.tela.dataset.dadi;
  }

  private vista(): Vista {
    const s = this.s, stretta = this.aspetto < 1;
    if (!s) return this.generale;
    if (s.dadi) return { mira: new THREE.Vector3(0, 0.6, 0.4), pos: daAngolo(new THREE.Vector3(0, 0.6, 0.4), stretta ? 13 : 9.5, RAD(60)).pos };
    const f = s.festa, chi = f && this.pedine.get(f.ids[0]);
    if (f?.tipo === 'brindisi') return daAngolo(new THREE.Vector3(0, 1.5, 0.6), stretta ? 9.5 : 7.5, RAD(15));
    if (chi && f.tipo === 'vittoria') { const m = chi.meta; return daAngolo(new THREE.Vector3(m.x, 0.75, m.z), stretta ? 5.4 : 4.4, RAD(17), Math.sin((performance.now() - this.inizioFesta) / 1300) * 0.55); }
    if (chi) { const m = chi.meta; return daAngolo(new THREE.Vector3(m.x, 0.45, m.z), stretta ? 4.6 : 3.6, RAD(34)); }
    if (s.viaggio) { const q = this.pedine.get(s.turno)!.gruppo.position; return daAngolo(new THREE.Vector3(q.x * 0.94, 0.45, q.z - (stretta ? 1 : 0.4)), stretta ? 7.6 : 5.4, RAD(36), q.x * 0.04); }
    if (s.zoom) { const c = centro(s.zoom), l = s.zoom === 53 ? 2 : 1; return daAngolo(new THREE.Vector3(c.x, 0.3, c.z), (stretta ? 2.6 / Math.max(0.6, this.aspetto) : 2.5) * l ** 0.8, RAD(56)); }
    return this.generale;
  }

  private fotogramma = (ora: number) => {
    this.raf = requestAnimationFrame(this.fotogramma);
    try { this.disegna(ora); } catch (e) {
      cancelAnimationFrame(this.raf);
      console.warn('scena 3D interrotta', e);
      this.o.onRotta?.();
    }
  };

  private disegna(ora: number) {
    const s = this.s, trascorso = ora - this.prima;
    if (!s || s.coperta || document.hidden) { this.prima = ora; this.avvii = 0; return; }
    // A riposo: la grafica leggera si ferma, quella completa scende a 30 fotogrammi al secondo.
    if (!this.sveglia && (this.o.leggera || trascorso < 30)) { if (this.o.leggera) this.prima = ora; return; }
    this.prima = ora;
    const dt = Math.min(0.05, trascorso / 1000);
    if (this.sveglia) this.cronometra(trascorso);
    this.sveglia = this.muovi(dt, ora / 1000);
    this.renderer.render(this.scena, this.camera);
  }

  /** Fa avanzare tutto; vero finche' qualcosa si muove ancora. */
  private muovi(dt: number, ora: number): boolean {
    const s = this.s!;
    let attivo = false;
    this.ambiente.anima(ora);

    this.dadi.forEach((d, i) => {
      const l = this.lanci[i], ombra = this.ombreDadi[i];
      if (!l) { d.scale.setScalar(Math.max(0, d.scale.x - dt * 7)); d.visible = ombra.visible = d.visible && d.scale.x > 0.01; attivo ||= d.visible; return; }
      l.t = Math.min(1, l.t + (dt * 1000) / (LANCIO * 0.93));
      if (!s.dadi?.gira) l.t = 1;
      posaLancio(l.lancio, l.t, d.position, d.quaternion);
      d.visible = ombra.visible = true; d.scale.setScalar(1.7);
      ombra.position.set(d.position.x, ALTEZZA_CASELLA + 0.02, d.position.z); ombra.scale.setScalar(1.5 + (d.position.y - 1) * 0.3);
      if (l.t < 1) attivo = true; else this.tela.dataset.dadi = this.lanci.map((_, k) => facciaInAlto(this.dadi[k].quaternion)).join();
    });

    const festa = s.festa, tf = (performance.now() - this.inizioFesta) / 1000;
    if (festa) attivo = true;
    this.brindisi.muovi(festa?.tipo === 'brindisi' ? (tf * 1000) / BRINDISI : null);
    const attore = festa && (festa.tipo === 'cozza' || festa.tipo === 'astemio') ? this.pedine.get(festa.ids[0]) : undefined, luogo = attore?.gruppo.position ?? this.mira, grande = attore?.gruppo.scale.y ?? 1;
    this.cozza.muovi(festa?.tipo === 'cozza' ? tf * 1000 : null, luogo, grande);
    this.bicchiere.muovi(festa?.tipo === 'astemio' ? tf * 1000 : null, luogo, grande);
    this.giro.muovi(festa?.tipo === 'cambio' ? tf * 1000 : null, !!festa?.orario);
    const alto = Math.asin(THREE.MathUtils.clamp((this.camera.position.y - this.mira.y) / this.camera.position.distanceTo(this.mira), 0, 1));
    const inclina = Math.max(0, alto - RAD(32)) * 0.95, su = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
    for (const [id, q] of this.pedine) {
      const g = q.gruppo, suo = id === s.turno;
      if (q.salto) {
        const j = q.salto;
        j.t = Math.min(1, j.t + dt / j.durata);
        g.position.lerpVectors(j.da, q.meta, j.t * j.t * (3 - 2 * j.t));
        g.position.y += Math.sin(j.t * Math.PI) * j.alto;
        const schiaccia = j.t > 0.86 ? 1 - Math.sin(((j.t - 0.86) / 0.14) * Math.PI) * 0.16 : 1 + Math.sin(j.t * Math.PI) * 0.08;
        g.scale.set(q.scala * (2 - schiaccia), q.scala * schiaccia, q.scala * (2 - schiaccia));
        if (j.t >= 1) q.salto = null;
        attivo = true;
      } else {
        const k = verso(9, dt), dist = g.position.distanceTo(q.meta);
        g.position.lerp(q.meta, k);
        // i dadi hanno bisogno di spazio: le pedine li' sotto si fanno piccole
        const scansa = (s.dadi !== null || festa?.tipo === 'brindisi') && Math.hypot(g.position.x, g.position.z - 0.6) < 2.6 ? 0.01 : q.scala;
        g.scale.setScalar(THREE.MathUtils.lerp(g.scale.y, scansa, k));
        if (dist > 0.004 || Math.abs(g.scale.y - scansa) > 0.004) attivo = true;
      }
      // chi beve saltella, chi vince salta e gira su se stesso
      const esulta = festa && festa.ids.includes(id) && (festa.tipo === 'brindisi' || festa.tipo === 'vittoria');
      if (esulta) g.position.y = q.meta.y + Math.abs(Math.sin(tf * 6)) * (festa.tipo === 'vittoria' ? 0.5 : 0.25);
      q.corpo.rotation.y = esulta && festa.tipo === 'vittoria' ? tf * 5 - 0.25 : -0.25;
      const dentro = s.prigione.includes(id);
      if (dentro !== q.chiusa >= 1 || (q.chiusa > 0 && q.chiusa < 1)) { q.chiusa = THREE.MathUtils.clamp(q.chiusa + (dentro ? dt / 0.42 : -dt / 0.4), 0, 1); attivo = true; }
      q.gabbia.visible = q.chiusa > 0;
      if (q.gabbia.visible) {
        // cade accelerando; quando il turno viene saltato la si scuote
        q.gabbia.position.y = 0.17 + (1 - q.chiusa ** 2) * 6;
        q.gabbia.rotation.z = festa?.tipo === 'libera' && festa.ids.includes(id) ? Math.sin(tf * 34) * 0.07 * Math.max(0, 1 - tf) : 0;
      }
      for (const [segno, chi, tipo] of [[q.cozzetta, s.cozze, 'cozza'], [q.acqua, s.astemi, 'astemio']] as const) {
        // durante la scenetta il segno compare solo verso la fine
        const meta = chi.includes(id) && !(festa?.tipo === tipo && festa.ids.includes(id) && tf < 1.3) ? 1 : 0.001, ora = segno.scale.x;
        if (Math.abs(ora - meta) > 0.004) { segno.scale.setScalar(THREE.MathUtils.lerp(ora, meta, verso(11, dt))); attivo = true; } else if (ora !== meta) segno.scale.setScalar(meta);
        segno.visible = segno.scale.x > 0.02;
      }
      // nomi: sempre quello di chi gioca, gli altri se c'e' posto o se si guarda da vicino
      const vicino = s.zoom === q.casella, e = q.etichetta, d = g.scale.y;
      e.visible = d > 0.05 && !s.dadi && (festa ? !['brindisi', 'cozza', 'astemio'].includes(festa.tipo) && festa.ids.includes(id) : suo || vicino || (!q.affollata && !s.viaggio && s.zoom === null));
      const h = suo && !vicino ? (s.viaggio ? 0.3 : 0.4) : vicino ? Math.max(0.072, d * 0.36) : 0.25;
      e.scale.set(h * q.rapporto, h, 1);
      // il nome sta sopra la pedina sullo schermo, da qualunque altezza si guardi
      const bordo = Math.max(0, 4.25 - (h * q.rapporto) / 2);
      e.position.set(s.viaggio || vicino ? g.position.x : THREE.MathUtils.clamp(g.position.x, -bordo, bordo), g.position.y + (q.chiusa > 0.9 ? Math.max(q.altezza, 1.95) : q.altezza) * d, g.position.z); e.center.set(0.5, -0.12 - q.livello * 1.05);
      if (vicino && q.fianco) { e.position.set(g.position.x + q.fianco * d * 0.62, g.position.y + q.altezza * d * 0.5, g.position.z); e.center.set(q.fianco > 0 ? 0 : 1, 0.5); }
      // viste dall'alto le pedine si inclinano verso chi guarda, cosi' si riconoscono
      q.corpo.rotation.x = -inclina; q.corpo.position.y = 0.16 + Math.sin(inclina) * 0.28;
      e.renderOrder = suo ? 20 : 10 + q.livello;
      if (suo) {
        const mostra = !s.dadi && !festa;
        this.anello.visible = mostra; this.freccia.visible = mostra && !s.viaggio && !vicino;
        this.anello.position.set(g.position.x, this.quota(q.casella) + 0.03, g.position.z);
        this.anello.scale.setScalar(d * (this.o.leggera ? 1.1 : 1.12 + Math.sin(ora * 4) * 0.08));
        this.freccia.position.copy(e.position).addScaledVector(su, h * 1.2 + 0.18 + (this.o.leggera ? 0 : Math.sin(ora * 4) * 0.06));
      }
    }

    const v = this.vista(), k = verso(s.viaggio && !s.dadi ? 7 : festa ? 5 : 3.2, dt);
    this.camera.position.lerp(v.pos, k); this.mira.lerp(v.mira, k); this.camera.lookAt(this.mira);
    if (this.camera.position.distanceTo(v.pos) > 0.01 || this.mira.distanceTo(v.mira) > 0.01) attivo = true;
    this.tela.dataset.ferma = attivo ? 'no' : 'si';
    return attivo;
  }

  /** Se i movimenti vanno a meno di 25 fotogrammi al secondo, propone la grafica leggera. */
  private cronometra(ms: number) {
    if (this.misurata || this.o.leggera || !this.o.onLenta) return;
    if (++this.avvii < 8 || ms > 400) return;
    this.tempi.push(ms);
    if (this.tempi.length < 30) return;
    this.misurata = true;
    if (this.tempi.sort((a, b) => a - b)[15] > 40) this.o.onLenta();
  }

  distruggi() {
    cancelAnimationFrame(this.raf);
    libera(this.scena);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}

export function libera(radice: THREE.Object3D) {
  radice.traverse((x) => {
    const m = x as THREE.Mesh;
    m.geometry?.dispose();
    for (const mat of m.material ? [m.material].flat() : []) {
      for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
      mat.dispose();
    }
  });
}
