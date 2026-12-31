// Genera le icone PNG da icona.svg: node scripts/icone.mjs
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
const b = await chromium.launch({ channel: 'chrome' });
const svg = readFileSync('scripts/icona.svg', 'utf8');
for (const l of [180, 192, 512]) {
  const p = await b.newPage({ viewport: { width: l, height: l } });
  await p.setContent(`<style>body{margin:0}svg{display:block}</style>${svg}`);
  await p.screenshot({ path: `public/icone/icona-${l}.png` });
}
await b.close();
