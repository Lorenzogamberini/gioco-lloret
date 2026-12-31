import { useEffect, useRef } from 'react';

/** Domanda a tutto schermo prima di un'azione che non si puo' annullare. */
export function Conferma({ testo, si, no = 'Annulla', onSi, onNo }: { testo: string; si: string; no?: string; onSi: () => void; onNo: () => void }) {
  const d = useRef<HTMLDialogElement>(null);
  useEffect(() => { d.current?.showModal(); }, []);
  return (
    <dialog ref={d} className="conferma" onCancel={(e) => { e.preventDefault(); onNo(); }}>
      <p>{testo}</p>
      <button className="bottone pericolo" onClick={onSi}>{si}</button>
      <button className="bottone quieto" onClick={onNo}>{no}</button>
    </dialog>
  );
}
