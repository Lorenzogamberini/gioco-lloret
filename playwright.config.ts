import { defineConfig } from '@playwright/test';

const formati = { piccolo: [360, 640], verticale: [390, 844], orizzontale: [844, 390] } as const;

export default defineConfig({
  testDir: 'test/e2e',
  fullyParallel: true,
  workers: 8,
  timeout: 45_000,
  outputDir: 'test-results',
  // SITO=https://... prova il sito pubblicato invece della copia locale
  use: { baseURL: process.env.SITO ?? 'http://localhost:4173/gioco-lloret/' },
  webServer: process.env.SITO ? undefined : { command: 'npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173/gioco-lloret/', reuseExistingServer: false },
  projects: Object.entries(formati).flatMap(([nome, [width, height]]) => [
    { name: `chrome-${nome}`, use: { browserName: 'chromium' as const, channel: 'chrome', viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } },
    { name: `safari-${nome}`, use: { browserName: 'webkit' as const, viewport: { width, height }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } },
  ]),
});
