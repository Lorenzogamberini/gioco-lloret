import { miniatura } from '../dati/caselle';
import { useOffline } from './offline';

const MESSAGGI = {
  scarico: 'Sto salvando il gioco sul telefono…',
  pronto: 'Pronto: funziona anche senza internet',
  'non disponibile': 'Modalità offline non disponibile qui',
};

export function Benvenuto() {
  const offline = useOffline();
  return (
    <main className="benvenuto">
      <div className="ventaglio" aria-hidden="true">
        {[22, 1, 38].map((n) => <img key={n} src={miniatura(n)} alt="" />)}
      </div>
      <h1>Gioco Lloret</h1>
      <p>Le 53 caselle sono pronte. La partita arriva con la prossima fase.</p>
      <a className="bottone" href="#controllo">Controlla le caselle</a>
      <p className={`offline ${offline === 'pronto' ? 'ok' : ''}`} role="status">{MESSAGGI[offline]}</p>
    </main>
  );
}
