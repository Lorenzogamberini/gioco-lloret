import { useCallback, useEffect, useRef, useState } from 'react';
import { archivio } from '../archivio';
import { applica } from '../motore/motore';
import { suona, zittisci } from '../audio/suoni';
import { chiBeve } from '../motore/chiBeve';
import { nome } from '../motore/motore';
import { ASTEMIO, AVVISO, BRINDISI, CAMBIO, COZZA, LANCIO, LIBERA, PRIGIONE, VITTORIA, LETTURA_DADO, SCAMBIO, passo } from '../scena/tempi';
import type { Azione, Evento, Id, Stato } from '../motore/tipi';

/** Un momento speciale recitato sul tabellone, dopo la carta o all'arrivo. */
export interface Festa { tipo: 'brindisi' | 'prigione' | 'libera' | 'vittoria' | 'cozza' | 'astemio' | 'cambio'; ids: Id[]; /** Cambio giro: il nuovo verso e' orario. */ orario?: boolean }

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
  festa: Festa | null;
  /** Chi ha la gabbia addosso. */
  prigione: Id[];
  /** Chi e' cozza e chi e' astemio, per i segni sulle pedine. */
  cozze: Id[]; astemi: Id[];
  /** Passaggi dell'ultima mossa, riassunti sulla carta. */
  passaggi: string[];
}

const ferma = (s: Stato, passaggi: string[] = []): Vista => ({ posizioni: s.posizioni, viaggio: false, passo: 300, sfida: false, dadi: null, avviso: null, festa: null, prigione: s.prigione, cozze: s.cozze.map((c) => c.chi), astemi: s.astemi, passaggi });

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

  useEffect(() => { smontato.current = false; return () => { smontato.current = true; sveglia.current?.(); zittisci(); }; }, []);

  const attendi = (ms: number) => salta.current || smontato.current ? Promise.resolve() : new Promise<void>((ok) => {
    const t = setTimeout(ok, ms);
    sveglia.current = () => { clearTimeout(t); ok(); };
  });

  async function riproduci(prima: Stato, dopo: Stato, eventi: Evento[], azione: Azione) {
    // Dentro la stessa mossa (scelte, correzioni, sfide) il riepilogo dei passaggi resta visibile.
    const stessaMossa = prima.storia.length === dopo.storia.length && prima.turno === dopo.turno;
    const passaggi = [...(stessaMossa ? ultimi.current : []), ...eventi.flatMap((e) => (e.tipo === 'avviso' ? [e.testo] : []))];
    ultimi.current = passaggi;
    const viaggio = eventi.some((e) => e.tipo === 'salto' || e.tipo === 'scambio');
    // Col dado vero il numero si e' gia' visto sul tavolo: niente dado sullo schermo.
    const fisico = dopo.opzioni.dado === 'fisico';
    const sfida = !viaggio && eventi.some((e) => (e.tipo === 'dado' && !fisico) || e.tipo === 'moneta');
    const bevono = azione.tipo === 'fatto' && (prima.fase.tipo === 'carta' || prima.fase.tipo === 'sorsoCozza') ? chiBeve(prima) : [];
    const arrestati = azione.tipo === 'fatto' || azione.tipo === 'salta' ? dopo.prigione.filter((id) => !prima.prigione.includes(id)) : [];
    // Le tre novita' si leggono dal confronto fra prima e dopo, mai da "Annulla".
    const chiusa = (azione.tipo === 'fatto' || azione.tipo === 'salta') && prima.fase.tipo === 'carta', io = prima.turno;
    const nuovaCozza = chiusa ? dopo.cozze.find((c) => c.chi === io && !prima.cozze.includes(c) && !prima.cozze.some((x) => x.chi === io && x.bersaglio === c.bersaglio && x.fatti <= c.fatti)) : undefined;
    const nuovoAstemio = chiusa && dopo.astemi.includes(io) && !prima.astemi.includes(io), giraVerso = chiusa && dopo.verso !== prima.verso;
    const novita = nuovaCozza ? 'cozza' : nuovoAstemio ? 'astemio' : giraVerso ? 'cambio' : null;
    const vince = eventi.find((e) => e.tipo === 'vittoria');
    const recita = bevono.length > 0 || arrestati.length > 0 || novita !== null || eventi.some((e) => e.tipo === 'prigione');
    const inCarta = dopo.fase.tipo === 'carta' && prima.fase.tipo !== 'carta';
    if (salta.current) {
      // Senza animazioni resta un solo suono, quello che conta.
      if (vince) suona('vittoria'); else if (arrestati.length) suona('prigione'); else if (bevono.length) suona('brindisi'); else if (novita) suona(novita); else if (inCarta) suona('carta');
    }
    if (!viaggio && !sfida && !recita) { setVista(ferma(dopo, passaggi)); return; }
    let v: Vista = { ...ferma(prima, passaggi), viaggio: viaggio || recita, sfida };
    const suono = (...a: Parameters<typeof suona>) => { if (!salta.current && !smontato.current) suona(...a); };
    const mostra = (c: Partial<Vista>) => { if (!salta.current && !smontato.current) { v = { ...v, ...c }; setVista(v); } };
    if (bevono.length) {
      suono('brindisi');
      mostra({ festa: { tipo: 'brindisi', ids: bevono }, avviso: bevono.length === 1 ? `Alla salute, ${nome(prima, bevono[0])}!` : 'Cin cin!' }); await attendi(BRINDISI);
      mostra({ festa: null, avviso: null });
    }
    for (const id of arrestati) {
      suono('prigione');
      mostra({ festa: { tipo: 'prigione', ids: [id] }, prigione: [...v.prigione, id], avviso: `${nome(dopo, id)} finisce in prigione` }); await attendi(PRIGIONE);
      mostra({ festa: null, avviso: null });
    }
    if (nuovaCozza) {
      suono('cozza');
      mostra({ festa: { tipo: 'cozza', ids: [io] }, cozze: [...v.cozze, io], avviso: `${nome(dopo, io)} è la cozza di ${nome(dopo, nuovaCozza.bersaglio)}` }); await attendi(COZZA);
    } else if (nuovoAstemio) {
      suono('astemio');
      mostra({ festa: { tipo: 'astemio', ids: [io] }, astemi: [...v.astemi, io], avviso: `Solo acqua per ${nome(dopo, io)}` }); await attendi(ASTEMIO);
    } else if (giraVerso) {
      suono('cambio');
      mostra({ festa: { tipo: 'cambio', ids: [], orario: dopo.verso === 1 }, avviso: 'Si cambia giro!' }); await attendi(CAMBIO);
    }
    if (novita) mostra({ festa: null, avviso: null });
    for (const e of eventi) {
      if (salta.current) break;
      if (e.tipo === 'dado') {
        if (fisico) continue;
        suono('dado');
        mostra({ dadi: { valori: e.valori, gira: true } }); await attendi(LANCIO);
        mostra({ dadi: { valori: e.valori, gira: false } }); await attendi(viaggio ? LETTURA_DADO : 0);
        mostra({ dadi: null });
      } else if (e.tipo === 'moneta') { mostra({}); suono('moneta'); await attendi(LANCIO);
      } else if (e.tipo === 'avviso') { suono('avviso'); mostra({ avviso: e.testo }); await attendi(AVVISO);
      } else if (e.tipo === 'salto') {
        const ms = passo(e.percorso.length);
        for (const [i, n] of e.percorso.entries()) { if (salta.current) break; suono('passo', i); mostra({ posizioni: { ...v.posizioni, [e.id]: n }, passo: ms }); await attendi(ms); }
        mostra({ avviso: null }); await attendi(450);
      } else if (e.tipo === 'scambio') {
        suono('scambio');
        mostra({ posizioni: { ...v.posizioni, [e.a]: e.casellaA, [e.b]: e.casellaB } }); await attendi(SCAMBIO + 200);
      } else if (e.tipo === 'prigione') {
        suono('libera');
        mostra({ festa: { tipo: 'libera', ids: [e.id] }, avviso: `${nome(dopo, e.id)} è in prigione: turno saltato` }); await attendi(LIBERA);
        mostra({ festa: null, avviso: null, prigione: v.prigione.filter((x) => x !== e.id) });
      } else if (e.tipo === 'vittoria') {
        suono('vittoria');
        mostra({ festa: { tipo: 'vittoria', ids: [e.id] }, avviso: `${nome(dopo, e.id)} ha vinto!` }); await attendi(VITTORIA);
      }
    }
    if (inCarta && !vince) suono('carta');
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
    const fine = riproduci(prima, dopo, eventi, azione);
    setStato(dopo);
    // Un errore di grafica o di audio non deve mai fermare il gioco: si passa subito al risultato.
    try { await fine; } catch (e) {
      console.warn('animazione interrotta', e);
      if (!smontato.current) setVista(ferma(dopo, ultimi.current));
    } finally { occupato.current = false; }
  }, []);

  return {
    stato, vista, esegui, salvata, veloce,
    saltaAnimazione: () => { salta.current = true; zittisci(); sveglia.current?.(); },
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
