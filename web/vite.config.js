import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';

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
            src: '/logo.jpeg',
            sizes: '512x512',
            type: 'image/jpeg',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        // Serve real files instead of the SPA shell for the standalone
        // component-gallery page (it has its own HTML entry).
        navigateFallbackDenylist: [/^\/hrms-components-demo/],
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
        enabled: true,
      },
    }),
  ],
  server: {
    port: 3000,
    strictPort: true,
  },
  // `vite preview` must serve on the same fixed port as dev.
  preview: {
    port: 3000,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      // Multi-page: hrms-components-demo.html is a standalone component
      // gallery entry served at /hrms-components-demo.html.
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        hrmsDemo: fileURLToPath(new URL('./hrms-components-demo.html', import.meta.url)),
      },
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
};
});
