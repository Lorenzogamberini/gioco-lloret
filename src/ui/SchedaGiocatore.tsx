import { useState, type ReactNode } from 'react';
import { COLORI, PEDINE } from '../dati/pedine';
import type { Giocatore, Profilo } from '../motore/tipi';
import { Pedina } from './Pedina';
import { aggiornaProfilo, limiteMaggiorenni, nomeDi } from './giocatori';

type Voce<T> = readonly [T, string];

function Scelta<T extends string | boolean>({ titolo, valore, voci, onScegli }: { titolo: string; valore: T | undefined; voci: readonly Voce<T>[]; onScegli: (v: T | undefined) => void }) {
  return (
    <fieldset className="scelte">
      <legend>{titolo}</legend>
      {voci.map(([v, testo]) => <button key={testo} aria-pressed={valore === v} onClick={() => onScegli(valore === v ? undefined : v)}>{testo}</button>)}
    </fieldset>
  );
}
const SI_NO = [[true, 'Sì'], [false, 'No']] as const;

export function SchedaGiocatore({ giocatori, indice, onCambia, onVai, onChiudi, onTogli, extra }: {
  giocatori: Giocatore[]; indice: number; onCambia: (g: Giocatore[]) => void; onVai: (i: number) => void; onChiudi: () => void; onTogli?: () => void; extra?: ReactNode;
}) {
  const g = giocatori[indice], p = g.profilo, nome = nomeDi(g, indice);
  const [altezza, setAltezza] = useState(p.altezza?.toString() ?? '');
  const profilo = (c: Partial<Profilo>) => onCambia(aggiornaProfilo(giocatori, g.id, c));
  const campo = (c: Partial<Giocatore>) => onCambia(giocatori.map((x) => (x.id === g.id ? { ...x, ...c } : x)));
  const occupato = (pedina: string, colore: string) => giocatori.some((x) => x.id !== g.id && x.pedina === pedina && x.colore === colore);
  const sposta = (di: number) => { const l = [...giocatori]; [l[indice], l[indice + di]] = [l[indice + di], l[indice]]; onCambia(l); };
  const h = Number(altezza), altezzaErrata = altezza !== '' && !(h >= 100 && h <= 230);
  const minorenne = !!p.nascita && p.nascita > limiteMaggiorenni();
  const ultimo = indice === giocatori.length - 1;

  return (
    <main className="modulo">
      <header>
        <button className="indietro" onClick={onChiudi}>Lista giocatori</button>
        <h1><span className="pedina" style={{ background: g.colore }} aria-hidden="true"><Pedina id={g.pedina} /></span> {nome}</h1>
        <p className="aiuto">Compila quello che vuoi: ciò che manca lo chiederemo sulla carta. Resta solo su questo telefono.</p>
      </header>
      <Scelta titolo="Sesso" valore={p.sesso} voci={[['F', 'Ragazza'], ['M', 'Ragazzo'], ['X', 'Altro']] as const} onScegli={(sesso) => profilo({ sesso })} />
      <div className="coppiaCampi">
        <label>Data di nascita
          <input type="date" value={p.nascita ?? ''} min="1920-01-01" onChange={(e) => profilo({ nascita: e.target.value || undefined })} />
        </label>
        <label>Altezza in cm
          <input inputMode="numeric" pattern="[0-9]*" value={altezza} maxLength={3} placeholder="es. 175" onChange={(e) => {
            const v = e.target.value.replace(/\D/g, ''); setAltezza(v);
            profilo({ altezza: Number(v) >= 100 && Number(v) <= 230 ? Number(v) : undefined });
          }} />
        </label>
      </div>
      {minorenne && <p className="errore" role="alert">Il gioco è solo per maggiorenni: {nome} non può giocare.</p>}
      {altezzaErrata && <p className="errore">L’altezza va da 100 a 230 cm.</p>}
      <Scelta titolo="Occhi" valore={p.occhi} voci={[['chiari', 'Chiari'], ['scuri', 'Scuri']] as const} onScegli={(occhi) => profilo({ occhi })} />
      <div className="dueColonne">
        <Scelta titolo="Biondo/a" valore={p.biondo} voci={SI_NO} onScegli={(biondo) => profilo({ biondo })} />
        <Scelta titolo="Tatuaggi/piercing" valore={p.tatuaggi} voci={SI_NO} onScegli={(tatuaggi) => profilo({ tatuaggi })} />
        <Scelta titolo="Studia" valore={p.studente} voci={SI_NO} onScegli={(studente) => profilo({ studente })} />
        <Scelta titolo="Lavora" valore={p.lavoratore} voci={SI_NO} onScegli={(lavoratore) => profilo({ lavoratore })} />
      </div>
      <label className="campo">In coppia con
        <select value={p.coppia ?? ''} onChange={(e) => profilo({ coppia: e.target.value || undefined })}>
          <option value="">Non indicato</option>
          <option value="nessuno">Nessuno</option>
          <option value="esterno">Qualcuno che non gioca</option>
          {giocatori.map((x, i) => x.id !== g.id && <option key={x.id} value={x.id}>{nomeDi(x, i)}</option>)}
        </select>
      </label>
      <fieldset className="griglia"><legend>Pedina</legend>
        {PEDINE.map(([id, , n]) => <button key={id} aria-label={n} aria-pressed={g.pedina === id} disabled={occupato(id, g.colore)} onClick={() => campo({ pedina: id })}><Pedina id={id} /></button>)}
      </fieldset>
      <fieldset className="griglia colori"><legend>Colore</legend>
        {COLORI.map(([c, n]) => <button key={c} aria-label={n} aria-pressed={g.colore === c} disabled={occupato(g.pedina, c)} style={{ background: c }} onClick={() => campo({ colore: c })} />)}
      </fieldset>
      <fieldset className="scelte"><legend>Posto al tavolo: {indice + 1} di {giocatori.length}</legend>
        <button disabled={indice === 0} onClick={() => sposta(-1)}>Prima</button>
        <button disabled={ultimo} onClick={() => sposta(1)}>Dopo</button>
      </fieldset>
      {onTogli && <button className="testuale" onClick={onTogli}>Togli {nome} dalla partita</button>}
      <footer className="piede">
        <button className="bottone" onClick={() => (ultimo ? onChiudi() : onVai(indice + 1))}>{ultimo ? 'Fatto' : `Avanti: ${nomeDi(giocatori[indice + 1], indice + 1)}`}</button>
      </footer>
      {extra}
    </main>
  );
}
