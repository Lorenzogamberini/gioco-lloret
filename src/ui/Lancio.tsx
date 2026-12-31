import { useEffect, useRef, useState } from 'react';
import type { Lanciato } from '../scena/lancio';
import { Dado } from './Dado';

/** Dado o moneta 3D dentro la carta. Senza 3D si vede la versione piatta. */
export function Lancio({ cosa, gira }: { cosa: Lanciato; gira: boolean }) {
  const tela = useRef<HTMLCanvasElement>(null), [piatto, setPiatto] = useState(false);
  const inizio = useRef(gira);
  const chiave = cosa.tipo === 'dado' ? cosa.valore : cosa.esito;
  useEffect(() => {
    let vivo = true, chiudi: (() => void) | undefined;
    import('../scena/lancio').then((m) => { if (vivo && tela.current) chiudi = m.mostraLancio(tela.current, cosa, inizio.current); }).catch(() => { if (vivo) setPiatto(true); });
    return () => { vivo = false; chiudi?.(); };
  }, [chiave]);
  if (piatto) return cosa.tipo === 'dado' ? <Dado valore={cosa.valore} gira={gira} /> : <span className={`moneta ${gira ? 'gira' : ''}`}>{gira ? '?' : cosa.esito === 'testa' ? 'T' : 'C'}</span>;
  return <canvas ref={tela} className="lancio" role="img" aria-label={gira ? 'Lancio in corso' : cosa.tipo === 'dado' ? `Dado: ${cosa.valore}` : `Moneta: ${cosa.esito}`} />;
}
