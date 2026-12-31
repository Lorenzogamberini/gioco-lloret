import { expect, test, type Page } from '@playwright/test';
import { CASELLE } from '../../src/dati/caselle';
import { controllaLayout, dopo, riprendi, salvata, scenaFerma, situazione, toccaCasella } from './aiuti';

const digitale = { dado: 'digitale', dadi: 1 } as const, fisico = { dado: 'fisico', dadi: 1 } as const;
const foto = (page: Page, progetto: string, n: string) => page.screenshot({ path: `screenshot/scenari/${progetto}-${n}.png` });
const errori = (page: Page) => { const l: string[] = []; page.on('pageerror', (e) => l.push(e.message)); return l; };
/** Mette dati nella memoria del telefono e riapre il gioco. */
async function apriCon(page: Page, dati: Record<string, string>) {
  await page.evaluate((d) => { localStorage.clear(); for (const [k, v] of Object.entries(d)) localStorage.setItem(`lloret.${k}`, v); }, dati);
  await page.reload();
}

for (const [nome, n, o] of [['20 dado digitale', 20, digitale], ['2 dado vero', 2, fisico]] as const) test(`tutte le caselle, ${nome}: carta intera, pulsanti raggiungibili, si va avanti`, async ({ page }) => {
  test.setTimeout(120_000);
  const rotti = errori(page), brutte: string[] = [];
  await page.goto('');
  for (let c = 2; c <= 53; c++) {
    const s = dopo(situazione(n, [c - 1], o, {}, c % 2 === 0), { tipo: 'tira', valori: [1] });
    await apriCon(page, { partita: JSON.stringify(s), veloce: 'true' });
    await page.getByRole('button', { name: /Riprendi partita/ }).click();
    await expect(page.locator('.carta, .comandi .persone, .comandi .avviso').first()).toBeVisible();
    await controllaLayout(page).catch((e: Error) => brutte.push(`${c}: ${e.message.slice(0, 300)}`));
    // si preme quello che serve finche' il turno passa
    for (let i = 0; i < 12 && (await salvata(page)).turno === 'g0' && (await salvata(page)).fase.tipo !== 'fine'; i++) {
      const fatto = page.locator('.carta > footer .bottone:not(.quieto)');
      if (await fatto.isVisible() && await fatto.isEnabled()) { await fatto.click(); continue; }
      const b = page.locator('.corpo > .bottone, .corpo > .numeri button, .corpo > .scelte button, .corpo .persone button:not([aria-pressed=true]), .comandi .persone button, .comandi .viaggio .bottone').first();
      if (await b.isVisible()) await b.click({ timeout: 3000 }).catch(() => {}); else await page.waitForTimeout(200);
      await page.waitForTimeout(60);
    }
    const d = await salvata(page);
    if (d.turno === 'g0' && d.fase.tipo !== 'fine') brutte.push(`${c} ${CASELLE[c - 1].titolo}: bloccata in ${JSON.stringify(d.fase).slice(0, 160)}`);
  }
  expect({ brutte, rotti }).toEqual({ brutte: [], rotti: [] });
});

const FORMATI = [[320, 568], [360, 560], [412, 915], [430, 932], [568, 320], [667, 375], [932, 430], [768, 1024], [1024, 768], [1440, 900]] as const;
for (const [w, h] of FORMATI) test(`schermo ${w}x${h}: ogni schermata`, async ({ page }, info) => {
  test.skip(!info.project.name.endsWith('verticale'), 'il formato lo decide la prova');
  test.setTimeout(90_000);
  await page.setViewportSize({ width: w, height: h });
  const rotti = errori(page), brutte: string[] = [], vedi = async (n: string) => {
    await controllaLayout(page).catch((e: Error) => brutte.push(`${n}: ${e.message.slice(0, 400)}`)); await foto(page, info.project.name, `${w}x${h}-${n}`);
  };
  await page.goto(''); await vedi('1-inizio');
  await page.getByRole('button', { name: 'Nuova partita' }).click(); await vedi('2-giocatori');
  await page.getByRole('button', { name: /^Profilo/ }).first().click(); await vedi('3-profilo');
  await page.getByRole('button', { name: 'Lista giocatori' }).click();
  await page.getByRole('button', { name: 'Avanti' }).click(); await vedi('4-dado');
  const s = situazione(20, [12], digitale, { cozze: [{ chi: 'g2', bersaglio: 'g5', fatti: 1 }], prigione: ['g3'] });
  for (const [n, stato] of [['5-turno', s], ['6-carta', dopo(s, { tipo: 'tira', valori: [1] })], ['7-numeri', situazione(6, [], { dado: 'fisico', dadi: 2 })], ['9-fine', dopo(situazione(6, [50]), { tipo: 'tira', valori: [3] }, { tipo: 'fatto' })]] as const) {
    await apriCon(page, { partita: JSON.stringify({ ...stato }), veloce: 'true' });
    if (n === '9-fine') { await page.getByRole('button', { name: 'Recap ultima partita' }).click(); await vedi('9-recap'); continue; }
    await page.getByRole('button', { name: /Riprendi partita/ }).click();
    if (n === '6-carta') await page.waitForTimeout(500); else await scenaFerma(page);
    await vedi(n);
    if (n === '5-turno') { await page.getByRole('button', { name: /^Turni/ }).click(); await page.waitForTimeout(300); await vedi('8-cassetto'); }
  }
  await apriCon(page, { partita: JSON.stringify(dopo(situazione(6, [50]), { tipo: 'tira', valori: [3] })), veloce: 'true' });
  await page.getByRole('button', { name: /Riprendi partita/ }).click();
  await page.getByRole('button', { name: 'Fatto' }).click(); await page.waitForTimeout(400); await vedi('9-vittoria');
  expect({ brutte, rotti }).toEqual({ brutte: [], rotti: [] });
});

test('dati rovinati nel telefono: mai una pagina bianca', async ({ page }) => {
  test.setTimeout(90_000);
  const s = situazione(4, [], digitale), t = JSON.stringify(s), brutti: string[] = [];
  const casi: Record<string, Record<string, string>> = {
    tagliata: { partita: t.slice(0, 300) }, numero: { partita: '5' }, vuota: { partita: '{}' }, lista: { partita: '[]' },
    faseIgnota: { partita: JSON.stringify({ ...s, fase: { tipo: 'boh' } }) }, faseVuota: { partita: JSON.stringify({ ...s, fase: {} }) },
    turnoIgnoto: { partita: JSON.stringify({ ...s, turno: 'zz' }) }, senzaPosti: { partita: JSON.stringify({ ...s, posti: undefined }) },
    fuoriTabellone: { partita: JSON.stringify({ ...s, posizioni: { ...s.posizioni, g1: 99 } }) }, senzaCozze: { partita: JSON.stringify({ ...s, cozze: null }) },
    cartaImpossibile: { partita: JSON.stringify({ ...s, fase: { tipo: 'carta', casella: 80, bevono: [], esclusi: [], daVerificare: [] } }) },
    bozzaRotta: { bozza: '{"giocatori":5}' }, bozzaVuota: { bozza: '{"giocatori":[]}' }, bozzaStrana: { bozza: '{"giocatori":[{"id":"a"},{"id":"b"}]}' }, gruppiRotti: { gruppi: '{"a":1}' }, gruppoVuoto: { gruppi: '[null,{"nome":"X"}]' }, graficaIgnota: { partita: t, grafica: '"boh"' },
  };
  await page.goto('');
  for (const [nome, dati] of Object.entries(casi)) {
    await apriCon(page, dati);
    const nuova = page.getByRole('button', { name: 'Nuova partita' });
    if (!await nuova.isVisible({ timeout: 1 }).catch(() => false)) await nuova.waitFor({ timeout: 2500 }).catch(() => {});
    if (!await nuova.isVisible()) { brutti.push(`${nome}: inizio bianco`); continue; }
    const ripresa = page.getByRole('button', { name: /Riprendi partita/ });
    if (await ripresa.isVisible()) {
      await ripresa.click(); await page.waitForTimeout(500);
      if (!(await page.locator('body').innerText()).trim()) { brutti.push(`${nome}: partita bianca`); await page.reload(); }
      else if (nome !== 'graficaIgnota') brutti.push(`${nome}: partita rotta offerta da riprendere`);
    } else { await nuova.click(); await page.waitForTimeout(150); if (!await page.getByRole('heading', { name: 'Chi gioca?' }).isVisible()) brutti.push(`${nome}: configurazione bianca`); }
  }
  expect(brutti).toEqual([]);
});

test('doppio tocco: non salta l\'animazione e non tira per il prossimo', async ({ page }) => {
  await riprendi(page, dopo(situazione(4, [1], digitale), { tipo: 'tira', valori: [1] }));
  await page.waitForTimeout(400);
  const doppio = (sel: string) => page.evaluate(async (x) => { const b = document.querySelector<HTMLElement>(x)!.getBoundingClientRect(), px = b.x + b.width / 2, py = b.y + b.height / 2, tocca = () => (document.elementFromPoint(px, py) as HTMLElement | null)?.click(); tocca(); await new Promise((r) => setTimeout(r, 140)); tocca(); }, sel);
  await doppio('.carta > footer .bottone:not(.quieto)');
  await page.waitForTimeout(500);
  const s = await salvata(page);
  expect([s.turno, s.fase.tipo, s.storia.length]).toEqual(['g1', 'tiro', 1]);
  await page.evaluate(() => localStorage.setItem('lloret.veloce', 'false'));
  await doppio('.tira');
  await page.waitForTimeout(300);
  await expect(page.getByRole('button', { name: 'Salta animazione' })).toBeVisible();
});

test('tasto indietro: dalla partita all\'inizio, senza perdere nulla', async ({ page }) => {
  await riprendi(page, situazione(4, [], digitale));
  await expect(page.getByRole('button', { name: /^Tira/ })).toBeVisible();
  await page.goBack({ timeout: 4000 }).catch(() => {});
  await expect(page.getByRole('button', { name: /Riprendi partita/ })).toBeVisible();
  await page.getByRole('button', { name: /Riprendi partita/ }).click();
  await expect(page.getByRole('button', { name: /^Tira/ })).toBeVisible();
  await page.getByRole('button', { name: /^Turni/ }).click();
  await page.getByRole('button', { name: /^Esci/ }).click();
  await page.getByRole('link', { name: 'Le 53 caselle' }).click();
  await expect(page.getByRole('heading', { name: 'Le 53 caselle' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('button', { name: 'Nuova partita' })).toBeVisible();
});

test('il 3D interrotto tante volte in una serata torna sempre', async ({ page }) => {
  test.setTimeout(90_000);
  await page.clock.install();
  await riprendi(page, situazione(4, [], digitale));
  for (let i = 0; i < 6; i++) {
    await expect(page.locator('.scena')).toHaveAttribute('data-pronta', 'si', { timeout: 15_000 });
    await page.evaluate(() => (document.querySelector('.scena') as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
    await page.clock.fastForward(120_000);
    await page.waitForTimeout(300);
  }
  await expect(page.locator('.scena')).toHaveAttribute('data-pronta', 'si', { timeout: 15_000 });
});

test('rotazione in ogni momento, memoria piena, nomi difficili', async ({ page }) => {
  const rotti = errori(page), v = page.viewportSize()!;
  const s = situazione(6, [2], digitale); s.giocatori = s.giocatori.map((g, i) => ({ ...g, nome: ['<b>Ciao</b>', 'WWWWWWWWWWWWWW', '🍺🍺🍺🍺🍺🍺🍺', 'مرحبا', 'Zoë-Ann O’Neil', 'l'][i] }));
  await riprendi(page, s, false);
  const gira = async () => { const a = page.viewportSize()!; await page.setViewportSize({ width: a.height, height: a.width }); await page.waitForTimeout(250); await controllaLayout(page); };
  await gira();
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('piena', 'QuotaExceededError'); }; });
  await page.getByRole('button', { name: /^Tira/ }).click(); await page.waitForTimeout(700); await gira();
  await page.getByRole('button', { name: 'Salta animazione' }).click({ timeout: 3000 }).catch(() => {});
  await page.waitForTimeout(500); await gira(); await gira();
  expect(rotti).toEqual([]); expect(page.viewportSize()).toEqual(v);
});

test('salvataggio offline: se un file non arriva ci riprova da solo', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit' || !!process.env.SITO, 'guasto provocato solo in Chrome in locale');
  test.setTimeout(90_000);
  let guasti = 0;
  await context.route('**/caselle/40.webp*', (r) => (guasti++ < 1 ? r.abort() : r.continue()));
  await page.goto('');
  await expect(page.getByText('Pronto: funziona anche senza internet')).toBeVisible({ timeout: 60_000 });
  expect(guasti).toBeGreaterThan(1);
});

test('tocchi a caso per 25 secondi: nessun errore, mai bloccati', async ({ page }) => {
  test.setTimeout(80_000);
  const rotti = errori(page);
  await riprendi(page, situazione(7, [], digitale), false);
  const r = await page.evaluate(async () => {
    const fine = performance.now() + 25_000; let n = 0;
    while (performance.now() < fine) {
      const p = document.elementFromPoint(Math.random() * innerWidth, Math.random() * innerHeight) as HTMLElement | null;
      if (p && !/Cancella|Elimina/.test(p.textContent!.slice(0, 40))) { (p.closest('button, a, canvas, summary, input') as HTMLElement | null)?.click(); n++; }
      await new Promise((ok) => setTimeout(ok, 15));
    }
    return { n, testo: document.body.innerText.trim().length };
  });
  expect(rotti).toEqual([]); expect(r.testo).toBeGreaterThan(10);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Nuova partita' }).or(page.getByRole('link', { name: 'Indietro' })).first()).toBeVisible();
});

for (const [w, h] of [...FORMATI, [360, 640], [390, 844], [844, 390], [600, 600]] as const) test(`tabellone ${w}x${h}: gli angoli si vedono e si toccano`, async ({ page }, info) => {
  test.skip(!info.project.name.endsWith('verticale'), 'il formato lo decide la prova');
  test.setTimeout(60_000);
  await page.setViewportSize({ width: w, height: h });
  await riprendi(page, situazione(4, [1, 7, 14, 20], digitale), false);
  for (const n of [1, 7, 14, 20, 53]) {
    await scenaFerma(page);
    await toccaCasella(page, n);
    await page.locator('.didascalia').click();
    await expect(page.locator('.didascalia')).toHaveCount(0);
  }
});
