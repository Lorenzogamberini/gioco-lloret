import { useRef, useState } from 'react';
import { CASELLE, immagine, type Casella } from '../dati/caselle';

export function Controllo() {
  const [aperta, setAperta] = useState<Casella | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const apri = (c: Casella) => { setAperta(c); dialogo.current?.showModal(); };
  return (
    <main className="controllo">
      <header>
        <a className="indietro" href="#">Indietro</a>
        <h1>Le 53 caselle</h1>
        <p>Il numero e il testo accanto devono coincidere con quelli scritti nell’immagine. Tocca un’immagine per ingrandirla.</p>
      </header>
      <ol>
        {CASELLE.map((c) => (
          <li key={c.numero} id={`casella-${c.numero}`} className={c.numero === 53 ? 'larga' : ''}>
            <button onClick={() => apri(c)} aria-label={`Ingrandisci la casella ${c.numero}`}>
              <img src={immagine(c.numero)} alt="" loading="lazy" width={1024} height={c.numero === 53 ? 571 : 1024} />
            </button>
            <div>
              <h2><span>{c.numero}</span> {c.titolo}</h2>
              <p>{c.testo}</p>
              {c.nota && <p className="nota">{c.nota}</p>}
            </div>
          </li>
        ))}
      </ol>
      <dialog ref={dialogo} onClick={() => dialogo.current?.close()}>
        {aperta && <img src={immagine(aperta.numero)} alt={`${aperta.numero}. ${aperta.titolo}: ${aperta.testo}`} />}
        <button className="bottone">Chiudi</button>
      </dialog>
    </main>
  );
}
