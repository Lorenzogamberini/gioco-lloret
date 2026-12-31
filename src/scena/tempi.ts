/** Durate in millisecondi, condivise fra chi scandisce gli eventi e chi li disegna. */
export const LANCIO = 1500;
export const LETTURA_DADO = 750;
export const AVVISO = 1500;
export const SCAMBIO = 1100;
export const BRINDISI = 1900;
export const PRIGIONE = 1900;
export const LIBERA = 1500;
export const VITTORIA = 3400;
export const COZZA = 1800;
export const ASTEMIO = 1800;
export const CAMBIO = 1800;
/** Quanto dura un saltello: i percorsi lunghi vanno piu' svelti. */
export const passo = (caselle: number) => Math.max(110, Math.min(340, 3400 / caselle));
