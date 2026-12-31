import { useEffect, useState } from 'react';
import { simbolo } from '../dati/pedine';

let foto: Record<string, string> | null = null, attesa: Promise<void> | null = null;
const inAscolto = new Set<() => void>();

function prepara() {
  attesa ??= import('../scena/ritratti').then((m) => m.ritratti()).then((r) => { foto = r; inAscolto.forEach((f) => f()); }).catch(() => { /* restano i simboli */ });
}

/** Ritratto del modello 3D; finche' non e' pronto (o se manca il 3D) il simbolo. */
export function Pedina({ id }: { id: string }) {
  const [, aggiorna] = useState(0);
  useEffect(() => {
    if (foto) return;
    const f = () => aggiorna((n) => n + 1);
    inAscolto.add(f); prepara();
    return () => { inAscolto.delete(f); };
  }, []);
  return foto?.[id] ? <img className="ritratto" src={foto[id]} alt="" /> : <>{simbolo(id)}</>;
}
