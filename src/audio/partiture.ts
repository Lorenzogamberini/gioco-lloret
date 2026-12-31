/** Suoni generati nel codice: nessun file da scaricare. Senza dipendenze, cosi' si provano da soli. */
export type Suono = 'dado' | 'passo' | 'avviso' | 'carta' | 'scambio' | 'moneta' | 'brindisi' | 'prigione' | 'libera' | 'vittoria' | 'cozza' | 'astemio' | 'cambio';

/** Scrive un suono a partire dall'istante `t`; `n` cambia l'altezza dei passi. */
export function componi(c: BaseAudioContext, out: AudioNode, nome: Suono, t: number, n = 0): void {
  /** Una nota con attacco rapido e coda. */
  const nota = (freq: number, da: number, dura: number, vol: number, forma: OscillatorType = 'sine', finale = freq) => {
    const o = c.createOscillator(), g = c.createGain(), i = t + da;
    o.type = forma; o.frequency.setValueAtTime(freq, i); o.frequency.exponentialRampToValueAtTime(finale, i + dura);
    g.gain.setValueAtTime(0.0001, i); g.gain.exponentialRampToValueAtTime(vol, i + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, i + dura);
    o.connect(g).connect(out); o.start(i); o.stop(i + dura + 0.02);
  };
  /** Un colpo di rumore filtrato. */
  const colpo = (da: number, dura: number, vol: number, tono: number, stretto = 1, finale = tono) => {
    const b = c.createBuffer(1, Math.ceil(c.sampleRate * dura), c.sampleRate), d = b.getChannelData(0);
    for (let k = 0; k < d.length; k++) d[k] = (Math.random() * 2 - 1) * (1 - k / d.length) ** 2;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), i = t + da;
    s.buffer = b; f.type = 'bandpass'; f.Q.value = stretto; f.frequency.setValueAtTime(tono, i); f.frequency.exponentialRampToValueAtTime(finale, i + dura);
    g.gain.value = vol; s.connect(f).connect(g).connect(out); s.start(i);
  };
  /** Vetro o metallo: armoniche non intere che si spengono a velocita' diverse. */
  const tintinna = (freq: number, da: number, dura: number, vol: number) =>
    [1, 2.76, 5.4].forEach((k, i) => nota(freq * k, da, dura / (1 + i * 0.7), vol / (1 + i * 1.6)));

  switch (nome) {
    // i colpi cadono quando il dado disegnato tocca il tavolo
    case 'dado': [[0, 0.35], [0.59, 0.9], [1, 0.6], [1.25, 0.35]].forEach(([da, v]) => { colpo(da, 0.09, v * 1.5, 1500, 1.2); nota(210, da, 0.09, v * 0.4, 'triangle', 110); }); break;
    case 'passo': nota(330 * 2 ** ((n % 13) / 12), 0, 0.13, 0.3, 'triangle', 480 * 2 ** ((n % 13) / 12)); break;
    case 'avviso': nota(520, 0, 0.16, 0.28, 'triangle'); nota(780, 0.13, 0.26, 0.28, 'triangle'); break;
    case 'carta': colpo(0, 0.2, 0.5, 700, 0.8, 2800); nota(660, 0.08, 0.3, 0.16, 'triangle'); break;
    case 'scambio': colpo(0, 0.6, 0.9, 400, 1.5, 2400); nota(300, 0, 0.5, 0.18, 'sine', 900); nota(900, 0.45, 0.5, 0.18, 'sine', 300); break;
    case 'moneta': tintinna(2100, 0, 0.5, 0.2); for (let k = 0; k < 9; k++) nota(2600 + (k % 2) * 300, 0.12 + k * 0.12, 0.07, 0.05); tintinna(1700, 1.31, 0.45, 0.25); break;
    case 'brindisi':
      tintinna(1480, 0.5, 0.9, 0.3); tintinna(1870, 0.52, 0.8, 0.22); colpo(0.5, 0.05, 0.6, 4200, 1); tintinna(1660, 0.86, 0.7, 0.16);
      [1.15, 1.33, 1.51].forEach((da) => nota(170, da, 0.12, 0.35, 'sine', 330)); break;
    case 'prigione':
      nota(900, 0, 0.42, 0.14, 'sine', 160); colpo(0.42, 0.3, 1.3, 320, 0.8, 120); tintinna(240, 0.42, 0.9, 0.3); tintinna(410, 0.44, 0.7, 0.16);
      nota(196, 0.95, 0.24, 0.22, 'triangle'); nota(185, 1.17, 0.5, 0.22, 'triangle', 170); break;
    case 'libera': [0, 0.12, 0.24].forEach((da) => tintinna(520, da, 0.16, 0.16)); colpo(0.9, 0.35, 0.5, 300, 1, 1600); nota(392, 0.95, 0.3, 0.2, 'triangle', 660); break;
    case 'cozza':
      nota(150, 0, 0.5, 0.12, 'sawtooth', 250); colpo(0.64, 0.09, 1.5, 900, 1, 400); nota(150, 0.64, 0.2, 0.5, 'triangle', 75);
      nota(300, 1.38, 0.14, 0.3, 'sine', 640); break;
    case 'astemio':
      [523, 659, 784].forEach((f, i) => nota(f, i * 0.07, 0.22, 0.14)); [0, 1, 2, 3, 4, 5].forEach((k) => nota(420 + (k % 3) * 130, 0.78 + k * 0.1, 0.09, 0.24, 'sine', 880 + (k % 2) * 200));
      nota(1047, 1.45, 0.4, 0.16); break;
    case 'cambio': colpo(0, 0.55, 0.8, 1800, 1.4, 350); colpo(0.7, 0.8, 0.9, 350, 1.4, 2400); [392, 523, 659].forEach((f, i) => nota(f, 0.95 + i * 0.13, 0.28, 0.2, 'triangle')); break;
    case 'vittoria':
      ([[523, 0, 0.16], [523, 0.17, 0.16], [523, 0.34, 0.16], [784, 0.51, 0.5], [659, 1.02, 0.17], [784, 1.2, 0.17], [1047, 1.38, 1.3]] as const).forEach(([f, da, d]) => { nota(f, da, d + 0.12, 0.2, 'sawtooth'); nota(f / 2, da, d + 0.12, 0.2, 'triangle'); });
      [659, 784].forEach((f) => nota(f, 1.38, 1.4, 0.09, 'sawtooth')); [0.51, 1.38, 1.7, 2.02].forEach((da) => colpo(da, 0.5, 0.45, 5200, 0.6)); break;
  }
}
