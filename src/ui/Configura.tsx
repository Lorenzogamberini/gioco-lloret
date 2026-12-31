import { useEffect, useRef, useState } from 'react';
import { archivio, type Bozza } from '../archivio';
import { simbolo } from '../dati/pedine';
import type { Giocatore, Id, Opzioni } from '../motore/tipi';
import { Conferma } from './Conferma';
import { MAX, MIN, TOTALE_VOCI, aggiungi, compilate, nomeDi, problema, togli } from './giocatori';
import { SchedaGiocatore } from './SchedaGiocatore';

const VUOTA: Bozza = { giocatori: aggiungi(aggiungi([])), opzioni: { dado: 'digitale', dadi: 1 } };

export function Configura({ iniziale, onEsci, onInizia }: { iniziale: Bozza | null; onEsci: () => void; onInizia: (b: Bozza) => void }) {
  const [bozza, setBozza] = useState<Bozza>(iniziale ?? VUOTA);
  const [passo, setPasso] = useState<'giocatori' | 'dado'>('giocatori');
  const [aperto, setAperto] = useState<Id | null>(null);
  const [nomeGruppo, setNomeGruppo] = useState('');
  const [salvato, setSalvato] = useState<string | null>(null);
  const [chiedi, setChiedi] = useState<{ testo: string; si: string; fai: () => void } | null>(null);
  const lista = useRef<HTMLOListElement>(null);
  const { giocatori, opzioni } = bozza;
  const errore = problema(giocatori);

  useEffect(() => { archivio.salvaBozza(bozza); }, [bozza]);
  useEffect(() => { scrollTo(0, 0); }, [passo, aperto]);

  const setGiocatori = (g: Giocatore[]) => { setBozza((b) => ({ ...b, giocatori: g })); setSalvato(null); };
  const setOpzioni = (o: Partial<Opzioni>) => setBozza((b) => ({ ...b, opzioni: { ...b.opzioni, ...o } }));
  const conNomi = () => giocatori.map((g, i) => ({ ...g, nome: nomeDi(g, i) }));

  const meno = () => {
    const ultimo = giocatori[giocatori.length - 1];
    const via = () => setGiocatori(togli(giocatori, ultimo.id));
    if (ultimo.nome.trim() || compilate(ultimo.profilo)) setChiedi({ testo: `Togliere ${nomeDi(ultimo, giocatori.length - 1)}?`, si: 'Togli', fai: via });
    else via();
  };

  if (aperto) {
    const i = giocatori.findIndex((g) => g.id === aperto);
    return <SchedaGiocatore key={aperto} giocatori={giocatori} indice={i} onCambia={setGiocatori}
      onVai={(k) => setAperto(giocatori[k].id)} onChiudi={() => setAperto(null)}
      onTogli={giocatori.length > MIN ? () => setChiedi({ testo: `Togliere ${nomeDi(giocatori[i], i)}?`, si: 'Togli', fai: () => { setAperto(null); setGiocatori(togli(giocatori, aperto)); } }) : undefined}
      extra={chiedi && <Conferma testo={chiedi.testo} si={chiedi.si} onSi={() => { chiedi.fai(); setChiedi(null); }} onNo={() => setChiedi(null)} />} />;
  }

  if (passo === 'dado') return (
    <main className="modulo">
      <header><button className="indietro" onClick={() => setPasso('giocatori')}>Indietro</button><h1>Il dado</h1></header>
      <fieldset className="scelte grandi">
        <legend>Come tirate?</legend>
        <button aria-pressed={opzioni.dado === 'digitale'} onClick={() => setOpzioni({ dado: 'digitale' })}>Dado digitale<small>Lo tira il telefono</small></button>
        <button aria-pressed={opzioni.dado === 'fisico'} onClick={() => setOpzioni({ dado: 'fisico' })}>Dado vero<small>Inserite il numero uscito</small></button>
      </fieldset>
      <fieldset className="scelte">
        <legend>Quanti dadi per muoversi?</legend>
        {([1, 2] as const).map((n) => <button key={n} aria-pressed={opzioni.dadi === n} onClick={() => setOpzioni({ dadi: n })}>{n === 1 ? '1 dado' : '2 dadi'}</button>)}
      </fieldset>
      <form className="salvaGruppo" onSubmit={(e) => {
        e.preventDefault();
        const n = nomeGruppo.trim();
        if (n) setSalvato(archivio.salvaGruppo({ nome: n, giocatori: conNomi() }) ? `Gruppo «${n}» salvato` : 'Il telefono non riesce a salvare i dati');
      }}>
        <label htmlFor="nomeGruppo">Salva il gruppo per la prossima volta</label>
        <div><input id="nomeGruppo" value={nomeGruppo} maxLength={24} placeholder="Nome del gruppo" onChange={(e) => { setNomeGruppo(e.target.value); setSalvato(null); }} />
          <button className="bottone quieto" disabled={!nomeGruppo.trim()}>Salva</button></div>
        {salvato && <p role="status">{salvato}</p>}
      </form>
      <footer className="piede"><button className="bottone" onClick={() => onInizia({ giocatori: conNomi(), opzioni })}>Inizia la partita</button></footer>
    </main>
  );

  return (
    <main className="modulo">
      <header><button className="indietro" onClick={onEsci}>Indietro</button><h1>Chi gioca?</h1></header>
      <div className="contatore">
        <button aria-label="Un giocatore in meno" disabled={giocatori.length <= MIN} onClick={meno}>−</button>
        <output aria-label="Numero di giocatori">{giocatori.length}</output>
        <button aria-label="Un giocatore in più" disabled={giocatori.length >= MAX} onClick={() => setGiocatori(aggiungi(giocatori))}>+</button>
      </div>
      <p className="aiuto">Inseriteli in senso orario, come siete seduti: il prossimo della lista è alla sinistra. Il profilo serve a calcolare chi beve.</p>
      <ol className="elenco" ref={lista}>
        {giocatori.map((g, i) => (
          <li key={g.id}>
            <span className="pedina" style={{ background: g.colore }} aria-hidden="true">{simbolo(g.pedina)}</span>
            <input aria-label={`Nome del giocatore ${i + 1}`} value={g.nome} placeholder={`Giocatore ${i + 1}`} maxLength={14} autoComplete="off" autoCapitalize="words" enterKeyHint={i < giocatori.length - 1 ? 'next' : 'done'}
              onChange={(e) => setGiocatori(giocatori.map((x) => (x.id === g.id ? { ...x, nome: e.target.value } : x)))}
              onKeyDown={(e) => {
                if (e.key !== 'Enter') return;
                const campi = lista.current!.querySelectorAll('input');
                if (i < campi.length - 1) campi[i + 1].focus(); else e.currentTarget.blur();
              }} />
            <button onClick={() => setAperto(g.id)} aria-label={`Profilo di ${nomeDi(g, i)}`}>Profilo<small>{compilate(g.profilo)}/{TOTALE_VOCI}</small></button>
          </li>
        ))}
      </ol>
      <footer className="piede">
        {errore && <p className="errore" role="alert">{errore}</p>}
        <button className="bottone" disabled={!!errore} onClick={() => setPasso('dado')}>Avanti</button>
      </footer>
      {chiedi && <Conferma testo={chiedi.testo} si={chiedi.si} onSi={() => { chiedi.fai(); setChiedi(null); }} onNo={() => setChiedi(null)} />}
    </main>
  );
}
