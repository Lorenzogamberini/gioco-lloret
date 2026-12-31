import { simbolo } from '../dati/pedine';
import type { Id, Stato } from '../motore/tipi';

export function Nome({ stato, id, nota }: { stato: Stato; id: Id; nota?: string }) {
  const g = stato.giocatori.find((x) => x.id === id)!;
  return <span className="nome"><i style={{ background: g.colore }} aria-hidden="true">{simbolo(g.pedina)}</i><span>{g.nome}{nota && <small>{nota}</small>}</span></span>;
}
