import { archivio } from '../archivio';

export type Grafica = 'auto' | 'leggera' | 'completa';

/** Segnali di un dispositivo poco potente, dove il browser li dichiara. */
function pocoPotente(): boolean {
  const n = navigator as Navigator & { deviceMemory?: number };
  return (n.deviceMemory !== undefined && n.deviceMemory <= 3) || (n.hardwareConcurrency ?? 8) <= 3;
}

/** "auto" parte dalla potenza dichiarata e si corregge se la scena si e' gia' rivelata lenta. */
export const leggera = (g: Grafica) => g === 'leggera' || (g === 'auto' && (archivio.lento() || pocoPotente()));

export function webgl(): boolean {
  try { const c = document.createElement('canvas').getContext('webgl2'); c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c; } catch { return false; }
}
