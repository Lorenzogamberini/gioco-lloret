import { useEffect, useState } from 'react';
import { CASELLE, miniatura } from '../dati/caselle';
import { simbolo } from '../dati/pedine';
import type { Giocatore, Id } from '../motore/tipi';

const ORIZZONTALE = '(orientation: landscape)';

function useOrizzontale() {
  const [o, setO] = useState(() => matchMedia(ORIZZONTALE).matches);
  useEffect(() => {
    const m = matchMedia(ORIZZONTALE), f = () => setO(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return o;
}

/** Quante pedine per riga dentro una casella. */
const perRiga = (n: number) => (n <= 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : n <= 16 ? 4 : 5);

export function Tabellone({ giocatori, posizioni, turno }: { giocatori: Giocatore[]; posizioni: Record<Id, number>; turno: Id }) {
  const colonne = useOrizzontale() ? 11 : 7, righe = Math.ceil(54 / colonne);
  return (
    <div className="tabellone" style={{ '--colonne': colonne, '--righe': righe } as React.CSSProperties} role="img"
      aria-label={giocatori.map((g) => `${g.nome} alla ${posizioni[g.id]}`).join(', ')}>
      {CASELLE.map(({ numero: n }) => {
        const riga = Math.floor((n - 1) / colonne), k = (n - 1) % colonne, dispari = riga % 2 === 1;
        // la 53 e' orizzontale: occupa due posti
        const larga = n === 53 ? 2 : 1, col = dispari ? colonne - k - (larga - 1) : k + 1;
        const qui = giocatori.filter((g) => posizioni[g.id] === n);
        return (
          <div key={n} className={`casella ${posizioni[turno] === n ? 'attuale' : ''}`} style={{ gridArea: `${riga + 1} / ${col} / auto / span ${larga}`, backgroundImage: `url(${miniatura(n)})` }}>
            <b>{n}</b>
            {qui.length > 0 && <div className="pedine" style={{ '--n': perRiga(qui.length) } as React.CSSProperties}>
              {qui.map((g) => <span key={g.id} className={g.id === turno ? 'suo' : ''} style={{ background: g.colore }}>{simbolo(g.pedina)}</span>)}
            </div>}
          </div>
        );
      })}
    </div>
  );
}
