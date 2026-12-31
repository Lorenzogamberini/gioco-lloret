import { useEffect, useState } from 'react';
import { archivio, type Bozza } from './archivio';
import { nuovaPartita } from './motore/motore';
import type { Stato } from './motore/tipi';
import { Casa } from './ui/Casa';
import { Conferma } from './ui/Conferma';
import { Configura } from './ui/Configura';
import { Controllo } from './ui/Controllo';
import { Partita } from './ui/Partita';

type Schermo = { tipo: 'casa' } | { tipo: 'configura'; bozza: Bozza | null } | { tipo: 'partita'; stato: Stato };

export function App() {
  const [rotta, setRotta] = useState(location.hash);
  const [schermo, setSchermo] = useState<Schermo>({ tipo: 'casa' });
  const [daIniziare, setDaIniziare] = useState<Bozza | null>(null);
  useEffect(() => {
    const aggiorna = () => { setRotta(location.hash); scrollTo(0, 0); };
    addEventListener('hashchange', aggiorna);
    return () => removeEventListener('hashchange', aggiorna);
  }, []);
  useEffect(() => { scrollTo(0, 0); }, [schermo]);

  const avvia = (b: Bozza) => {
    const stato = nuovaPartita(b.giocatori, b.opzioni);
    archivio.salvaPartita(stato);
    setDaIniziare(null);
    setSchermo({ tipo: 'partita', stato });
  };
  const inizia = (b: Bozza) => {
    const vecchia = archivio.partita();
    if (vecchia && vecchia.fase.tipo !== 'fine') setDaIniziare(b); else avvia(b);
  };

  if (rotta === '#controllo') return <Controllo />;
  switch (schermo.tipo) {
    case 'casa': return <Casa
      onRiprendi={() => { const stato = archivio.partita(); if (stato) setSchermo({ tipo: 'partita', stato }); }}
      onNuova={() => setSchermo({ tipo: 'configura', bozza: archivio.bozza() })}
      onGruppo={(g) => setSchermo({ tipo: 'configura', bozza: { giocatori: g.giocatori, opzioni: archivio.bozza()?.opzioni ?? { dado: 'digitale', dadi: 1 } } })} />;
    case 'configura': return <>
      <Configura iniziale={schermo.bozza} onEsci={() => setSchermo({ tipo: 'casa' })} onInizia={inizia} />
      {daIniziare && <Conferma testo="C’è già una partita in corso: iniziandone una nuova la perdi." si="Inizia la nuova" no="Torna indietro" onSi={() => avvia(daIniziare)} onNo={() => setDaIniziare(null)} />}
    </>;
    case 'partita': return <Partita key={schermo.stato.giocatori.map((g) => g.id).join()} iniziale={schermo.stato} onEsci={() => setSchermo({ tipo: 'casa' })}
      onRivincita={() => setSchermo({ tipo: 'configura', bozza: { giocatori: schermo.stato.giocatori, opzioni: schermo.stato.opzioni } })} />;
  }
}
