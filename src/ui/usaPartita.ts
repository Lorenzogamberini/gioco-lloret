import { useCallback, useEffect, useRef, useState } from 'react';
import { archivio } from '../archivio';
import { applica } from '../motore/motore';
import { AVVISO, LANCIO, LETTURA_DADO, SCAMBIO, passo } from '../scena/tempi';
import type { Azione, Evento, Id, Stato } from '../motore/tipi';

/** Cio' che si vede sul tabellone mentre gli eventi vengono riprodotti. */
export interface Vista {
  posizioni: Record<Id, number>;
  /** Pedina in viaggio: finche' c'e' un viaggio la carta resta nascosta. */
  viaggio: boolean;
  /** Durata in millisecondi del saltello in corso. */
  passo: number;
  /** Dado o moneta di una sfida che sta girando dentro la carta. */
  sfida: boolean;
  dadi: { valori: number[]; gira: boolean } | null;
  avviso: string | null;
  /** Passaggi dell'ultima mossa, riassunti sulla carta. */
  passaggi: string[];
}

const ferma = (s: Stato, passaggi: string[] = []): Vista => ({ posizioni: s.posizioni, viaggio: false, passo: 300, sfida: false, dadi: null, avviso: null, passaggi });

export function usaPartita(iniziale: Stato) {
  const [stato, setStato] = useState(iniziale);
  const [vista, setVista] = useState<Vista>(() => ferma(iniziale));
  const [veloce, setVeloce] = useState(archivio.veloce);
  const [salvata, setSalvata] = useState(true);
  const corrente = useRef(iniziale);
  const occupato = useRef(false);
  const salta = useRef(false);
  const sveglia = useRef<(() => void) | null>(null);
  const smontato = useRef(false);
  const ultimi = useRef<string[]>([]);

  useEffect(() => { smontato.current = false; return () => { smontato.current = true; sveglia.current?.(); }; }, []);

  const attendi = (ms: number) => salta.current || smontato.current ? Promise.resolve() : new Promise<void>((ok) => {
    const t = setTimeout(ok, ms);
    sveglia.current = () => { clearTimeout(t); ok(); };
  });

  async function riproduci(prima: Stato, dopo: Stato, eventi: Evento[]) {
    // Dentro la stessa mossa (scelte, correzioni, sfide) il riepilogo dei passaggi resta visibile.
    const stessaMossa = prima.storia.length === dopo.storia.length && prima.turno === dopo.turno;
    const passaggi = [...(stessaMossa ? ultimi.current : []), ...eventi.flatMap((e) => (e.tipo === 'avviso' ? [e.testo] : []))];
    ultimi.current = passaggi;
    const viaggio = eventi.some((e) => e.tipo === 'salto' || e.tipo === 'scambio');
    // Col dado vero il numero si e' gia' visto sul tavolo: niente dado sullo schermo.
    const fisico = dopo.opzioni.dado === 'fisico';
    const sfida = !viaggio && eventi.some((e) => (e.tipo === 'dado' && !fisico) || e.tipo === 'moneta');
    if (!viaggio && !sfida) { setVista(ferma(dopo, passaggi)); return; }
    let v: Vista = { ...ferma(prima, passaggi), viaggio, sfida };
    const mostra = (c: Partial<Vista>) => { if (!salta.current && !smontato.current) { v = { ...v, ...c }; setVista(v); } };
    for (const e of eventi) {
      if (salta.current) break;
      if (e.tipo === 'dado') {
        if (fisico) continue;
        mostra({ dadi: { valori: e.valori, gira: true } }); await attendi(LANCIO);
        mostra({ dadi: { valori: e.valori, gira: false } }); await attendi(viaggio ? LETTURA_DADO : 0);
        mostra({ dadi: null });
      } else if (e.tipo === 'moneta') { mostra({}); await attendi(LANCIO);
      } else if (e.tipo === 'avviso') { mostra({ avviso: e.testo }); await attendi(AVVISO);
      } else if (e.tipo === 'salto') {
        const ms = passo(e.percorso.length);
        for (const n of e.percorso) { if (salta.current) break; mostra({ posizioni: { ...v.posizioni, [e.id]: n }, passo: ms }); await attendi(ms); }
        mostra({ avviso: null }); await attendi(450);
      } else if (e.tipo === 'scambio') {
        mostra({ posizioni: { ...v.posizioni, [e.a]: e.casellaA, [e.b]: e.casellaB } }); await attendi(SCAMBIO + 200);
      }
    }
    if (!smontato.current) setVista(ferma(dopo, passaggi));
  }

  const esegui = useCallback(async (azione: Azione) => {
    if (occupato.current) return;
    const prima = corrente.current;
    const { stato: dopo, eventi } = applica(prima, azione);
    if (dopo === prima) return;
    corrente.current = dopo;
    setSalvata(archivio.salvaPartita(dopo));
    occupato.current = true;
    salta.current = archivio.veloce();
    // Prima la vista, poi lo stato: cosi' la carta non compare finche' la pedina viaggia.
    const fine = riproduci(prima, dopo, eventi);
    setStato(dopo);
    await fine;
    occupato.current = false;
  }, []);

  return {
    stato, vista, esegui, salvata, veloce,
    saltaAnimazione: () => { salta.current = true; sveglia.current?.(); },
    cambiaVeloce: () => { archivio.salvaVeloce(!veloce); setVeloce(!veloce); },
  };
}

/** Tiene acceso lo schermo durante la partita, dove il browser lo permette. */
export function useSchermoAcceso() {
  useEffect(() => {
    let blocco: WakeLockSentinel | null = null, chiuso = false;
    const chiedi = async () => {
      if (chiuso || document.visibilityState !== 'visible' || (blocco && !blocco.released)) return;
      try {
        const b = await navigator.wakeLock?.request('screen');
        if (chiuso) void b?.release(); else blocco = b ?? null;
      } catch { /* batteria scarica o non permesso: riproviamo al prossimo tocco */ }
    };
    void chiedi();
    document.addEventListener('visibilitychange', chiedi);
    document.addEventListener('pointerup', chiedi);
    return () => { chiuso = true; document.removeEventListener('visibilitychange', chiedi); document.removeEventListener('pointerup', chiedi); void blocco?.release(); };
  }, []);
}
