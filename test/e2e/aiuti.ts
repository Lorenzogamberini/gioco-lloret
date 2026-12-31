import { expect, type Page } from '@playwright/test';
import type { Stato } from '../../src/motore/tipi';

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
