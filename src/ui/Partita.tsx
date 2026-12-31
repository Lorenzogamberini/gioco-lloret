import { useState } from 'react';
import { tiraDado } from '../caso';
import { immagine } from '../dati/caselle';
import { nome } from '../motore/motore';
import type { Stato } from '../motore/tipi';
import { archivio } from '../archivio';
import { leggera as eLeggera, type Grafica } from '../scena/qualita';
import { cambiaMuto, eMuto } from '../audio/suoni';
import { Carta } from './Carta';
import { Cauto } from './Cauto';
import { Cassetto } from './Cassetto';
import { Coriandoli } from './Coriandoli';
import { Nome } from './Nome';
import { Pedina } from './Pedina';
import { Recap } from './Recap';
import { Tabellone3D } from './Tabellone3D';
import { usaPartita, useSchermoAcceso } from './usaPartita';

export function Partita({ iniziale, onEsci, onRivincita }: { iniziale: Stato; onEsci: () => void; onRivincita: () => void }) {
  const p = usaPartita(iniziale);
  const { stato: s, vista, esegui } = p;
  const [cassetto, setCassetto] = useState(false);
  const [recap, setRecap] = useState(false);
  const [muto, setMuto] = useState(eMuto);
  const [grafica, setGrafica] = useState<Grafica>(archivio.grafica);
  const [leggera, setLeggera] = useState(() => eLeggera(grafica));
  const cambiaGrafica = (g: Grafica) => { archivio.salvaGrafica(g); setGrafica(g); setLeggera(eLeggera(g)); };
  // In automatico, se la scena va a scatti si passa da soli alla grafica leggera e ce lo si ricorda.
  const onLenta = () => { if (grafica === 'auto') { archivio.segnaLento(); setLeggera(true); } };
  useSchermoAcceso();
  const f = s.fase, effetti = s.prigione.length + s.astemi.length + new Set(s.cozze.map((c) => c.chi)).size;
  const inCarta = !vista.viaggio && (f.tipo === 'carta' || f.tipo === 'sorsoCozza');
  const minimo = s.opzioni.dadi, numeri = Array.from({ length: 6 * minimo - minimo + 1 }, (_, i) => minimo + i);

  const finita = f.tipo === 'fine' && !vista.viaggio, campione = f.tipo === 'fine' ? s.giocatori.find((g) => g.id === f.vincitore) : undefined;
  const vittoria = finita || vista.festa?.tipo === 'vittoria' || (inCarta && f.tipo === 'carta' && f.casella === 53);
  const coriandoli = vittoria && <Coriandoli key="coriandoli" raffica={finita ? 2 : 1} leggera={leggera} />;

  if (f.tipo === 'fine' && finita) return <>
    <main className="fine">
      <img src={immagine(53)} alt="" />
      {campione && <span className="campione" style={{ background: campione.colore }}><Pedina id={campione.pedina} /></span>}
      <h1>{nome(s, f.vincitore)} è un drago!</h1>
      <p>Partita finita. Gli altri svuotano il bicchiere.</p>
      <Cauto className="bottone" onClick={() => setRecap(true)}>Recap bevute</Cauto>
      <Cauto className="bottone quieto" onClick={onRivincita}>Rivincita</Cauto>
      <Cauto className="bottone quieto" onClick={onEsci}>Torna all’inizio</Cauto>
      <Cauto className="testuale" onClick={() => esegui({ tipo: 'annulla' })}>Annulla l’ultimo tiro</Cauto>
    </main>
    {coriandoli}
    {recap && <Recap stato={s} onChiudi={() => setRecap(false)} />}
  </>;

  return <>
    <main className="partita">
      <Tabellone3D stato={s} vista={vista} coperta={inCarta} leggera={leggera} onLenta={onLenta} />
      <aside className="comandi">
        <div className="barra">
          <button onClick={() => setCassetto(true)}>Turni{effetti > 0 && <b>{effetti}<span> {effetti === 1 ? 'effetto' : 'effetti'}</span></b>}</button>
          <button disabled={!s.storia.length || vista.viaggio} onClick={() => esegui({ tipo: 'annulla' })}>Annulla tiro</button>
          <button className="suoni" aria-label={muto ? 'Riattiva i suoni' : 'Togli i suoni'} aria-pressed={muto} onClick={() => setMuto(cambiaMuto())}>
            <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500z" fill="currentColor" />{muto ? <path d="M16 9.500l5 5m0-5l-5 5" /> : <path d="M15.500 9a4.200 4.200 0 0 1 0 6M18.300 6.500a8 8 0 0 1 0 11" />}</svg>
          </button>
        </div>
        {!p.salvata && <p className="errore" role="alert">Il telefono non riesce a salvare la partita: non chiudere il gioco.</p>}

        {vista.viaggio ? <div className="viaggio" aria-live="polite">
          {vista.avviso ? <strong className="avviso">{vista.avviso}</strong> : vista.dadi && !vista.dadi.gira
            ? <strong className="avviso numero">{vista.dadi.valori.join(' + ')}{vista.dadi.valori.length > 1 && ` = ${vista.dadi.valori.reduce((a, b) => a + b)}`}</strong> : null}
          <Cauto className="bottone quieto" onClick={p.saltaAnimazione}>Salta animazione</Cauto>
        </div> : f.tipo === 'tiro' ? <>
          {f.saltati.length > 0 && <p className="saltati">In prigione, turno saltato: {f.saltati.map((id) => nome(s, id)).join(', ')}</p>}
          <h1 className="tocca"><small>Tocca a</small><Nome stato={s} id={s.turno} /></h1>
          {s.opzioni.dado === 'digitale'
            ? <Cauto className="bottone tira" onClick={() => esegui({ tipo: 'tira', valori: Array.from({ length: s.opzioni.dadi }, () => tiraDado()) })}>{s.opzioni.dadi === 1 ? 'Tira il dado' : 'Tira i dadi'}</Cauto>
            : <div className={`numeri ${minimo === 2 ? 'due' : ''}`} role="group" aria-label="Numero uscito">{numeri.map((v) => <Cauto key={v} onClick={() => esegui({ tipo: 'tira', valori: minimo === 1 ? [v] : [Math.ceil(v / 2), Math.floor(v / 2)] })}>{v}</Cauto>)}</div>}
        </> : f.tipo === 'scegliScambio' ? <fieldset className="persone">
          <legend>{f.casella}: sono pari. Con chi si scambia {nome(s, s.turno)}?</legend>
          {f.candidati.map((id) => <Cauto key={id} onClick={() => esegui({ tipo: 'scegli', id })}><Nome stato={s} id={id} /></Cauto>)}
        </fieldset> : f.tipo === 'fermo' && <div className="viaggio">
          {vista.passaggi.length > 0 && <ul className="passaggi">{vista.passaggi.map((t, i) => <li key={i}>{t}</li>)}</ul>}
          <strong className="avviso">{nome(s, s.turno)} si ferma alla {f.casella}: già attivata, nessuna sfida</strong>
          <Cauto className="bottone" onClick={() => esegui({ tipo: 'fatto' })}>Avanti</Cauto>
        </div>}
      </aside>
      {inCarta && <Carta key={`${s.storia.length}-${s.turno}-${f.tipo}`} stato={s} vista={vista} esegui={esegui} />}
      {cassetto && <Cassetto stato={s} esegui={esegui} veloce={p.veloce} cambiaVeloce={p.cambiaVeloce} grafica={grafica} cambiaGrafica={cambiaGrafica} leggera={leggera} onRecap={() => setRecap(true)} onChiudi={() => setCassetto(false)} onEsci={onEsci} />}
    </main>
    {coriandoli}
    {recap && <Recap stato={s} onChiudi={() => setRecap(false)} />}
  </>;
}
