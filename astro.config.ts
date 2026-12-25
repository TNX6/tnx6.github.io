import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'astro/config';

import sitemap from '@astrojs/sitemap';
import tailwind from '@astrojs/tailwind';
import mdx from '@astrojs/mdx';
import partytown from '@astrojs/partytown';
import icon from 'astro-icon';
import compress from 'astro-compress';
import type { AstroIntegration } from 'astro';

import astrowind from './vendor/integration';
import { serveStandalone } from './scripts/standalone.mjs';
import { origin, privatePaths, legalPaths } from './scripts/site-pages.mjs';
import edgeRules from './ops/cloudflare/site-rules.json';
import { readingTimeRemarkPlugin, responsiveTablesRehypePlugin, lazyImagesRehypePlugin } from './src/utils/frontmatter';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Mirror the edge response on local development and preview servers.
// HTTP loopback stays local. HSTS and redirects belong to the public TLS hosts only.
const localHeaders = Object.fromEntries(
  Object.entries(edgeRules.http_response_headers_transform.action_parameters.headers)
    .filter(([key]) => key !== 'strict-transport-security')
    .map(([key, header]) => [key, header.value])
);

const hasExternalScripts = false;
const whenExternalScripts = (items: (() => AstroIntegration) | (() => AstroIntegration)[] = []) =>
  hasExternalScripts ? (Array.isArray(items) ? items.map((item) => item()) : [items()]) : [];

export default defineConfig({
  site: origin,
  server: { headers: localHeaders },
  output: 'static',
  build: {
    assets: 'assets',
  },

  integrations: [
    tailwind({
      applyBaseStyles: false,
    }),
    sitemap({
      // These entries come from the standalone build or public/, outside Astro's page list.
      customPages: ['/events/', ...legalPaths].map(path => origin + path),
      filter: (page) => {
        const pathname = new URL(page).pathname.replace(/\/?$/, '/');
        return !pathname.startsWith('/admin/') && !privatePaths.has(pathname);
      },
    }),
    mdx(),
    icon({
      include: {
        tabler: ['*'],
        'flat-color-icons': ['*'],
        mdi: ['*'],
      },
    }),

    ...whenExternalScripts(() =>
      partytown({
        config: { forward: ['dataLayer.push'] },
      })
    ),

    compress({
      CSS: true,
      HTML: {
        'html-minifier-terser': {
          removeAttributeQuotes: false,
        },
      },
      Image: false,
      JavaScript: true,
      SVG: false,
      Logger: 1,
    }),

    astrowind({
      config: './src/config.yaml',
    }),
    {
      name: 'tnx6-standalone',
      hooks: {
        'astro:config:setup': ({ command, updateConfig }) => {
          if (command === 'dev' || command === 'preview') updateConfig({ trailingSlash: 'ignore' });
        },
        'astro:server:setup': ({ server }) => {
          server.middlewares.use((_req, res, next) => {
            for (const [name, value] of Object.entries(localHeaders)) res.setHeader(name, value);
            next();
          });
          server.middlewares.use(serveStandalone);
        },
      },
    },
  ],

  image: {
    domains: ['cdn.pixabay.com'],
  },

  markdown: {
    remarkPlugins: [readingTimeRemarkPlugin],
    rehypePlugins: [responsiveTablesRehypePlugin, lazyImagesRehypePlugin],
  },

  vite: {
    resolve: {
      alias: {
        '~': path.resolve(__dirname, './src'),
      },
    },
  },
});
