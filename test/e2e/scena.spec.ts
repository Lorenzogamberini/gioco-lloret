import { expect, test, type Page } from '@playwright/test';
import { controllaLayout, dopo, riprendi, salvata, scenaFerma, situazione, toccaCasella } from './aiuti';

const foto = (page: Page, progetto: string, n: string) => page.screenshot({ path: `screenshot/logo-recap/${progetto}-${n}.png` });
const digitale = { dado: 'digitale', dadi: 1 } as const;

test('tabellone, casella da vicino, grafica leggera a mano', async ({ page }, info) => {
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errori.push(m.text()); });
  await riprendi(page, situazione(8, [], digitale), false);
  await scenaFerma(page);
  await controllaLayout(page);
  await foto(page, info.project.name, '40-tabellone');
  await toccaCasella(page, 53);
  await scenaFerma(page);
  await controllaLayout(page);
  await foto(page, info.project.name, '41-casella-vicina');
  await page.locator('.didascalia').click();
  await expect(page.locator('.didascalia')).toBeHidden();
  await page.getByRole('button', { name: /^Turni/ }).click();
  await page.locator('.cassetto').evaluate((d) => Promise.all(d.getAnimations().map((a) => a.finished)));
  await page.getByRole('button', { name: 'Leggera', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Leggera', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await controllaLayout(page);
  await foto(page, info.project.name, '42-cassetto');
  expect(await page.evaluate(() => localStorage.getItem('lloret.grafica'))).toBe('"leggera"');
  await page.getByRole('button', { name: 'Chiudi' }).click();
  await scenaFerma(page);
  await foto(page, info.project.name, '43-leggera');
  expect(errori).toEqual([]);
});

for (const dadi of [1, 2] as const) test(`${dadi} dadi: la faccia in alto e' il numero estratto, poi la pedina parte`, async ({ page }, info) => {
  await riprendi(page, situazione(6, [2, 10, 22, 5, 30, 40], { dado: 'digitale', dadi }), false);
  await scenaFerma(page);
  const numero = page.locator('.avviso.numero').textContent();
  await page.getByRole('button', { name: /^Tira/ }).click();
  await expect(page.locator('.scena')).toHaveAttribute('data-dadi', /\d/, { timeout: 6000 });
  const facce = (await page.locator('.scena').getAttribute('data-dadi'))!.split(',').map(Number);
  expect(await numero).toContain(facce.join(' + '));
  await foto(page, info.project.name, `44-dadi-${dadi}`);
  expect(facce).toHaveLength(dadi);
  const { storia } = await salvata(page);
  expect(storia.length).toBe(1);
  await expect(page.locator('.avviso.numero')).toBeHidden({ timeout: 6000 });
  await page.waitForTimeout(700);
  await foto(page, info.project.name, `45-salto-${dadi}`);
  await page.getByRole('button', { name: 'Salta animazione' }).click({ timeout: 2000 }).catch(() => { /* gia' arrivata */ });
  await expect(page.getByRole('dialog').or(page.getByRole('heading', { name: /Tocca a/ })).first()).toBeVisible();
});

test('20 pedine sulla stessa casella, vista generale e da vicino', async ({ page }, info) => {
  await riprendi(page, situazione(20, Array(20).fill(24), digitale), false);
  await scenaFerma(page);
  await foto(page, info.project.name, '46-venti-generale');
  await toccaCasella(page, 24);
  await scenaFerma(page);
  await foto(page, info.project.name, '47-venti-vicino');
});

test('le 20 pedine da vicino', async ({ page }, info) => {
  await riprendi(page, situazione(20, Array.from({ length: 20 }, (_, i) => 44 + (i % 5)), digitale), false);
  await scenaFerma(page);
  for (const n of [45, 47]) {
    await toccaCasella(page, n); await scenaFerma(page);
    await foto(page, info.project.name, `51-pedine-${n}`);
    await page.locator('.didascalia').click(); await scenaFerma(page);
  }
});

test('moneta e dado 3D dentro la carta', async ({ page }, info) => {
  await riprendi(page, dopo(situazione(4, [42], digitale), { tipo: 'tira', valori: [1] }), false);
  await page.getByRole('button', { name: /moneta/i }).click();
  await expect(page.locator('.lancio')).toHaveAttribute('data-esito', /testa|croce/, { timeout: 6000 });
  const f = (await salvata(page)).fase as { moneta?: string };
  expect(await page.locator('.lancio').getAttribute('data-esito')).toBe(f.moneta);
  await controllaLayout(page);
  await foto(page, info.project.name, '48-moneta');
});

test('dado 3D della casella 23', async ({ page }, info) => {
  await riprendi(page, dopo(situazione(4, [22], digitale), { tipo: 'tira', valori: [1] }), false);
  await page.getByRole('dialog').getByRole('button', { name: /dado/i }).click();
  await expect(page.locator('.lancio')).toHaveAttribute('data-esito', /[1-6]/, { timeout: 6000 });
  const f = (await salvata(page)).fase as { dado?: number };
  expect(await page.locator('.lancio').getAttribute('data-esito')).toBe(String(f.dado));
  await foto(page, info.project.name, '49-dado-23');
});

test('senza WebGL si gioca lo stesso sul tabellone 2D', async ({ page }, info) => {
  await page.addInitScript(() => {
    const vero = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, t: string, ...r: unknown[]) { return t.startsWith('webgl') ? null : (vero as Function).call(this, t, ...r); } as typeof vero;
  });
  await riprendi(page, situazione(4, [], digitale));
  await expect(page.locator('.tabellone')).toBeVisible();
  await controllaLayout(page);
  await foto(page, info.project.name, '50-senza-3d');
  await page.getByRole('button', { name: 'Tira il dado' }).click();
  await expect(page.getByRole('dialog').or(page.getByRole('button', { name: /Avanti|Tira/ })).first()).toBeVisible();
});

test('se la scena va a scatti passa da sola alla grafica leggera', async ({ page }) => {
  await page.addInitScript(() => {
    const vero = requestAnimationFrame;
    let finto = 0;
    window.requestAnimationFrame = (f) => vero(() => { finto += 60; f(finto); });
  });
  await riprendi(page, situazione(4, [], digitale), false);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('lloret.lento')), { timeout: 15_000 }).toBe('true');
  await scenaFerma(page);
  await page.getByRole('button', { name: /^Turni/ }).click();
  await expect(page.getByText('Grafica (ora leggera)')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Auto', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('se il telefono chiude il 3D la scena riparte e la partita resta', async ({ page }) => {
  await riprendi(page, situazione(4, [7, 9], digitale), false);
  await scenaFerma(page);
  await page.locator('.scena').evaluate((c: HTMLCanvasElement) => { c.dataset.vecchia = 'si'; c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext(); });
  await expect(page.locator('.scena')).not.toHaveAttribute('data-vecchia', 'si');
  await scenaFerma(page);
  await expect(page.locator('.scena')).toHaveAttribute('aria-label', /Marco alla 7, Giulia alla 9/);
});
