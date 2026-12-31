/** Un numero intero da 1 a `facce`, equiprobabile. */
export function tiraDado(facce = 6): number {
  const limite = 256 - (256 % facce), b = new Uint8Array(1);
  do crypto.getRandomValues(b); while (b[0] >= limite);
  return 1 + (b[0] % facce);
}
