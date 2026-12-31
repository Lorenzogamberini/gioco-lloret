import { expect, test } from '@playwright/test';
import { applica, nuovaPartita } from '../../src/motore/motore';
import type { Azione, Giocatore, Opzioni, Stato } from '../../src/motore/tipi';
import { controllaLayout, riprendi, salvata } from './aiuti';

const NOMI = ['Marco', 'Giulia', 'Lorenza', 'Alessandro', 'Bea', 'Massimiliano', 'Sofia', 'Teo', 'Francesca', 'Nico', 'Valentina', 'Edo', 'Chiara', 'Jacopo', 'Marta', 'Riccardo', 'Anna', 'Tommaso', 'Ludovica', 'Gio'];
const PEDINE = ['boccale', 'fenicottero', 'squalo', 'palma', 'anguria', 'ciabatta', 'pallone', 'bottiglia', 'cocktail', 'ananas', 'polpo', 'granchio', 'tartaruga', 'occhiali', 'gelato', 'cocco', 'delfino', 'ombrellone', 'salvagente', 'chitarra'];
const COLORI = ['#ff5a5f', '#3fa9ff', '#ffd23f', '#3ddc84', '#c77dff', '#ff8c2b'];

const gruppo = (n: number, completi = true): Giocatore[] => NOMI.slice(0, n).map((nome, i) => ({
  id: `g${i}`, nome, pedina: PEDINE[i], colore: COLORI[i % 6],
  profilo: completi || i % 2 ? { sesso: i % 2 ? 'F' : 'M', nascita: `${1985 + i}-0${1 + (i % 9)}-15`, altezza: 160 + i * 2, occhi: i % 3 ? 'scuri' : 'chiari', biondo: i % 4 === 0, tatuaggi: i % 2 === 0, studente: i % 3 === 0, lavoratore: i % 2 === 1, coppia: 'nessuno' } : {},
}));
function situazione(n: number, posizioni: number[], o: Opzioni = { dado: 'fisico', dadi: 1 }, extra: Partial<Stato> = {}, completi = true): Stato {
  const s = applica(nuovaPartita(gruppo(n, completi), o), { tipo: 'fatto' }).stato;
  return { ...s, posizioni: Object.fromEntries(s.posti.map((id, i) => [id, posizioni[i] ?? 1 + ((i * 7) % 48)])), ...extra };
}
const dopo = (s: Stato, ...a: Azione[]) => a.reduce((x, y) => applica(x, y).stato, s);

test('configurazione: nomi, profilo, coppie, minorenni, gruppo, partita', async ({ page }, info) => {
  const foto = (n: string) => page.screenshot({ path: `screenshot/fase2/${info.project.name}-${n}.png` });
  await page.goto('');
  await controllaLayout(page);
  await foto('01-inizio');
  await page.getByRole('button', { name: 'Nuova partita' }).click();
  await page.getByRole('button', { name: 'Un giocatore in più' }).click();
  await page.getByLabel('Nome del giocatore 1').fill('Marco');
  await page.getByLabel('Nome del giocatore 1').press('Enter');
  await expect(page.getByLabel('Nome del giocatore 2')).toBeFocused();
  await page.getByLabel('Nome del giocatore 2').fill('marco');
  await expect(page.getByRole('alert')).toContainText('due «marco»');
  await expect(page.getByRole('button', { name: 'Avanti' })).toBeDisabled();
  await page.getByLabel('Nome del giocatore 2').fill('Giulia');
  await controllaLayout(page);
  await foto('02-giocatori');

  await page.getByRole('button', { name: 'Profilo di Marco' }).click();
  await page.getByRole('button', { name: 'Ragazzo' }).click();
  await page.getByLabel('Data di nascita').fill('2015-01-01');
  await expect(page.getByRole('alert')).toContainText('non può giocare');
  await page.getByLabel('Data di nascita').fill('1998-03-10');
  await page.getByLabel('Altezza in cm').fill('183');
  await page.getByLabel('In coppia con').selectOption({ label: 'Giulia' });
  await controllaLayout(page);
  await foto('03-profilo');
  await page.getByRole('button', { name: 'Avanti: Giulia' }).click();
  await expect(page.getByLabel('In coppia con').locator('option:checked')).toHaveText('Marco');
  await page.getByRole('button', { name: 'Lista giocatori' }).click();
  await expect(page.getByRole('button', { name: 'Profilo di Marco' })).toContainText('4/9');

  // la bozza sopravvive a una chiusura accidentale
  await page.reload();
  await page.getByRole('button', { name: 'Nuova partita' }).click();
  await expect(page.getByLabel('Nome del giocatore 1')).toHaveValue('Marco');
  await page.getByRole('button', { name: 'Avanti' }).click();
  await page.getByRole('button', { name: /Dado vero/ }).click();
  await page.getByLabel('Salva il gruppo').fill('Vacanza');
  await page.getByRole('button', { name: 'Salva', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('salvato');
  await controllaLayout(page);
  await foto('04-dado');
  await page.getByRole('button', { name: 'Inizia la partita' }).click();
  await expect(page.getByRole('dialog')).toContainText('START');
  await controllaLayout(page);
  await foto('05-start');
  await page.getByRole('button', { name: 'Cin cin!' }).click();
  await expect(page.getByRole('heading', { name: /Tocca a/ })).toContainText('Marco');
  await controllaLayout(page);

  await page.reload();
  await expect(page.getByRole('button', { name: /Riprendi partita/ })).toContainText('Marco');
  await page.getByRole('button', { name: /^Vacanza/ }).click();
  await expect(page.getByLabel('Nome del giocatore 2')).toHaveValue('Giulia');
  await page.getByRole('button', { name: 'Indietro' }).click();
  await page.getByRole('button', { name: 'Cancella i dati' }).click();
  await page.getByRole('button', { name: 'Cancella tutto' }).click();
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('lloret.')))).toEqual([]);
});

test('catena 49 → 39 → 41 con animazioni e avvisi, poi annulla', async ({ page }, info) => {
  await riprendi(page, situazione(6, [43, 10, 22, 5, 30, 51]), false);
  await controllaLayout(page);
  await page.screenshot({ path: `screenshot/fase2/${info.project.name}-06-turno-dado-vero.png` });
  await page.getByRole('button', { name: '6', exact: true }).click();
  await expect(page.getByText('49: vai alla 39')).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.screenshot({ path: `screenshot/fase2/${info.project.name}-07-catena.png` });
  await expect(page.getByText('39: avanza alla 41')).toBeVisible({ timeout: 8000 });
  await expect(page.getByRole('dialog')).toContainText('Belen', { timeout: 8000 });
  await expect(page.getByRole('dialog')).toContainText('49: vai alla 39');
  await page.getByRole('button', { name: 'Annulla tiro' }).last().click();
  await expect(page.getByRole('heading', { name: /Tocca a/ })).toContainText('Marco');
  expect((await salvata(page)).posizioni.g0).toBe(43);
  // "Salta animazione" porta subito alla carta
  await page.getByRole('button', { name: '6', exact: true }).click();
  await page.getByRole('button', { name: 'Salta animazione' }).click();
  await expect(page.getByRole('dialog')).toContainText('Belen', { timeout: 500 });
  expect((await salvata(page)).posizioni.g0).toBe(41);
});

const effetti: Partial<Stato> = { prigione: ['g3'], astemi: ['g4'], cozze: [{ chi: 'g2', bersaglio: 'g0', fatti: 1 }] };
const carte: [string, () => Stato, string][] = [
  ['10-chi-beve', () => dopo(situazione(6, [1], undefined, effetti), { tipo: 'tira', valori: [1] }), 'Lorenza'],
  ['11-venti-bevono', () => dopo(situazione(20, [8]), { tipo: 'tira', valori: [1] }), 'Gio'],
  ['12-da-verificare', () => dopo(situazione(8, [6], undefined, {}, false), { tipo: 'tira', valori: [1] }), 'Da verificare'],
  ['13-selezione-20', () => dopo(situazione(20, [13]), { tipo: 'tira', valori: [1] }), 'Tocca chi beve'],
  ['14-dado-basso', () => dopo(situazione(20, [40], { dado: 'digitale', dadi: 1 }), { tipo: 'tira', valori: [1] }, { tipo: 'tiriSfida', valori: Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`g${i}`, 2 + (i % 5)])) }), 'Pari merito'],
  ['15-cozza-inizio', () => situazione(4, [], undefined, { cozze: [{ chi: 'g0', bersaglio: 'g1', fatti: 1 }], fase: { tipo: 'sorsoCozza', saltati: [], bevono: ['g0'], esclusi: [] } }), 'sei una cozza'],
  ['16-moneta', () => dopo(situazione(4, [42]), { tipo: 'tira', valori: [1] }, { tipo: 'moneta', esito: 'testa' }), 'Testa'],
  ['17-dado-sfida', () => dopo(situazione(4, [22]), { tipo: 'tira', valori: [1] }), 'Sfiga'],
  ['18-morra', () => dopo(situazione(4, [44]), { tipo: 'tira', valori: [1] }), 'Chi ha perso?'],
  ['19-vittoria', () => dopo(situazione(6, [50]), { tipo: 'tira', valori: [3] }), 'ha vinto'],
];
for (const [nome, crea, testo] of carte) test(`carta ${nome}`, async ({ page }, info) => {
  await riprendi(page, crea());
  await expect(page.getByRole('dialog')).toContainText(testo);
  await controllaLayout(page);
  await expect(page.getByRole('button', { name: 'Fatto' })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Salta / acqua' })).toBeInViewport({ ratio: 1 });
  // Chi beve (o la prima scelta da fare) si vede senza scorrere.
  await page.locator('.figura').evaluate((i: HTMLImageElement) => i.decode());
  await expect(page.locator('.bevono li, .persone button, .numeri button, .tiri li').first()).toBeInViewport({ ratio: 0.6 });
  await page.screenshot({ path: `screenshot/fase2/${info.project.name}-${nome}.png` });
});

test('20 pedine sulla stessa casella, 2 dadi veri, cassetto', async ({ page }, info) => {
  await riprendi(page, situazione(20, Array(20).fill(24), { dado: 'fisico', dadi: 2 }, effetti));
  await controllaLayout(page);
  await expect(page.getByRole('button', { name: '12', exact: true })).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: `screenshot/fase2/${info.project.name}-20-venti-pedine.png` });
  await page.getByRole('button', { name: /^Turni/ }).click();
  await page.locator('.cassetto').evaluate((d) => Promise.all(d.getAnimations().map((a) => a.finished)));
  await controllaLayout(page);
  await page.screenshot({ path: `screenshot/fase2/${info.project.name}-21-cassetto.png` });
  await page.getByRole('button', { name: /Togli: .*prigione/ }).click();
  expect((await salvata(page)).prigione).toEqual([]);
  await page.getByRole('button', { name: 'Chiudi' }).click();
});

test('correzione a mano e parità nella 22', async ({ page }, info) => {
  await riprendi(page, situazione(4, [21, 30, 30, 2]));
  await page.getByRole('button', { name: '1', exact: true }).click();
  await expect(page.getByText('Con chi si scambia Marco?')).toBeVisible();
  await controllaLayout(page);
  await page.screenshot({ path: `screenshot/fase2/${info.project.name}-22-parita.png` });
  await page.getByRole('button', { name: 'Lorenza' }).click();
  await expect(page.getByRole('dialog')).toContainText('Cambio giro');
  await page.getByRole('button', { name: 'Correggi chi beve' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Giulia' }).click();
  await page.getByRole('button', { name: 'Chiudi correzioni' }).click();
  await expect(page.locator('.bevono')).toContainText('Giulia');
  await page.getByRole('button', { name: 'Fatto' }).click();
  await expect(page.getByRole('heading', { name: /Tocca a/ })).toContainText('Alessandro');
});

for (const [n, dado, dadi] of [[20, 'digitale', 1], [2, 'fisico', 2]] as const) test(`partita intera in ${n}, dado ${dado}, ${dadi} dadi`, async ({ page }, info) => {
  test.setTimeout(90_000);
  const errori: string[] = [];
  page.on('pageerror', (e) => errori.push(e.message));
  await riprendi(page, situazione(n, Array(n).fill(1), { dado, dadi }, {}, false));
  // Gioca premendo i pulsanti veri; ogni tanto annulla, salta o corregge.
  const r = await page.evaluate(async () => {
    const pausa = () => new Promise((ok) => setTimeout(ok, 0));
    const caso = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)];
    let tocchi = 0, fermo = 0, prima = '', eccesso = 0;
    while (!document.querySelector('.fine')) {
      if (++tocchi > 30000) return { tocchi, eccesso, blocco: 'troppi tocchi' };
      const zona = document.querySelector('.carta') ?? document.querySelector('.comandi')!;
      const b = [...zona.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')].filter((x) => !/Annulla|Correggi|Chiudi|Turni/.test(x.textContent!) || Math.random() < 0.03).filter((x) => !/^Turni/.test(x.textContent!));
      const fatto = b.find((x) => /^(Fatto|Cin cin|Avanti)/.test(x.textContent!));
      if (!b.length) return { tocchi, eccesso, blocco: zona.textContent };
      (fatto && Math.random() < 0.8 ? fatto : caso(b)).click();
      await pausa();
      eccesso = Math.max(eccesso, document.documentElement.scrollWidth - innerWidth);
      const ora = document.body.innerHTML.length + '|' + localStorage.getItem('lloret.partita')!.length;
      fermo = ora === prima ? fermo + 1 : 0; prima = ora;
      if (fermo > 300) return { tocchi, eccesso, blocco: zona.textContent };
    }
    return { tocchi, eccesso, blocco: null };
  });
  expect(r).toMatchObject({ eccesso: 0, blocco: null });
  expect(errori).toEqual([]);
  await expect(page.getByRole('heading', { name: /è un drago/ })).toBeVisible();
  await controllaLayout(page);
  await page.screenshot({ path: `screenshot/fase2/${info.project.name}-30-fine-${n}.png` });
  await page.getByRole('button', { name: 'Annulla l’ultimo tiro' }).click();
  await expect(page.getByRole('heading', { name: /Tocca a/ })).toBeVisible();
});
