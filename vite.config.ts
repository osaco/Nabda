import { webcrypto } from 'node:crypto';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Ensure Web Crypto API is available on globalThis for Node 18 builds (workbox-build)
if (typeof globalThis.crypto === 'undefined') {
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto });
}

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'icons/icon.svg',
        'icons/icon-192.png',
        'icons/icon-512.png',
        'fonts/tajawal-arabic-400-normal.woff2',
        'fonts/tajawal-arabic-700-normal.woff2',
        'fonts/tajawal-latin-400-normal.woff2',
        'fonts/tajawal-latin-700-normal.woff2',
      ],
      manifest: {
        name: 'نبضة — الهندسة الطبية بدون إنترنت',
        short_name: 'نبضة',
        description: 'نبضة — تعلّم الهندسة الطبية، حتى بدون إنترنت',
        lang: 'ar',
        dir: 'rtl',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait-primary',
        background_color: '#060B10',
        theme_color: '#060B10',
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: 'icons/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        // Precache ONLY the app shell; course packs are explicit user downloads.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['packs/**'],
        cleanupOutdatedCaches: true,
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            urlPattern: /\/models\/[^/]+\.glb$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'nabda-3d-models-v1',
              cacheableResponse: { statuses: [0, 200] },
              expiration: { maxEntries: 10, maxAgeSeconds: 31_536_000 },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          storage: ['dexie', 'zustand'],
        },
      },
    },
  },
});
