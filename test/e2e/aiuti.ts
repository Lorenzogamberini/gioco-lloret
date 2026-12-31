import * as THREE from 'three';
import { FOV, vistaGenerale } from '../../src/scena/inquadratura';
import { centro } from '../../src/scena/percorso';
import { expect, type Page } from '@playwright/test';
import { applica, nuovaPartita } from '../../src/motore/motore';
import type { Azione, Giocatore, Opzioni, Stato } from '../../src/motore/tipi';

/** Nessuno scorrimento orizzontale, pulsanti da almeno 44 px, nessun testo tagliato dai bordi. */
export async function controllaLayout(page: Page) {
  const r = await page.evaluate(() => ({
    eccesso: document.documentElement.scrollWidth - innerWidth,
    piccoli: [...document.querySelectorAll('a,button,input,select')].filter((e) => {
      const b = e.getBoundingClientRect();
      return b.width > 0 && (b.height < 43.9 || b.width < 43.9);
    }).map((e) => e.textContent || e.getAttribute('aria-label')),
    fuori: [...document.querySelectorAll('button,h1,h2,p,li,input')].filter((e) => {
      const b = e.getBoundingClientRect();
      return b.width > 0 && getComputedStyle(e).visibility !== 'hidden' && (b.left < -1 || b.right > innerWidth + 1);
    }).map((e) => e.textContent?.slice(0, 40)),
  }));
  expect(r).toEqual({ eccesso: 0, piccoli: [], fuori: [] });
}

/** Apre la partita indicata, come se il telefono fosse stato riaperto. */
export async function riprendi(page: Page, stato: Stato, veloce = true) {
  await page.addInitScript(([s, v]) => {
    if (sessionStorage.getItem('iniettata')) return;
    sessionStorage.setItem('iniettata', '1');
    localStorage.setItem('lloret.partita', s); localStorage.setItem('lloret.veloce', v);
  }, [JSON.stringify(stato), String(veloce)]);
  await page.goto('');
  await page.getByRole('button', { name: /Riprendi partita/ }).click();
}
export const salvata = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('lloret.partita')!)) as Promise<Stato>;

const NOMI = ['Marco', 'Giulia', 'Lorenza', 'Alessandro', 'Bea', 'Massimiliano', 'Sofia', 'Teo', 'Francesca', 'Nico', 'Valentina', 'Edo', 'Chiara', 'Jacopo', 'Marta', 'Riccardo', 'Anna', 'Tommaso', 'Ludovica', 'Gio'];
const PEDINE = ['boccale', 'fenicottero', 'squalo', 'palma', 'anguria', 'ciabatta', 'pallone', 'bottiglia', 'cocktail', 'ananas', 'polpo', 'granchio', 'tartaruga', 'occhiali', 'gelato', 'cocco', 'delfino', 'ombrellone', 'salvagente', 'chitarra'];
const COLORI = ['#ff5a5f', '#3fa9ff', '#ffd23f', '#3ddc84', '#c77dff', '#ff8c2b'];

const gruppo = (n: number, completi = true): Giocatore[] => NOMI.slice(0, n).map((nome, i) => ({
  id: `g${i}`, nome, pedina: PEDINE[i], colore: COLORI[i % 6],
  profilo: completi || i % 2 ? { sesso: i % 2 ? 'F' : 'M', nascita: `${1985 + i}-0${1 + (i % 9)}-15`, altezza: 160 + i * 2, occhi: i % 3 ? 'scuri' : 'chiari', biondo: i % 4 === 0, tatuaggi: i % 2 === 0, studente: i % 3 === 0, lavoratore: i % 2 === 1, coppia: 'nessuno' } : {},
}));
export function situazione(n: number, posizioni: number[], o: Opzioni = { dado: 'fisico', dadi: 1 }, extra: Partial<Stato> = {}, completi = true): Stato {
  const s = applica(nuovaPartita(gruppo(n, completi), o), { tipo: 'fatto' }).stato;
  return { ...s, posizioni: Object.fromEntries(s.posti.map((id, i) => [id, posizioni[i] ?? 1 + ((i * 7) % 48)])), ...extra };
}
export const dopo = (s: Stato, ...a: Azione[]) => a.reduce((x, y) => applica(x, y).stato, s);

/** Aspetta che la scena 3D abbia caricato le immagini e sia ferma. */
export async function scenaFerma(page: Page) {
  await expect(page.locator('.scena')).toHaveAttribute('data-pronta', 'si', { timeout: 15_000 });
  await expect(page.locator('.scena')).toHaveAttribute('data-ferma', 'si', { timeout: 15_000 });
}

/** Tocca una casella nella vista generale, calcolando dove si trova sullo schermo. */
export async function toccaCasella(page: Page, n: number) {
  const b = (await page.locator('.spazio').boundingBox())!, v = vistaGenerale(b.width / b.height), cam = new THREE.PerspectiveCamera(FOV, b.width / b.height, 0.1, 200);
  cam.position.copy(v.pos); cam.lookAt(v.mira); cam.updateMatrixWorld();
  const q = new THREE.Vector3(centro(n).x, 0.16, centro(n).z).project(cam);
  await page.mouse.click(b.x + ((q.x + 1) / 2) * b.width, b.y + ((1 - q.y) / 2) * b.height);
  await expect(page.locator('.didascalia b')).toHaveText(String(n));
}
