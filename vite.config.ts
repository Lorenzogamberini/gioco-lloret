import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const base = '/gioco-lloret/';

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icone/*.png'],
      manifest: {
        name: 'Sei un Drago',
        short_name: 'Sei un Drago',
        description: 'Il gioco dell’oca alcolico, da giocare con un solo telefono.',
        lang: 'it',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'any',
        background_color: '#1d1140',
        theme_color: '#1d1140',
        icons: [
          { src: 'icone/icona-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone/icona-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone/icona-maschera-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,webp,png,woff2}'],
        maximumFileSizeToCacheInBytes: 5_000_000,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: { include: ['test/unit/**/*.test.ts'] },
});
