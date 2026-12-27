import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // The service worker caches API reads from this origin so the installed app works offline
  const apiOrigin = new URL(env.VITE_API_URL || 'http://127.0.0.1:8000').origin

  return {
    plugins: [
      react(),
      VitePWA({
        // Ask before switching to a new version, so nobody loses a half-typed task
        registerType: 'prompt',
        includeAssets: ['favicon.svg', 'favicon-64x64.png', 'apple-touch-icon-180x180.png'],
        manifest: {
          id: '/',
          name: 'Task Manager',
          short_name: 'Tasks',
          description: 'Plan your tasks and projects, and see your progress.',
          start_url: '/#/tasks',
          scope: '/',
          display: 'standalone',
          background_color: '#F5F6FA',
          theme_color: '#F5F6FA',
          icons: [
            { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
            { src: 'maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
          // Long-press the home screen icon (Android) for these
          shortcuts: [
            {
              name: 'New task',
              url: '/#/tasks?new=1',
              icons: [{ src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
            {
              name: 'Dashboard',
              url: '/#/dashboard',
              icons: [{ src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' }],
            },
          ],
        },
        workbox: {
          // App shell: everything needed to open the app with no connection
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          navigateFallback: 'index.html',
          cleanupOutdatedCaches: true,
          // Take control on the very first visit, so data is saved for offline use straight away
          clientsClaim: true,
          runtimeCaching: [
            {
              // Fresh data when online, the last saved copy when offline.
              // Cache name must match API_CACHE in src/api/client.js (cleared on log out).
              urlPattern: new RegExp(`^${escapeRegExp(apiOrigin)}/(auth/me|tasks|projects|analytics)`),
              handler: 'NetworkFirst',
              method: 'GET',
              options: {
                cacheName: 'api',
                networkTimeoutSeconds: 5,
                expiration: { maxEntries: 60, maxAgeSeconds: 7 * 24 * 60 * 60 },
                cacheableResponse: { statuses: [200] },
              },
            },
          ],
        },
      }),
    ],
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.js',
      css: false,
      restoreMocks: true,
    },
  }
})
