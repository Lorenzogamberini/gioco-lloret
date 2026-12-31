import { useEffect, useState } from 'react';
import { tiraDado } from '../caso';

const PUNTI: Record<number, number[]> = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };

export function Dado({ valore, gira = false }: { valore: number; gira?: boolean }) {
  const [faccia, setFaccia] = useState(valore);
  useEffect(() => {
    if (!gira) return;
    const t = setInterval(() => setFaccia(tiraDado()), 90);
    return () => clearInterval(t);
  }, [gira]);
  const v = gira ? faccia : valore;
  return (
    <span className={`dado ${gira ? 'gira' : ''}`} role="img" aria-label={gira ? 'Il dado rotola' : `Dado: ${valore}`}>
      {PUNTI[v].map((p) => <i key={p} style={{ gridArea: `${Math.ceil(p / 3)} / ${((p - 1) % 3) + 1}` }} />)}
    </span>
  );
}
