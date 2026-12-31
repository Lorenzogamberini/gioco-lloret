import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { expect, test, type Page } from '@playwright/test';
import { controllaLayout, dopo, riprendi, salvata, scenaFerma, situazione } from './aiuti';

const foto = (page: Page, progetto: string, n: string) => page.screenshot({ path: `screenshot/logo-recap/${progetto}-${n}.png` });
const digitale = { dado: 'digitale', dadi: 1 } as const;
/** Conta le note davvero create dal gioco. */
const contaNote = (page: Page) => page.addInitScript(() => {
  const w = window as unknown as { note: number }; w.note = 0;
  const vero = BaseAudioContext.prototype.createOscillator;
  BaseAudioContext.prototype.createOscillator = function (this: BaseAudioContext) { w.note++; return vero.call(this); };
});
const note = (page: Page) => page.evaluate(() => (window as unknown as { note: number }).note);

test('ogni suono si sente, non distorce e finisce', async ({ page }) => {
  await page.goto('');
  const codice = stripTypeScriptTypes(readFileSync('src/audio/partiture.ts', 'utf8'));
  const r = await page.evaluate(async (js) => {
    const m = await import(URL.createObjectURL(new Blob([js], { type: 'text/javascript' })));
    const esito: Record<string, { picco: number; coda: number }> = {};
    for (const nome of ['dado', 'passo', 'avviso', 'carta', 'scambio', 'moneta', 'brindisi', 'prigione', 'libera', 'vittoria', 'cozza', 'astemio', 'cambio']) {
      const c = new OfflineAudioContext(1, 44100 * 3.5, 44100);
      m.componi(c, c.destination, nome, 0.01, 5);
      const d = (await c.startRendering()).getChannelData(0);
      let picco = 0, coda = 0;
      d.forEach((v, i) => { picco = Math.max(picco, Math.abs(v)); if (i > 44100 * 3.3) coda = Math.max(coda, Math.abs(v)); });
      esito[nome] = { picco: +picco.toFixed(2), coda };
    }
    return esito;
  }, codice);
  console.log(JSON.stringify(r));
  for (const [nome, v] of Object.entries(r)) { expect(v.picco, nome).toBeGreaterThan(0.1); expect(v.picco, nome).toBeLessThan(1.25); expect(v.coda, nome).toBeLessThan(0.002); }
});

test('brindisi, suoni e muto che resta dopo la chiusura', async ({ page }, info) => {
  await contaNote(page);
  await riprendi(page, dopo(situazione(6, [1], digitale), { tipo: 'tira', valori: [1] }), false);
  await page.getByRole('button', { name: 'Fatto' }).click();
  await expect(page.locator('.avviso')).toContainText(/Alla salute|Cin cin/);
  await page.waitForTimeout(720);
  await foto(page, info.project.name, '60-brindisi');
  expect(await note(page)).toBeGreaterThan(5);
  await expect(page.getByRole('heading', { name: /Tocca a/ })).toBeVisible();
  await controllaLayout(page);
  await page.getByRole('button', { name: 'Togli i suoni' }).click();
  const prima = await note(page);
  await page.getByRole('button', { name: /^Tira/ }).click();
  await page.getByRole('button', { name: 'Salta animazione' }).click();
  await page.waitForTimeout(300);
  expect(await note(page)).toBe(prima);
  await page.reload();
  await page.getByRole('button', { name: /Riprendi partita/ }).click();
  await expect(page.getByRole('button', { name: 'Riattiva i suoni' })).toHaveCount(1);
});

test('prigione: gabbia, turno saltato, liberazione', async ({ page }, info) => {
  await riprendi(page, dopo(situazione(2, [41, 5], digitale), { tipo: 'tira', valori: [1] }), false);
  await page.getByRole('button', { name: 'Fatto' }).click();
  await expect(page.locator('.avviso')).toHaveText('Marco finisce in prigione');
  await page.waitForTimeout(1200);
  await foto(page, info.project.name, '61-prigione');
  await expect(page.getByRole('heading', { name: /Tocca a/ })).toContainText('Giulia');
  await scenaFerma(page);
  await foto(page, info.project.name, '62-in-gabbia');
  await page.getByRole('button', { name: /^Tira/ }).click();
  await page.getByRole('button', { name: 'Salta animazione' }).click();
  expect((await salvata(page)).prigione).toEqual(['g0']);
});

for (const [n, testo, secondi] of [[27, 'Marco è la cozza di Giulia', [0.35, 1.0]], [25, 'Solo acqua per Marco', [0.5, 1.0]], [30, 'Si cambia giro!', [0.3, 1.2]]] as const) test(`casella ${n}: scenetta, segno che resta, salta`, async ({ page }, info) => {
  const inizio = dopo(situazione(4, [n - 1, 5, 12, 20], digitale), { tipo: 'tira', valori: [1] });
  const chiudi = async () => { if (n === 27) await page.getByRole('dialog').getByRole('button', { name: 'Giulia' }).click(); await page.getByRole('button', { name: 'Fatto' }).click(); };
  await riprendi(page, inizio, false);
  await chiudi();
  await expect(page.locator('.avviso')).toHaveText(testo);
  const da = Date.now();
  for (const [i, s] of secondi.entries()) { await page.waitForTimeout(Math.max(0, s * 1000 - (Date.now() - da))); await foto(page, info.project.name, `8${n % 10}-${n}-${i}`); }
  await expect(page.getByRole('heading', { name: /Tocca a/ })).toBeVisible();
  await controllaLayout(page);
  await scenaFerma(page);
  await foto(page, info.project.name, `8${n % 10}-${n}-dopo`);
  const s = await salvata(page);
  expect([s.cozze.length, s.astemi.length, s.verso]).toEqual([n === 27 ? 1 : 0, n === 25 ? 1 : 0, n === 30 ? -1 : 1]);
  await page.getByRole('button', { name: 'Annulla tiro' }).click();
  // la stessa scenetta, saltata a meta'
  await page.evaluate(() => sessionStorage.clear());
  await riprendi(page, inizio, false);
  await chiudi();
  await page.getByRole('button', { name: 'Salta animazione' }).click();
  await expect(page.locator('.avviso')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Tira/ })).toBeVisible({ timeout: 1000 });
});

test('vittoria: giro di camera, coriandoli, campione', async ({ page }, info) => {
  await riprendi(page, situazione(6, [50, 40, 30, 20, 10, 5], { dado: 'fisico', dadi: 1 }), false);
  await scenaFerma(page);
  await page.getByRole('button', { name: '3', exact: true }).click();
  await expect(page.locator('.avviso')).toHaveText('Marco ha vinto!', { timeout: 8000 });
  await page.waitForTimeout(1300);
  await foto(page, info.project.name, '63-vittoria');
  await page.getByRole('dialog').getByRole('button', { name: 'Fatto' }).click({ timeout: 8000 });
  await expect(page.getByRole('heading', { name: /è un drago/ })).toBeVisible({ timeout: 6000 });
  await page.waitForTimeout(1000);
  await controllaLayout(page);
  await foto(page, info.project.name, '64-campione');
  await expect(page.getByRole('button', { name: 'Rivincita' })).toBeInViewport({ ratio: 1 });
  await page.getByRole('button', { name: 'Rivincita' }).click();
});

test('partita intera in 20, offline, con animazioni e suoni', async ({ page, context, browserName }, info) => {
  test.skip(!info.project.name.endsWith('verticale'), 'una volta per browser basta');
  test.setTimeout(process.env.SITO ? 260_000 : 170_000);
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' || /context/i.test(m.text())) errori.push(m.text()); });
  await contaNote(page);
  if (browserName === 'chromium') {
    await page.goto('');
    await expect(page.getByText('Pronto: funziona anche senza internet')).toBeVisible({ timeout: process.env.SITO ? 100_000 : 30_000 });
    await context.setOffline(true);
  }
  await riprendi(page, situazione(20, Array(20).fill(30), { dado: 'digitale', dadi: 2 }, {}, false), false);
  const r = await page.evaluate(async () => {
    const pausa = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
    const inizio = performance.now();
    let turni = 0, interi = 0, ultimo = inizio, max = 0, firma = '';
    while (!document.querySelector('.fine')) {
      if (performance.now() - inizio > 140_000) return { turni, interi, blocco: 'tempo scaduto' };
      const zona = document.querySelector('.carta') ?? document.querySelector('.comandi')!;
      if (zona.querySelector('.attesa')) { await pausa(15); continue; }
      const b = [...zona.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')].filter((x) => !/Annulla|Correggi|Turni|Grafica/.test(x.textContent!) && !x.matches('.suoni'));
      const salta = b.find((x) => x.textContent === 'Salta animazione');
      // un'animazione su dodici si guarda fino in fondo
      if (salta) { if (Math.random() < 0.02) { interi++; while (salta.isConnected && performance.now() - inizio < 140_000) await pausa(50); } else { await pausa(20); salta.click(); } }
      else if (b.length) {
        const avanti = b.find((x) => /^(Fatto|Cin cin|Avanti|Tira)/.test(x.textContent!));
        if (avanti && /^Tira i/.test(avanti.textContent!)) turni++;
        (avanti ?? b[Math.floor(Math.random() * b.length)]).click();
      }
      await pausa(12);
      const ora = localStorage.getItem('lloret.partita')!.length + zona.textContent!;
      if (ora !== firma) { firma = ora; ultimo = performance.now(); }
      max = Math.max(max, performance.now() - ultimo);
      if (performance.now() - ultimo > 15_000) return { turni, interi, blocco: zona.textContent };
    }
    return { turni, interi, blocco: null, secondi: Math.round((performance.now() - inizio) / 1000), attesaMassima: Math.round(max) };
  });
  console.log(info.project.name, JSON.stringify(r), 'note', await note(page));
  expect(r.blocco).toBeNull();
  expect(errori).toEqual([]);
  await expect(page.getByRole('heading', { name: /è un drago/ })).toBeVisible();
});
