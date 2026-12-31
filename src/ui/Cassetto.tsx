import { useEffect, useRef } from 'react';
import { nome, ordineTurni } from '../motore/motore';
import type { Azione, Stato } from '../motore/tipi';
import type { Grafica } from '../scena/qualita';
import { Nome } from './Nome';

export function Cassetto({ stato: s, esegui, veloce, cambiaVeloce, grafica, cambiaGrafica, leggera, onRecap, onChiudi, onEsci }: {
  stato: Stato; esegui: (a: Azione) => void; veloce: boolean; cambiaVeloce: () => void; grafica: Grafica; cambiaGrafica: (g: Grafica) => void; leggera: boolean; onRecap: () => void; onChiudi: () => void; onEsci: () => void;
}) {
  const d = useRef<HTMLDialogElement>(null);
  useEffect(() => { d.current?.showModal(); }, []);
  const effetti = [
    ...s.prigione.map((id) => ({ effetto: 'prigione' as const, id, testo: `${nome(s, id)} è in prigione: salta il prossimo turno` })),
    ...s.astemi.map((id) => ({ effetto: 'astemio' as const, id, testo: `${nome(s, id)} non beve fino al suo turno (astemio)` })),
    ...[...new Set(s.cozze.map((c) => c.chi))].map((id) => ({
      effetto: 'cozza' as const, id,
      testo: `${nome(s, id)} è cozza di ${s.cozze.filter((c) => c.chi === id).map((c) => { const r = 3 - c.fatti; return `${nome(s, c.bersaglio)} (${r === 0 ? 'ultimo turno' : r === 1 ? 'ancora 1 turno' : `ancora ${r} turni`})`; }).join(' e ')}`,
    })),
  ];
  return (
    <dialog ref={d} className="cassetto" onCancel={(e) => { e.preventDefault(); onChiudi(); }} onClick={(e) => { if (e.target === d.current) onChiudi(); }}>
      <div>
        <header><h2>Turni ed effetti</h2><button className="testuale" onClick={onChiudi}>Chiudi</button></header>
        <section aria-label="Effetti attivi">
          {effetti.length === 0 && <p className="aiuto">Nessun effetto attivo.</p>}
          {effetti.map((x) => <p className={`effetto ${x.effetto}`} key={x.effetto + x.id}><span>{x.testo}</span>
            <button onClick={() => esegui({ tipo: 'togliEffetto', effetto: x.effetto, id: x.id })} aria-label={`Togli: ${x.testo}`}>Togli</button></p>)}
        </section>
        <h3>Ordine dei turni{s.verso === -1 && ' (giro invertito)'}</h3>
        <ol>{ordineTurni(s).map((id) => <li key={id}><Nome stato={s} id={id} /><span>casella {s.posizioni[id]}</span></li>)}</ol>
        <button className="bottone quieto" onClick={onRecap}>Recap bevute</button>
        <button className="interruttore" role="switch" aria-checked={veloce} onClick={cambiaVeloce}>Salta sempre le animazioni</button>
        <fieldset className="scelte"><legend>Grafica{grafica === 'auto' && ` (ora ${leggera ? 'leggera' : 'completa'})`}</legend>
          {([['auto', 'Auto'], ['leggera', 'Leggera'], ['completa', 'Completa']] as const).map(([v, t]) => <button key={v} aria-pressed={grafica === v} onClick={() => cambiaGrafica(v)}>{t}</button>)}
        </fieldset>
        <button className="bottone quieto" onClick={onEsci}>Esci (la partita resta salvata)</button>
      </div>
    </dialog>
  );
}
