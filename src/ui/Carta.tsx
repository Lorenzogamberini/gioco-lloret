import { useState } from 'react';
import { tiraDado } from '../caso';
import { immagine } from '../dati/caselle';
import { chiBeve, protetti, vicino } from '../motore/chiBeve';
import { quantita } from '../motore/conto';
import { casella, domanda, nome, pronta } from '../motore/motore';
import type { Azione, Id, Stato } from '../motore/tipi';
import { Cauto } from './Cauto';
import { Dado } from './Dado';
import { Lancio } from './Lancio';
import { Nome } from './Nome';
import type { Vista } from './usaPartita';

const SEI = [1, 2, 3, 4, 5, 6];

/** Frase che spiega la carta con i nomi veri. */
function spiegazione(s: Stato, n: number): string | null {
  const io = s.turno, e = casella(n).effetto, dx = nome(s, vicino(s, io, 'destra')), sx = nome(s, vicino(s, io, 'sinistra'));
  switch (e.tipo) {
    case 'vicino': return e.lato === 'destra' ? `Alla tua destra c’è ${dx}.` : `Alla tua sinistra c’è ${sx}.`;
    case 'cocktail': return `Te lo prepara ${sx}.`;
    case 'bodyShot': return `Alla tua destra c’è ${dx}.`;
    case 'morraCinese': return `Sfidi ${dx}, alla tua destra.`;
    case 'waterfall': return 'Si beve in quest’ordine:';
    case 'astemio': return `${nome(s, io)} non beve fino al suo prossimo turno.`;
    case 'prigione': return `${nome(s, io)} salterà il prossimo turno.`;
    case 'cambioGiro': return `Adesso tocca a ${nome(s, s.posti[(s.posti.indexOf(io) - s.verso + s.posti.length) % s.posti.length])}. I posti al tavolo non cambiano.`;
    case 'vittoria': return `${nome(s, io)} ha vinto! Gli altri finiscono il bicchiere.`;
    default: return null;
  }
}

export function Carta({ stato: s, vista, esegui }: { stato: Stato; vista: Vista; esegui: (a: Azione) => void }) {
  const f = s.fase;
  const [correggi, setCorreggi] = useState(false);
  if (f.tipo !== 'carta' && f.tipo !== 'sorsoCozza') return null;

  const carta = f.tipo === 'carta' ? f : null;
  const n = carta?.casella ?? 27, c = casella(n), e = c.effetto;
  const io = s.turno, bevono = chiBeve(s), salvi = protetti(s), chiede = domanda(s);
  const fisico = s.opzioni.dado === 'fisico';
  const selezione = carta && e.tipo === 'selezione';
  const inOrdine = e.tipo === 'waterfall';
  const aperto = correggi || selezione;
  // Finche' manca il risultato di una sfida non si sa chi beve.
  const incerto = vista.sfida || (carta !== null && !pronta(s) && ['dadoBevi', 'moneta', 'equilibrio', 'scegliChiBeve', 'morraCinese'].includes(e.tipo));
  const q = quantita(s), sorsi = typeof q === 'number' ? q : undefined;
  const amici = s.cozze.filter((x) => x.chi === io).map((x) => nome(s, x.bersaglio));
  const notaCozza = (id: Id) => (!f.bevono.includes(id) ? 'cozza' : undefined);
  const verificabili = carta?.daVerificare.filter((id) => !bevono.includes(id) && !f.esclusi.includes(id) && !s.astemi.includes(id)) ?? [];

  return (
    <section className="carta" role="dialog" aria-modal="true" aria-labelledby="titoloCarta">
      <div className="scorri">
        <img className="figura" src={immagine(n)} alt="" />
        <div className="corpo">
          <div className="diChi">
            <span>{carta?.iniziale ? 'Si comincia' : `Turno di ${nome(s, io)}`}</span>
            {s.storia.length > 0 && carta && !carta.iniziale && <button onClick={() => esegui({ tipo: 'annulla' })}>Annulla tiro</button>}
          </div>
          {vista.passaggi.length > 0 && <ul className="passaggi">{vista.passaggi.map((p, i) => <li key={i}>{p}</li>)}</ul>}
          <h1 id="titoloCarta">{carta ? <><b>{n}</b> {c.titolo}</> : `${nome(s, io)}, sei una cozza!`}</h1>
          <p className="testo">{carta ? c.testo : `Bevi 1 sorso perché tocca a te. Segui ${amici.join(' e ')}.`}</p>
          {carta && spiegazione(s, n) && <p className="spiega">{spiegazione(s, n)}</p>}

          {e.tipo === 'dadoBevi' && carta && (carta.dado !== undefined
            ? <div className="esito">{fisico ? <Dado valore={carta.dado} /> : <Lancio cosa={{ tipo: 'dado', valore: carta.dado }} gira={vista.sfida} />}{!vista.sfida && <strong>{carta.dado % 2 ? 'Dispari' : 'Pari'}</strong>}</div>
            : fisico ? <div className="numeri" role="group" aria-label="Numero uscito">{SEI.map((v) => <button key={v} onClick={() => esegui({ tipo: 'dadoSfida', valore: v })}>{v}</button>)}</div>
              : <button className="bottone" onClick={() => esegui({ tipo: 'dadoSfida', valore: tiraDado() })}>Tira il dado</button>)}

          {e.tipo === 'moneta' && carta && (carta.moneta
            ? <div className="esito"><Lancio cosa={{ tipo: 'moneta', esito: carta.moneta }} gira={vista.sfida} />{!vista.sfida && <strong>{carta.moneta === 'testa' ? 'Testa' : 'Croce'}</strong>}</div>
            : <>
              <button className="bottone" onClick={() => esegui({ tipo: 'moneta', esito: tiraDado(2) === 1 ? 'testa' : 'croce' })}>Lancia la moneta</button>
              {fisico && <div className="scelte"><button onClick={() => esegui({ tipo: 'moneta', esito: 'testa' })}>È uscita testa</button><button onClick={() => esegui({ tipo: 'moneta', esito: 'croce' })}>È uscita croce</button></div>}
            </>)}

          {e.tipo === 'equilibrio' && carta && <div className="scelte grandi">
            <button aria-pressed={carta.stabile === true} onClick={() => esegui({ tipo: 'stabile', valore: true })}>Sono stabile</button>
            <button aria-pressed={carta.stabile === false} onClick={() => esegui({ tipo: 'stabile', valore: false })}>Barcollo</button>
          </div>}

          {e.tipo === 'dadoPiuBasso' && carta && !fisico && (carta.tiri
            ? <ul className="tiri">{Object.entries(carta.tiri).sort((a, b) => a[1] - b[1]).map(([id, v]) => <li key={id} className={v === Math.min(...Object.values(carta.tiri!)) ? 'basso' : ''}>{nome(s, id)}<Dado valore={v} /></li>)}</ul>
            : <button className="bottone" onClick={() => esegui({ tipo: 'tiriSfida', valori: Object.fromEntries(s.posti.map((x) => [x, tiraDado()])) })}>Tirano tutti</button>)}

          {chiede && (chiede.candidati.length > 1 || carta?.scelto === undefined) && chiede.candidati.length > 0 && <fieldset className="persone">
            <legend>{chiede.testo}</legend>
            {chiede.candidati.map((id) => <button key={id} aria-pressed={carta?.scelto === id} onClick={() => esegui({ tipo: 'scegli', id })}><Nome stato={s} id={id} /></button>)}
          </fieldset>}

          {carta?.scelto && e.tipo === 'dadoPiuBasso' && <p className="spiega">{e.sfida === 'piede' ? `Bevi dal piede di ${nome(s, carta.scelto)}.` : `Scambia il tuo drink con ${nome(s, carta.scelto)}.`}</p>}
          {carta?.scelto && e.tipo === 'scambiaPosto' && <p className="spiega">Alzatevi: tu e {nome(s, carta.scelto)} vi scambiate di posto.</p>}
          {carta?.scelto && e.tipo === 'cozza' && <p className="spiega">Per 3 turni bevi quando tocca a te e ogni volta che beve {nome(s, carta.scelto)}.</p>}

          {!incerto && <div className="bevono" aria-live="polite">
            {!selezione && !(bevono.length === 0 && verificabili.length > 0) && <h2>{bevono.length === 0 ? 'Non beve nessuno' : bevono.length === 1 ? 'Beve' : 'Bevono'}{bevono.length > 0 && sorsi ? <small>{sorsi === 1 ? '1 sorso' : `${sorsi} sorsi`}</small> : null}</h2>}
            {!aperto && bevono.length > 0 && <ol className={inOrdine ? 'numerati' : ''}>{bevono.map((id) => <li key={id}><Nome stato={s} id={id} nota={notaCozza(id)} /></li>)}</ol>}
            {salvi.length > 0 && <p className="nota">Non {salvi.length === 1 ? 'beve' : 'bevono'} perché {salvi.length === 1 ? 'astemio' : 'astemi'}: {salvi.map((x) => nome(s, x)).join(', ')}</p>}
            {!aperto && verificabili.length > 0 && <fieldset className="persone verifica">
              <legend>Da verificare: tocca chi deve bere</legend>
              {verificabili.map((id) => <button key={id} onClick={() => esegui({ tipo: 'alterna', id })}><Nome stato={s} id={id} /></button>)}
            </fieldset>}
            {aperto && <fieldset className="persone">
              <legend>Tocca chi beve</legend>
              {s.posti.map((id) => <button key={id} aria-pressed={bevono.includes(id)} disabled={s.astemi.includes(id)} onClick={() => esegui({ tipo: 'alterna', id })}>
                <Nome stato={s} id={id} nota={s.astemi.includes(id) ? 'astemio' : bevono.includes(id) ? notaCozza(id) : undefined} />
              </button>)}
            </fieldset>}
            {!selezione && <button className="testuale" onClick={() => setCorreggi(!correggi)}>{correggi ? 'Chiudi correzioni' : 'Correggi chi beve'}</button>}
          </div>}
        </div>
      </div>
      <footer>
        <Cauto className="bottone quieto" onClick={() => esegui({ tipo: 'salta' })}>Salta / acqua</Cauto>
        <Cauto className="bottone" disabled={!pronta(s) || vista.sfida} onClick={() => esegui({ tipo: 'fatto' })}>{carta?.iniziale ? 'Cin cin!' : 'Fatto'}</Cauto>
      </footer>
    </section>
  );
}
