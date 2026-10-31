import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
// Tailwind v4 Vite plugin — powers ONLY the /templates UI system for now.
// The existing app's CSS never imports tailwindcss, so production pages are untouched.
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  
  // Build-time validation: Ensure critical Firebase keys are configured
  const requiredVars = [
    'VITE_FIREBASE_API_KEY',
    'VITE_FIREBASE_AUTH_DOMAIN',
    'VITE_FIREBASE_PROJECT_ID'
  ];
  
  const missing = requiredVars.filter(v => !env[v]);
  const isCI = process.env.CI === 'true' || process.env.GITHUB_ACTIONS === 'true';
  if (missing.length > 0 && !isCI) {
    throw new Error(
      `\n\n❌ BUILD FAILED: Missing required environment variables:\n` +
      `   ${missing.join(', ')}\n` +
      `   Please set these in web/.env or system environment variables before building.\n\n`
    );
  }


  return {
  plugins: [
    react(),
    tailwindcss(),
    // Emulator mode only: the page's CSP allows connect-src to Google domains
    // and 'self', but the emulator is a different origin (localhost:8080 vs the
    // dev server's port), so every Firestore request was blocked by the browser
    // before it left the page — surfacing misleadingly as "Could not reach
    // Cloud Firestore backend". Production's CSP is untouched.
    mode === 'emulator' && {
      name: 'csp-allow-local-emulator',
      transformIndexHtml(html) {
        // Anyone who previously opened the app against the production-mode dev
        // server has a Workbox service worker cached for this origin. That SW
        // keeps serving the old HTML (with the old CSP) and intercepts fetches,
        // which surfaces as auth/network-request-failed on login. Emulator mode
        // registers no SW, so unregister leftovers and clear caches once.
        const swPurge = `<script>
  (function () {
    if (!('serviceWorker' in navigator) || sessionStorage.getItem('__emulatorSwPurged')) return;
    navigator.serviceWorker.getRegistrations().then(function (regs) {
      return Promise.all(regs.map(function (r) { return r.unregister(); })).then(function (results) {
        return caches.keys().then(function (keys) {
          return Promise.all(keys.map(function (k) { return caches.delete(k); })).then(function () { return results; });
        });
      });
    }).then(function (results) {
      sessionStorage.setItem('__emulatorSwPurged', '1');
      if (results.some(Boolean)) location.reload();
    }).catch(function () {});
  })();
</script>`;
        return html
          .replace(
          /(connect-src[^;]*)/,
          '$1 http://localhost:5001 http://127.0.0.1:5001 http://localhost:8080 http://127.0.0.1:8080 http://localhost:9099 http://127.0.0.1:9099 ws://localhost:8080 ws://127.0.0.1:8080 http://localhost:9000 http://127.0.0.1:9000 ws://localhost:9000 ws://127.0.0.1:9000 http://localhost:9199 http://127.0.0.1:9199'
        // Form logos/banners are <img> from the Storage emulator; production
        // img-src already allows firebasestorage.googleapis.com.
        ).replace(/(img-src[^;]*)/, '$1 http://localhost:9199 http://127.0.0.1:9199')
          .replace('</head>', swPurge + '</head>');
      },
    },
    /* istanbul({
      include: 'src/*',
      exclude: ['node_modules', 'e2e/', 'dist/'],
      extension: ['.js', '.jsx', '.ts', '.tsx'],
      requireEnv: false,
    }), */
    VitePWA({
      registerType: 'autoUpdate',
      // Exclude the FCM service worker from being replaced by Vite's SW
      filename: 'sw.js',
      includeAssets: ['icons/*.png', 'icons/*.svg', '*.ico'],
      manifest: {
        name: 'Ambrits Attendance',
        short_name: 'Ambrits',
        description: 'Employee attendance tracking application',
        theme_color: '#2563EB',
        background_color: '#F8FAFC',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: '/logo.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
        ],
      },
      workbox: {
        // Exclude large assets (letterhead, stamp) from SW precache — they are
        // fetched on demand and don't need to be cached for offline use.
        globPatterns: ['**/*.{js,css,html,ico,svg,woff2}'],
        globIgnores: ['ambrits_letterhead.png', 'ambrits_stamp.png'],
        // Pull Firebase messaging code into the single active SW so background
        // notifications work even when the app is killed / closed.
        importScripts: ['/firebase-messaging-sw.js'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      // Let the FCM service worker (firebase-messaging-sw.js) be served from /public
      // separately — Vite's SW only handles offline caching
      devOptions: {
        // Off in emulator mode: the dev service worker intercepts fetch and
        // breaks Firestore's long-poll to the local emulator, which surfaces
        // as "Could not reach Cloud Firestore backend" even though it is up.
        enabled: mode !== 'emulator',
      },
    }),
  ].filter(Boolean),
  server: {
    port: 3000,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      // jsPDF's optional SVG support imports canvg, which we never install
      // since only plain text PDFs are generated — mark it external so the
      // build doesn't fail trying to resolve a dependency nothing calls.
      external: ['canvg'],
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('firebase/')) {
              return 'vendor-firebase';
            }
            if (id.includes('react-router') || id.includes('react-router-dom') || id.includes('@remix-run')) {
              return 'vendor-router';
            }
            if (id.includes('date-fns')) {
              return 'vendor-date-fns';
            }
            return 'vendor-core';
          }
        }
      }
    }
  },
  // Templates preview: `vite --page templates` serves the /templates design
  // system at localhost:3000 without touching the production app entry.
  ...(process.env.TEMPLATE_PREVIEW === '1'
    ? {
        appType: 'mpa',
        build: {
          outDir: 'dist-templates',
          rollupOptions: { input: 'templates-preview.html' },
        },
      }
    : {}),
};
});
