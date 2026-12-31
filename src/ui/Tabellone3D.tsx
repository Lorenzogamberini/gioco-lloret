import { useEffect, useRef, useState } from 'react';
import { CASELLE, immagine, miniatura } from '../dati/caselle';
import type { Stato } from '../motore/tipi';
import type { Scena } from '../scena/scena';
import { Tabellone } from './Tabellone';
import type { Vista } from './usaPartita';

/** Il tabellone in 3D a tutto schermo. Se il telefono non lo regge, resta quello in 2D. */
export function Tabellone3D({ stato, vista, coperta, leggera, onLenta }: { stato: Stato; vista: Vista; coperta: boolean; leggera: boolean; onLenta: () => void }) {
  const tela = useRef<HTMLCanvasElement>(null), spazio = useRef<HTMLDivElement>(null), scena = useRef<Scena | null>(null);
  const [zoom, setZoom] = useState<number | null>(null);
  const [rotto, setRotto] = useState(false);
  const [vita, setVita] = useState(0);
  /** Quando si e' perso il 3D di recente: solo se succede di continuo si passa al 2D. */
  const perdite = useRef<number[]>([]);
  const lenta = useRef(onLenta); lenta.current = onLenta;

  const guarda = vista.viaggio || coperta ? null : zoom;
  const situazione = { posizioni: vista.posizioni, turno: stato.turno, viaggio: vista.viaggio && !vista.festa, festa: vista.festa, prigione: vista.prigione, cozze: vista.cozze, astemi: vista.astemi, passo: vista.passo, dadi: vista.viaggio ? vista.dadi : null, zoom: guarda, coperta };
  const ultima = useRef(situazione); ultima.current = situazione;

  /** Il 3D si e' rotto: lo si spegne e si continua sul tabellone 2D. */
  const rompi = () => { const x = scena.current; scena.current = null; try { x?.distruggi(); } catch { /* gia' chiusa */ } setRotto(true); };

  useEffect(() => {
    let vivo = true, osserva: ResizeObserver | undefined;
    const c = tela.current!, s = spazio.current!;
    const riparti = () => { if (vivo) setVita((v) => v + 1); };
    // I telefoni chiudono il 3D anche solo bloccando lo schermo: si riparte quando si torna a guardare.
    const persa = (e: Event) => {
      e.preventDefault();
      if (!vivo) return;
      const ora = Date.now(); perdite.current = [...perdite.current.filter((t) => ora - t < 30_000), ora];
      if (perdite.current.length > 3) setRotto(true);
      else if (document.hidden) document.addEventListener('visibilitychange', riparti, { once: true });
      else riparti();
    };
    import('../scena/scena').then(({ Scena }) => {
      if (!vivo) return;
      const x = new Scena(c, stato.giocatori, {
        leggera, grande: immagine(53), miniature: CASELLE.slice(0, 52).map((k) => miniatura(k.numero)), onLenta: () => lenta.current(), onRotta: () => { if (vivo) rompi(); },
      });
      scena.current = x;
      const misura = () => { const r = c.getBoundingClientRect(), q = s.getBoundingClientRect(); x.misura(r.width, r.height, { x: q.left - r.left, y: q.top - r.top, w: q.width, h: q.height }); };
      osserva = new ResizeObserver(misura); osserva.observe(s); osserva.observe(c); misura();
      x.aggiorna(ultima.current);
      c.addEventListener('webglcontextlost', persa);
    }).catch((e: unknown) => { console.warn('3D non disponibile', e); if (vivo) rompi(); });
    return () => { vivo = false; document.removeEventListener('visibilitychange', riparti); c.removeEventListener('webglcontextlost', persa); osserva?.disconnect(); scena.current?.distruggi(); scena.current = null; };
  }, [leggera, vita, stato.giocatori]);

  useEffect(() => { try { scena.current?.aggiorna(ultima.current); } catch (e) { console.warn('scena 3D interrotta', e); rompi(); } });
  useEffect(() => { if (vista.viaggio) setZoom(null); }, [vista.viaggio]);

  if (rotto) return <div className="campo"><Tabellone giocatori={stato.giocatori} posizioni={vista.posizioni} turno={stato.turno} /></div>;
  const c = guarda ? CASELLE[guarda - 1] : null;
  return <>
    {/* una tela nuova a ogni ripartenza: il contesto grafico di quella vecchia non e' riutilizzabile */}
    <canvas key={`${leggera}-${vita}`} ref={tela} className="scena" role="img"
      aria-label={`Tabellone: ${stato.giocatori.map((g) => `${g.nome} alla ${vista.posizioni[g.id]}`).join(', ')}`}
      onClick={(e) => { if (!vista.viaggio) setZoom(zoom ? null : scena.current?.tocca(e.clientX, e.clientY) ?? null); }} />
    <div className="campo spazio" ref={spazio}>
      {c && <button className="didascalia" onClick={() => setZoom(null)}><span><b>{c.numero}</b> {c.titolo}</span><small>Torna al tabellone</small></button>}
    </div>
  </>;
}
