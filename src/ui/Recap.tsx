import { useEffect, useRef } from 'react';
import { recap } from '../motore/conto';
import { nome } from '../motore/motore';
import type { Id, Speciale, Stato } from '../motore/tipi';
import { Nome } from './Nome';

const NOMI: Record<Speciale, [string, string]> = {
  waterfall: ['waterfall', 'waterfall'], cocktail: ['cocktail', 'cocktail'], vodka: ['shot di vodka', 'shot di vodka'], bicchiere: ['bicchiere finale', 'bicchieri finali'],
};
const sorsi = (n: number) => `${n} ${n === 1 ? 'sorso' : 'sorsi'}`;
const extra = (l: [Speciale, number][]) => l.map(([k, n]) => `${n} ${NOMI[k][n === 1 ? 0 : 1]}`).join(', ');

export function Recap({ stato: s, onChiudi }: { stato: Stato; onChiudi: () => void }) {
  const d = useRef<HTMLDialogElement>(null), r = recap(s);
  useEffect(() => { d.current?.showModal(); }, []);
  const elenco = (l: [Id, number][]) => l.map(([id, n]) => `${nome(s, id)} ${n}`).join(', ');
  // Con tanti pari merito bastano i primi tre nomi.
  const alcuni = (l: string[]) => (l.length > 3 ? `${l.slice(0, 3).join(', ')} e altri ${l.length - 3}` : l.join(', '));
  const max = r.righe.find((x) => x.id === r.spugne[0])?.bevuti ?? 0, maxFatti = r.righe.find((x) => x.id === r.carnefici[0])?.fatti ?? 0;
  return (
    <dialog ref={d} className="recap" aria-labelledby="titoloRecap" onCancel={(e) => { e.preventDefault(); onChiudi(); }}>
      <div>
        <header><h2 id="titoloRecap">Recap bevute</h2><button className="testuale" onClick={onChiudi}>Chiudi</button></header>
        {s.conto.parziale && <p className="aiuto">Conta solo le bevute dopo l’aggiornamento del gioco.</p>}
        {r.spugne.length === 0 ? <p>Nessun sorso contato finora.</p> : <ul className="premi">
          <li><small>Ha bevuto di più</small><strong>{alcuni(r.spugne.map((id) => nome(s, id)))}</strong><span>{sorsi(max)}</span></li>
          {maxFatti > 0 && <li><small>Ha fatto bere di più</small><strong>{alcuni(r.carnefici.map((id) => nome(s, id)))}</strong><span>{sorsi(maxFatti)}</span></li>}
          {r.coppie.length > 0 && <li><small>Coppia più spietata</small><strong>{alcuni(r.coppie.map((c) => `${nome(s, c.da)} su ${nome(s, c.a)}`))}</strong><span>{sorsi(r.coppie[0].sorsi)}</span></li>}
        </ul>}
        <p className="aiuto">Tocca un nome per vedere chi ha fatto bere chi. «Bevi» senza numero vale 1 sorso.</p>
        <div className="righe">{r.righe.map((x) => <details key={x.id}>
          <summary><Nome stato={s} id={x.id} /><span><b>{x.bevuti}</b><small>bevuti</small></span><span><b>{x.fatti}</b><small>fatti bere</small></span></summary>
          <div>
            <p><b>Ha fatto bere:</b> {elenco(x.aChi) || 'nessuno'}</p>
            <p><b>L’hanno fatto bere:</b> {elenco(x.daChi) || 'nessuno'}</p>
            {x.speciali.length > 0 && <p><b>Ha bevuto anche:</b> {extra(x.speciali)}</p>}
            {x.specialiFatti.length > 0 && <p><b>Agli altri anche:</b> {extra(x.specialiFatti)}</p>}
          </div>
        </details>)}</div>
        <button className="bottone quieto" onClick={onChiudi}>Chiudi il recap</button>
      </div>
    </dialog>
  );
}
