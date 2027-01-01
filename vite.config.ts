/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import mdx from '@mdx-js/rollup';
import remarkFrontmatter from 'remark-frontmatter';
import remarkMdxFrontmatter from 'remark-mdx-frontmatter';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import { reviewPlugin } from './scripts/review.ts';

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  plugins: [
    // Book pages: YAML frontmatter is exported as `frontmatter`; tables via GFM; $…$ and $$…$$ become KaTeX at build time.
    {
      enforce: 'pre',
      ...mdx({
        remarkPlugins: [remarkFrontmatter, [remarkMdxFrontmatter, { name: 'frontmatter' }], remarkGfm, remarkMath],
        rehypePlugins: [[rehypeKatex, { throwOnError: false }]],
      }),
    },
    react({ include: /\.(mdx|[jt]sx?)$/ }),
    // Dev only: lets the /review page mark content reviewed in its source file.
    reviewPlugin(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'UnoffIChO',
        short_name: 'UnoffIChO',
        description:
          'An unofficial, independent study resource for chemistry olympiad preparation.',
        theme_color: '#faf8f3',
        background_color: '#faf8f3',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // All content is bundled, so precaching the build output gives full offline support.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'],
        // Not needed offline: the link-preview image, the author's own pages, and KaTeX fonts that no formula here uses.
        // Files are saved one at a time, so each one left out makes the offline copy ready sooner.
        globIgnores: ['og.png', 'assets/{Admin,Stats,Inbox,Review}-*.js', 'assets/KaTeX_{Caligraphic,Fraktur,SansSerif,Script,Typewriter}-*'],
        // A page comes from the network, so a returning student sees the newest version. The saved one is for when they are
        // offline, the server fails or it takes over 3 seconds. The precache must not answer for "/" first, hence `directoryIndex`.
        navigateFallback: null,
        directoryIndex: null,
        runtimeCaching: [
          {
            // The API must always reach the network.
            urlPattern: ({ request, url }) => request.mode === 'navigate' && !url.pathname.startsWith('/api/'),
            // Copied into the service worker as text, so it can use nothing from this file.
            handler: async ({ request }) => {
              const network = fetch(request);
              const slow = new Promise<undefined>((resolve) => setTimeout(resolve, 3000));
              const page = await Promise.race([network, slow]).catch(() => undefined);
              if (page && page.status < 500) return page;
              return (await caches.match('/index.html', { ignoreSearch: true })) ?? network;
            },
          },
        ],
      },
    }),
  ],
  // `npm run dev` has no API; run `npx wrangler dev` alongside it to try suggestions and accounts locally. The Worker
  // refuses requests from another origin, so the proxy passes them on as coming from the Worker's own.
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8787',
        changeOrigin: true,
        configure: (proxy) => proxy.on('proxyReq', (req) => req.getHeader('origin') && req.setHeader('origin', 'http://localhost:8787')),
      },
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    setupFiles: ['fake-indexeddb/auto'],
    // The cache keys on a file's own source, so an import.meta.glob would not see newly
    // added content files (book pages, reagent JSON) until the cache was cleared.
    fsModuleCache: false,
  },
});
