import { useEffect, useRef } from 'react';

const TINTE = ['#ffc233', '#ff7a45', '#5fe3b5', '#ff4f8b', '#3fa9ff', '#fff6e4', '#c77dff'];

/** Coriandoli sopra a tutto; ogni nuova `raffica` ne lancia altri. Non intercettano i tocchi e si fermano da soli. */
export function Coriandoli({ raffica, leggera }: { raffica: number; leggera: boolean }) {
  const tela = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const t = tela.current!, c = t.getContext('2d');
    if (!c || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const k = Math.min(devicePixelRatio, leggera ? 1 : 1.5);
    let L = 0, A = 0, raf = 0, prima = 0, vita = 0;
    const misura = () => { L = innerWidth; A = innerHeight; t.width = L * k; t.height = A * k; c.setTransform(k, 0, 0, k, 0, 0); };
    misura(); addEventListener('resize', misura);
    const forza = Math.sqrt(A) * 34;
    const pezzi = Array.from({ length: leggera ? 70 : 170 }, (_, i) => {
      const lato = i % 2 ? 1 : -1, a = 0.95 + Math.random() * 0.5, v = forza * (0.55 + Math.random() * 0.6);
      return { x: lato < 0 ? 0 : L, y: A * 0.75, vx: -lato * Math.cos(a) * v * 0.9, vy: -Math.sin(a) * v, r: Math.random() * 6, vr: 3 + Math.random() * 8, w: 7 + Math.random() * 7, h: 5 + Math.random() * 9, tinta: TINTE[i % TINTE.length], ritardo: Math.random() * 0.9 + (i % 5 === 0 ? 0.8 : 0) };
    });
    const giro = (ora: number) => {
      const dt = Math.min(0.05, prima ? (ora - prima) / 1000 : 0); prima = ora; vita += dt;
      c.clearRect(0, 0, L, A);
      let vivi = 0;
      for (const p of pezzi) {
        if (vita < p.ritardo) { vivi++; continue; }
        if (p.y > A + 20) continue;
        vivi++;
        p.vx *= 1 - dt * 0.9; p.vy = Math.min(190, p.vy * (1 - dt * 0.6) + 620 * dt);
        p.x += (p.vx + Math.sin(vita * 3 + p.r) * 26) * dt; p.y += p.vy * dt; p.r += p.vr * dt;
        c.save(); c.translate(p.x, p.y); c.rotate(p.r * 0.6); c.scale(1, Math.cos(p.r * 1.7)); c.fillStyle = p.tinta; c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); c.restore();
      }
      if (vivi && vita < 12) raf = requestAnimationFrame(giro); else c.clearRect(0, 0, L, A);
    };
    raf = requestAnimationFrame(giro);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', misura); };
  }, [raffica]);
  return <canvas ref={tela} className="coriandoli" aria-hidden="true" />;
}
