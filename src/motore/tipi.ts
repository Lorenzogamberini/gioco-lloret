export type Id = string;

/** Ogni campo e' facoltativo: chi non lo compila compare "da verificare" sulle carte. */
export interface Profilo {
  sesso?: 'F' | 'M' | 'X';
  /** AAAA-MM-GG */
  nascita?: string;
  altezza?: number;
  occhi?: 'chiari' | 'scuri';
  biondo?: boolean;
  tatuaggi?: boolean;
  studente?: boolean;
  lavoratore?: boolean;
  /** Id del partner al tavolo, oppure in coppia con chi non gioca, oppure nessuno. */
  coppia?: Id | 'esterno' | 'nessuno';
}

export interface Giocatore {
  id: Id;
  nome: string;
  pedina: string;
  colore: string;
  profilo: Profilo;
}

export interface Opzioni {
  dado: 'digitale' | 'fisico';
  dadi: 1 | 2;
}

/** `fatti`: quanti turni di `chi` sono gia' iniziati da quando e' cozza. */
export interface Cozza { chi: Id; bersaglio: Id; fatti: number }

interface Bevute {
  /** Chi beve secondo la casella o le correzioni a mano, prima di cozze e astemi. */
  bevono: Id[];
  /** Tolti a mano: non bevono e non trascinano la loro cozza. */
  esclusi: Id[];
}

export interface Carta extends Bevute {
  tipo: 'carta';
  casella: number;
  /** Il brindisi di inizio partita: dopo non si passa il turno. */
  iniziale?: boolean;
  daVerificare: Id[];
  scelto?: Id;
  dado?: number;
  tiri?: Record<Id, number>;
  moneta?: 'testa' | 'croce';
  stabile?: boolean;
}

export type Fase =
  | { tipo: 'tiro'; saltati: Id[] }
  | ({ tipo: 'sorsoCozza'; saltati: Id[] } & Bevute)
  | { tipo: 'scegliScambio'; casella: number; candidati: Id[]; attivate: number[] }
  | { tipo: 'fermo'; casella: number }
  | Carta
  | { tipo: 'fine'; vincitore: Id };

/** Bevute che non si misurano in sorsi. */
export type Speciale = 'waterfall' | 'cocktail' | 'vodka' | 'bicchiere';

/** Il conto della serata, per il recap. Chi non compare e' a zero. */
export interface Conto {
  sorsi: Partial<Record<Id, number>>;
  /** fatti[a][b]: sorsi che `a` ha fatto bere a `b`. */
  fatti: Record<Id, Partial<Record<Id, number>>>;
  speciali: Record<Id, Partial<Record<Speciale, number>>>;
  specialiFatti: Record<Id, Partial<Record<Speciale, number>>>;
  /** Partita iniziata prima che esistesse il conto. */
  parziale?: boolean;
}

/** Tutto cio' che cambia durante la partita (e che "Annulla" ripristina). */
export interface Dinamico {
  /** Posti al tavolo in senso orario: il successivo e' a sinistra, il precedente a destra. */
  posti: Id[];
  verso: 1 | -1;
  turno: Id;
  posizioni: Record<Id, number>;
  prigione: Id[];
  astemi: Id[];
  cozze: Cozza[];
  conto: Conto;
  fase: Fase;
}

export interface Stato extends Dinamico {
  versione: 1;
  giocatori: Giocatore[];
  opzioni: Opzioni;
  /** Situazione prima di ogni tiro, dalla piu' vecchia alla piu' recente. */
  storia: Dinamico[];
}

/** Il caso arriva sempre da fuori: il motore non tira mai i dadi da solo. */
export type Azione =
  | { tipo: 'tira'; valori: number[] }
  | { tipo: 'scegli'; id: Id }
  | { tipo: 'alterna'; id: Id }
  | { tipo: 'dadoSfida'; valore: number }
  | { tipo: 'tiriSfida'; valori: Record<Id, number> }
  | { tipo: 'moneta'; esito: 'testa' | 'croce' }
  | { tipo: 'stabile'; valore: boolean }
  | { tipo: 'fatto' }
  | { tipo: 'salta' }
  | { tipo: 'annulla' }
  | { tipo: 'togliEffetto'; effetto: 'prigione' | 'astemio' | 'cozza'; id: Id };

/** Cosa mostrare, in ordine. La grafica li riproduce e non decide nulla. */
export type Evento =
  | { tipo: 'dado'; valori: number[] }
  | { tipo: 'salto'; id: Id; percorso: number[] }
  | { tipo: 'scambio'; a: Id; b: Id; casellaA: number; casellaB: number }
  | { tipo: 'avviso'; testo: string }
  | { tipo: 'moneta'; esito: 'testa' | 'croce' }
  | { tipo: 'prigione'; id: Id }
  | { tipo: 'vittoria'; id: Id };
