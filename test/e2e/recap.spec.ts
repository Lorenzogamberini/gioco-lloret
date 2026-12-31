import { expect, test, type Page } from '@playwright/test';
import type { Conto, Stato } from '../../src/motore/tipi';
import { controllaLayout, dopo, riprendi, salvata, scenaFerma, situazione } from './aiuti';

const foto = (page: Page, progetto: string, n: string) => page.screenshot({ path: `screenshot/logo-recap/${progetto}-${n}.png` });
const digitale = { dado: 'digitale', dadi: 1 } as const;

/** Un conto plausibile e pieno, per vedere la schermata al suo peggio. */
function contoPieno(s: Stato): Conto {
  const c: Conto = { sorsi: {}, fatti: {}, speciali: {}, specialiFatti: {} };
  s.posti.forEach((a, i) => {
    c.fatti[a] = {};
    s.posti.forEach((b, k) => { if (a !== b && (i * 3 + k) % 4) { const n = 1 + ((i * 5 + k * 3) % 7); c.fatti[a][b] = n; c.sorsi[b] = (c.sorsi[b] ?? 0) + n; } });
    c.speciali[a] = { waterfall: 2, bicchiere: 1 }; c.specialiFatti[a] = { waterfall: 12, vodka: 1 };
  });
  return c;
}

for (const n of [2, 20]) test(`recap a fine partita in ${n}`, async ({ page }, info) => {
  const s = situazione(n, [50]);
  await riprendi(page, dopo({ ...s, conto: contoPieno(s) }, { tipo: 'tira', valori: [3] }));
  await page.getByRole('button', { name: 'Fatto' }).click();
  await controllaLayout(page);
  await page.waitForTimeout(400);
  await foto(page, info.project.name, `70-fine-${n}`);
  await page.getByRole('button', { name: 'Recap bevute' }).click();
  const r = page.getByRole('dialog', { name: 'Recap bevute' });
  await expect(r).toContainText('Ha bevuto di più');
  await expect(r.locator('details')).toHaveCount(n);
  await controllaLayout(page);
  await foto(page, info.project.name, `71-recap-${n}`);
  await r.locator('summary').filter({ hasText: n === 20 ? 'Massimiliano' : 'Marco' }).click();
  await expect(r.locator('details[open]')).toContainText('Ha fatto bere:');
  await controllaLayout(page);
  expect(await r.evaluate((d) => d.scrollWidth - d.clientWidth)).toBe(0);
  await r.locator('details[open]').scrollIntoViewIfNeeded();
  await foto(page, info.project.name, `72-dettaglio-${n}`);
  await r.getByRole('button', { name: 'Chiudi', exact: true }).click();
  // anche uscendo, il recap dell'ultima partita si riapre dall'inizio
  await page.reload();
  await page.getByRole('button', { name: 'Recap ultima partita' }).click();
  await expect(r.locator('details')).toHaveCount(n);
  await r.getByRole('button', { name: 'Chiudi', exact: true }).click();
  await controllaLayout(page);
  await foto(page, info.project.name, `74-inizio-${n}`);
  await page.getByRole('button', { name: 'Nuova partita' }).click();
  await page.getByRole('button', { name: 'Avanti' }).click();
  await page.getByRole('button', { name: 'Inizia la partita' }).click();
  await expect.poll(async () => (await salvata(page)).conto.sorsi).toEqual({});
});

test('recap a meta\' partita, giusto anche dopo Annulla; partita vecchia senza conto', async ({ page }) => {
  const s = dopo(situazione(4, [2], digitale), { tipo: 'tira', valori: [1] });
  const vecchia = JSON.parse(JSON.stringify(s)); delete vecchia.conto; vecchia.storia.forEach((d: Partial<Stato>) => delete d.conto);
  await riprendi(page, vecchia);
  await page.getByRole('dialog').getByRole('button', { name: 'Giulia' }).click();
  await page.getByRole('button', { name: 'Fatto' }).click();
  await page.getByRole('button', { name: /^Turni/ }).click();
  await page.getByRole('button', { name: 'Recap bevute' }).click();
  const r = page.getByRole('dialog', { name: 'Recap bevute' });
  await expect(r).toContainText('Marco su Giulia');
  await expect(r).toContainText('Conta solo le bevute dopo');
  await controllaLayout(page);
  await r.getByRole('button', { name: 'Chiudi', exact: true }).click();
  await page.getByRole('button', { name: 'Chiudi' }).click();
  await page.getByRole('button', { name: 'Annulla tiro' }).click();
  expect((await salvata(page)).conto.sorsi).toEqual({});
});

test('se la grafica o l\'audio vanno in errore la partita continua', async ({ page }, info) => {
  await page.addInitScript(() => {
    const w = window as unknown as { guasto: boolean };
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced'] as const) {
      const vero = WebGL2RenderingContext.prototype[n] as (...a: unknown[]) => void;
      (WebGL2RenderingContext.prototype as unknown as Record<string, unknown>)[n] = function (this: unknown, ...a: unknown[]) { if (w.guasto) throw new Error('guasto grafico'); return vero.apply(this, a); };
    }
    const osc = BaseAudioContext.prototype.createOscillator;
    BaseAudioContext.prototype.createOscillator = function (this: BaseAudioContext) { if (w.guasto) throw new Error('guasto audio'); return osc.call(this); };
  });
  await riprendi(page, dopo(situazione(6, [1], digitale), { tipo: 'tira', valori: [1] }), false);
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.evaluate(() => { (window as unknown as { guasto: boolean }).guasto = true; });
  await page.getByRole('button', { name: 'Fatto' }).click();
  await expect(page.locator('.tabellone')).toBeVisible();
  await expect(page.getByRole('heading', { name: /Tocca a/ })).toContainText('Giulia');
  await controllaLayout(page);
  await foto(page, info.project.name, '73-guasto-2d');
  await page.getByRole('button', { name: /^Tira/ }).click();
  await expect(page.getByRole('dialog').or(page.getByRole('heading', { name: /Tocca a/ })).or(page.getByRole('button', { name: 'Avanti' })).first()).toBeVisible({ timeout: 15_000 });
  expect((await salvata(page)).storia.length).toBe(2);
});

test('animazione normale dopo il recap a meta\' partita', async ({ page }) => {
  await riprendi(page, situazione(4, [], digitale), false);
  await scenaFerma(page);
  await page.getByRole('button', { name: /^Turni/ }).click();
  await page.getByRole('button', { name: 'Recap bevute' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Recap bevute' })).toBeHidden();
  await page.getByRole('button', { name: 'Chiudi' }).click();
  await expect(page.getByRole('button', { name: /^Tira/ })).toBeVisible();
});
