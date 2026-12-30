import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'
import pack from './package.json' with { type: 'json' }

// Every publish gets its own number from GitHub, so nobody has to remember to raise it. A build on a laptop says so.
const run = process.env.GITHUB_RUN_NUMBER
const release = { version: `${pack.version.replace(/\.0$/, '')}${run ? `.${run}` : ' test'}`, built: new Date().toISOString(), commit: process.env.GITHUB_SHA ?? '' }

// GitHub Pages serves the site from /<repo name>/. Change this if the repo is renamed.
export default defineConfig({
  base: '/life-sim/',
  define: { __VERSION__: JSON.stringify(release.version), __BUILT__: JSON.stringify(release.built) },
  plugins: [
    react(),
    // The one file a running game asks for to find out there is a newer one. It is never part of the offline copy
    { name: 'version-file', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify(release) }) } },
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Odometer',
        short_name: 'Odometer',
        description: 'A life simulator about careers, money and cars.',
        theme_color: '#0e1f1a',
        background_color: '#0e1f1a',
        display: 'standalone',
        orientation: 'portrait',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      // Everything has to fit in the offline copy. The limit is per file
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2}'], maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        // Car photos are kept once you have seen them, so the first load stays small
        runtimeCaching: [{ urlPattern: /\/cars\/[^/]+\.webp$/, handler: 'StaleWhileRevalidate', options: { cacheName: 'cars', expiration: { maxEntries: 600 } } }] },
    }),
  ],
  // The stories, the drawings and React change at different times, so a small update stays a small download
  build: { chunkSizeWarningLimit: 1200, rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'react', test: /node_modules/ }, { name: 'stories', test: /src\/data\/events\// }, { name: 'art', test: /src\/data\/(carart|homeart|catalog)/ }, { name: 'facts', test: /src\/data\// }] } } } },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 90_000 },
})
