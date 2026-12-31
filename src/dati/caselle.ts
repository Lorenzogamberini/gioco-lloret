/** Come si comporta una casella. Il motore delle regole legge solo questo. */
export type Effetto =
  | { tipo: 'brindisi' }
  | { tipo: 'nessuno' }
  | { tipo: 'bevi'; sorsi?: number }
  | { tipo: 'scegliChiBeve'; sorsi: number }
  | { tipo: 'bevonoTutti'; chi: Criterio }
  | { tipo: 'vicino'; lato: 'destra' | 'sinistra' }
  | { tipo: 'pedinaVicina' }
  | { tipo: 'waterfall' }
  | { tipo: 'selezione'; motivo: 'nero' | 'bianco' | 'votato' }
  | { tipo: 'cocktail' }
  | { tipo: 'muovi'; a?: number; di?: number }
  | { tipo: 'scambiaPedina'; con: 'primo' | 'ultimo' }
  | { tipo: 'scambiaPosto' }
  | { tipo: 'dadoBevi'; se: 'pari' | 'dispari' }
  | { tipo: 'astemio' }
  | { tipo: 'cozza'; turni: number }
  | { tipo: 'cambioGiro' }
  | { tipo: 'dadoPiuBasso'; sfida: 'scambioDrink' | 'piede' }
  | { tipo: 'bodyShot' }
  | { tipo: 'prigione' }
  | { tipo: 'moneta' }
  | { tipo: 'morraCinese'; sorsi: number }
  | { tipo: 'roulette' }
  | { tipo: 'equilibrio' }
  | { tipo: 'vittoria' };

export type Criterio =
  | 'piuGiovane' | 'piuGrande' | 'altiOltre180' | 'bassiSotto180' | 'estremiAltezza'
  | 'natiLuglioDicembre' | 'natiGennaioGiugno' | 'ragazze' | 'ragazzi' | 'coppie'
  | 'biondi' | 'tatuati' | 'occhiChiari' | 'occhiScuri' | 'lavoratori' | 'studenti'
  | 'piuVicinoAllaFine';

export interface Casella {
  numero: number;
  titolo: string;
  testo: string;
  effetto: Effetto;
  /** Differenza di testo fra l'immagine e l'elenco delle regole (vale l'elenco). */
  nota?: string;
}

const c = (numero: number, titolo: string, testo: string, effetto: Effetto, nota?: string): Casella =>
  ({ numero, titolo, testo, effetto, nota });

export const CASELLE: readonly Casella[] = [
  c(1, 'START', 'Brindisi generale.', { tipo: 'brindisi' }),
  c(2, 'Riscaldamento', 'Bevi 2 sorsi.', { tipo: 'bevi', sorsi: 2 }),
  c(3, 'Il Cecchino Maledetto', 'Fai bere 3 sorsi a chi vuoi tu.', { tipo: 'scegliChiBeve', sorsi: 3 }),
  c(4, 'L’Elicottero Difettoso', 'Gira 5 volte su te stesso e bevi.', { tipo: 'bevi' }),
  c(5, 'Latte e Biscotti', 'Beve il più giovane.', { tipo: 'bevonoTutti', chi: 'piuGiovane' }),
  c(6, 'Fuoco Amico a Destra', 'Beve il giocatore alla tua destra.', { tipo: 'vicino', lato: 'destra' }),
  c(7, 'Altezza mezza bellezza', 'Chi è più alto di 1,80 m beve.', { tipo: 'bevonoTutti', chi: 'altiOltre180' }),
  c(8, 'I Concepiti a Capodanno', 'Beve chi è nato tra luglio e dicembre.', { tipo: 'bevonoTutti', chi: 'natiLuglioDicembre' }),
  c(9, 'Waterfall', 'Chi lancia il dado inizia a bere, poi quello a sinistra e così via. Non si può smettere finché non smette la persona alla propria destra.', { tipo: 'waterfall' }),
  c(10, 'Quote Rosa Alcoliche', 'Le ragazze bevono.', { tipo: 'bevonoTutti', chi: 'ragazze' }),
  c(11, 'Riposa il fegato!', 'Nessun effetto: goditi la pausa.', { tipo: 'nessuno' }),
  c(12, 'Nella botte piccola c’è il vino buono', 'Chi è più basso di 1,80 m beve.', { tipo: 'bevonoTutti', chi: 'bassiSotto180' }),
  c(13, 'Testosterone Sprecato', 'I ragazzi bevono.', { tipo: 'bevonoTutti', chi: 'ragazzi' }),
  c(14, 'Vestiti di nero', 'Beve chiunque indossi almeno un capo nero.', { tipo: 'selezione', motivo: 'nero' }),
  c(15, 'Distanziamento Sociale Fallito', 'Bevi tu e la pedina più vicina a te.', { tipo: 'pedinaVicina' }),
  c(16, 'Il Cocktail del Barman', 'Il giocatore alla tua sinistra ti prepara un mix con gli alcolici a disposizione.', { tipo: 'cocktail' }),
  c(17, 'Vestiti di bianco', 'Beve chiunque indossi almeno un capo bianco.', { tipo: 'selezione', motivo: 'bianco' }),
  c(18, 'Tassa di Soggiorno', 'Bevi 2 sorsi.', { tipo: 'bevi', sorsi: 2 }),
  c(19, 'Il Ritorno a Casa', 'Torna all’inizio del tabellone.', { tipo: 'muovi', a: 1 },
    'L’immagine aggiunge: «Manca troppo a fine serata».'),
  c(20, 'Cupido', 'Le coppie bevono.', { tipo: 'bevonoTutti', chi: 'coppie' }),
  c(21, 'Scambio di Posto', 'Scambiati di posto al tavolo con chi ha più alcol nel bicchiere.', { tipo: 'scambiaPosto' }),
  c(22, 'Gli ultimi saranno i primi', 'Scambia la tua pedina con il primo e fai quello che dice la nuova casella. Se sei il primo, scambiati con l’ultimo.', { tipo: 'scambiaPedina', con: 'primo' }),
  c(23, 'La Sfiga Dispari', 'Tira il dado, se esce dispari bevi.', { tipo: 'dadoBevi', se: 'dispari' }),
  c(24, 'Barbie', 'I biondi bevono.', { tipo: 'bevonoTutti', chi: 'biondi' }),
  c(25, 'Un giro astemio!', 'Non bevi fino al tuo prossimo turno.', { tipo: 'astemio' }),
  c(26, 'La Maledizione dei Pari', 'Tira il dado, se esce pari bevi.', { tipo: 'dadoBevi', se: 'pari' }),
  c(27, 'La cozza', 'Scegli un giocatore; per 3 giri bevi quando tocca a te e ogni volta che lui beve.', { tipo: 'cozza', turni: 3 }),
  c(28, 'Fuoco Amico a Sinistra', 'Beve il giocatore alla tua sinistra.', { tipo: 'vicino', lato: 'sinistra' }),
  c(29, 'Elezioni', 'Il più votato beve.', { tipo: 'selezione', motivo: 'votato' }),
  c(30, 'Cambio giro', 'Si inverte l’ordine dei turni.', { tipo: 'cambioGiro' }),
  c(31, 'Giro Losco', 'Tutti lanciano un dado; scambia il tuo drink con chi fa il numero più basso.', { tipo: 'dadoPiuBasso', sfida: 'scambioDrink' }),
  c(32, 'Body Shot', 'Lecca sale/zucchero dal collo del giocatore alla tua destra e bevi un sorso.', { tipo: 'bodyShot' }),
  c(33, 'Rispetto per gli Anziani', 'Beve il più grande.', { tipo: 'bevonoTutti', chi: 'piuGrande' }),
  c(34, 'L’Invidia del Primo', 'Beve il più vicino alla fine.', { tipo: 'bevonoTutti', chi: 'piuVicinoAllaFine' }),
  c(35, 'Il Gambero Ubriaco', 'Torna indietro di 3 caselle.', { tipo: 'muovi', di: -3 }),
  c(36, 'Il Malavitoso', 'Beve chi ha tatuaggi o piercing.', { tipo: 'bevonoTutti', chi: 'tatuati' }),
  c(37, 'Sei salvo!', 'Nessun effetto: per questa volta.', { tipo: 'nessuno' }),
  c(38, 'I Concepiti in Spiaggia', 'Beve chi è nato tra gennaio e giugno.', { tipo: 'bevonoTutti', chi: 'natiGennaioGiugno' }),
  c(39, 'Salto in lungo', 'Avanza di 2 caselle.', { tipo: 'muovi', di: 2 }),
  c(40, 'Traguardo rubato', 'Scambia la tua pedina con l’ultimo e fai quello che dice la nuova casella. Se sei l’ultimo, scambiati con il primo.', { tipo: 'scambiaPedina', con: 'ultimo' }),
  c(41, 'Belen', 'Bevi dal piede del giocatore che fa il numero più basso con il dado.', { tipo: 'dadoPiuBasso', sfida: 'piede' }),
  c(42, 'Prigione', 'Salta un turno.', { tipo: 'prigione' }),
  c(43, 'Testa o Fegato', 'Lancia una moneta, se esce testa bevi.', { tipo: 'moneta' }),
  c(44, 'Sguardo di Ghiaccio', 'Beve chi ha gli occhi chiari.', { tipo: 'bevonoTutti', chi: 'occhiChiari' }),
  c(45, 'Sasso, Carta, Forbice', 'Sfida il giocatore alla tua destra; chi perde beve 2 sorsi.', { tipo: 'morraCinese', sorsi: 2 }),
  c(46, 'Gli Estremi si Incontrano', 'Bevono il più alto e il più basso.', { tipo: 'bevonoTutti', chi: 'estremiAltezza' }),
  c(47, 'Roulette Russa Alcolica', 'Riempite tanti bicchierini quanti sono i giocatori, tutti con acqua tranne uno con vodka, e bevetene uno a testa.', { tipo: 'roulette' },
    'L’immagine dice «bevetene uno a turno» invece di «uno a testa».'),
  c(48, 'Lo Stacanovista', 'Bevono i lavoratori.', { tipo: 'bevonoTutti', chi: 'lavoratori' }),
  c(49, 'Buon Viaggio', 'Vai alla casella 39.', { tipo: 'muovi', a: 39 }),
  c(50, 'Sguardo Tenebroso', 'Beve chi ha gli occhi scuri.', { tipo: 'bevonoTutti', chi: 'occhiScuri' }),
  c(51, 'Test dell’Equilibrio', 'Se sei ancora stabile, bevi.', { tipo: 'equilibrio' }),
  c(52, 'Lo studente', 'Beve chi studia ancora.', { tipo: 'bevonoTutti', chi: 'studenti' }),
  c(53, 'Sei un Drago', 'Chi arriva per primo vince e fa bere a tutti il resto del bicchiere. Fine della partita.', { tipo: 'vittoria' }),
];

const nn = (n: number) => String(n).padStart(2, '0');
export const immagine = (n: number) => `${import.meta.env.BASE_URL}caselle/${nn(n)}.webp`;
export const miniatura = (n: number) => `${import.meta.env.BASE_URL}caselle/mini/${nn(n)}.webp`;
