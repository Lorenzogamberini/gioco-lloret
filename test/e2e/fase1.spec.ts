import { expect, test, type Page } from '@playwright/test';

async function controllaLayout(page: Page) {
  const r = await page.evaluate(() => ({
    eccesso: document.documentElement.scrollWidth - innerWidth,
    piccoli: [...document.querySelectorAll('a,button')].filter((e) => {
      const b = e.getBoundingClientRect();
      return b.width > 0 && (b.height < 44 || b.width < 44);
    }).map((e) => e.textContent),
  }));
  expect(r).toEqual({ eccesso: 0, piccoli: [] });
}

test('pagina iniziale e pagina di controllo', async ({ page }, info) => {
  const errori: string[] = [], esterne: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  page.on('request', (r) => { if (!/^(http:\/\/localhost|data:|blob:)/.test(r.url())) esterne.push(r.url()); });
  await page.goto('');
  await controllaLayout(page);
  await page.waitForLoadState('networkidle');
  await page.screenshot({ path: `screenshot/fase1/${info.project.name}-inizio.png` });
  await page.getByRole('link', { name: 'Controlla le caselle' }).click();
  await expect(page.locator('.controllo li')).toHaveCount(53);
  await controllaLayout(page);
  await expect.poll(() => page.locator('#casella-1 img').evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBe(1024);
  await page.locator('#casella-1 img').evaluate((i: HTMLImageElement) => i.decode());
  await page.screenshot({ path: `screenshot/fase1/${info.project.name}-controllo.png` });
  const ultima = page.locator('#casella-53');
  await ultima.scrollIntoViewIfNeeded();
  await expect.poll(() => ultima.locator('img').evaluate((i: HTMLImageElement) => i.naturalWidth)).toBe(1024);
  await page.screenshot({ path: `screenshot/fase1/${info.project.name}-53.png` });
  await ultima.getByRole('button').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Chiudi' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  expect({ errori, esterne }).toEqual({ errori: [], esterne: [] });
});

test('funziona offline dopo il primo caricamento', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright non simula l’offline con i service worker in WebKit');
  await page.goto('');
  await expect(page.getByText('Pronto: funziona anche senza internet')).toBeVisible({ timeout: 30_000 });
  await context.setOffline(true);
  await page.goto('#controllo');
  await page.reload();
  const rotte = await page.evaluate(async () => {
    const risultati = await Promise.all(Array.from({ length: 53 }, async (_, i) => {
      const n = String(i + 1).padStart(2, '0');
      const r = await Promise.all([fetch(`caselle/${n}.webp`), fetch(`caselle/mini/${n}.webp`)]).catch(() => null);
      return r?.every((x) => x.ok) ? null : n;
    }));
    return risultati.filter(Boolean);
  });
  expect(rotte).toEqual([]);
});
