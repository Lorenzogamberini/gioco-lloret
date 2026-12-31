import { useState } from 'react';
import { archivio, type Gruppo } from '../archivio';
import { nome } from '../motore/motore';
import { Conferma } from './Conferma';
import { useOffline } from './offline';
import { Recap } from './Recap';

const MESSAGGI = {
  scarico: 'Sto salvando il gioco sul telefono…',
  'senza rete': 'Serve internet per finire di salvare il gioco',
  pronto: 'Pronto: funziona anche senza internet',
  'non disponibile': 'Modalità offline non disponibile qui',
};

export function Casa({ onRiprendi, onNuova, onGruppo }: { onRiprendi: () => void; onNuova: () => void; onGruppo: (g: Gruppo) => void }) {
  const offline = useOffline();
  const [gruppi, setGruppi] = useState(archivio.gruppi);
  const [partita, setPartita] = useState(archivio.partita);
  const [chiedi, setChiedi] = useState<{ testo: string; si: string; fai: () => void } | null>(null);
  const [recap, setRecap] = useState(false);
  const finita = partita?.fase.tipo === 'fine' ? partita : null;
  const inCorso = partita && partita.fase.tipo !== 'fine' ? partita : null;

  return (
    <main className="casa">
      <h1><img className="logo" src={`${import.meta.env.BASE_URL}logo.webp`} width="640" height="640" alt="Sei un Drago" /></h1>
      <div className="azioni">
        {inCorso && (
          <button className="bottone" onClick={onRiprendi}>
            <span>Riprendi partita<small>Tocca a {nome(inCorso, inCorso.turno)}</small></span>
          </button>
        )}
        <button className={`bottone ${inCorso ? 'quieto' : ''}`} onClick={onNuova}>Nuova partita</button>
        {finita && <button className="bottone quieto" onClick={() => setRecap(true)}>Recap ultima partita</button>}
        {gruppi.length > 0 && <h2>Gruppi salvati</h2>}
        {gruppi.map((g) => (
          <div className="gruppo" key={g.nome}>
            <button onClick={() => onGruppo(g)}>{g.nome}<small>{g.giocatori.length} giocatori</small></button>
            <button aria-label={`Elimina il gruppo ${g.nome}`} onClick={() => setChiedi({
              testo: `Eliminare il gruppo «${g.nome}»?`, si: 'Elimina',
              fai: () => { archivio.eliminaGruppo(g.nome); setGruppi(archivio.gruppi()); },
            })}>Elimina</button>
          </div>
        ))}
      </div>
      <p className={`offline ${offline === 'pronto' ? 'ok' : ''}`} role="status">{MESSAGGI[offline]}</p>
      <nav>
        <a href="#controllo">Le 53 caselle</a>
        <button onClick={() => setChiedi({
          testo: 'Cancellare dal telefono giocatori, profili, gruppi e partita in corso? Non si può annullare.', si: 'Cancella tutto',
          fai: () => { archivio.cancellaTutto(); setGruppi([]); setPartita(null); },
        })}>Cancella i dati</button>
      </nav>
      <p className="avvertenza">Solo per maggiorenni. Ogni sfida si può saltare con acqua. Chi guida non beve.</p>
      {recap && finita && <Recap stato={finita} onChiudi={() => setRecap(false)} />}
      {chiedi && <Conferma testo={chiedi.testo} si={chiedi.si} onSi={() => { chiedi.fai(); setChiedi(null); }} onNo={() => setChiedi(null)} />}
    </main>
  );
}
