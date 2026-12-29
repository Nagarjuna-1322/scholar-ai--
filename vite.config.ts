import { origin, publicPages } from './src/publicPages';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'public-pages',
        apply: 'build',
        writeBundle({ dir }) {
          const out = dir ?? 'dist';
          const html = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
          const paths = publicPages.map(page => page.path);
          if (new Set(paths).size !== paths.length) throw new Error('Duplicate public URL');
          const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
          const site = { '@context': 'https://schema.org', '@type': 'WebSite', name: 'ScholarAI', alternateName: 'Scholar AI', url: origin + '/' };
          for (const page of publicPages) {
            const file = path.join(out, page.path === '/' ? 'index.html' : page.path);
            const title = escape(page.title);
            const description = escape(page.description);
            const links = publicPages
              .filter(p => p !== page && (p.screen !== 'detail' || page.screen === 'browse'))
              .map(p => `<li><a href="${p.path}">${escape(p.title.split(' | ')[0])}</a></li>`).join('');
            const preview = `<main><h1>${title}</h1><p>${description}</p><nav><ul>${links}</ul></nav></main>`;
            fs.mkdirSync(path.dirname(file), { recursive: true });
            fs.writeFileSync(file, html
              .replaceAll(origin + '/"', origin + page.path + '"')
              .replace(/<title>.*?<\/title>/, () => `<title>${title}</title>`)
              .replace(/((?:property="og:title"|name="twitter:title") content=")[^"]*/g, (_, prefix) => prefix + title)
              .replace(/((?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*/g, (_, prefix) => prefix + description)
              .replace('<div id="root"></div>', () => `<div id="root">${preview}</div>`)
              .replace('</head>', page.path === '/' ? `<script type="application/ld+json">${JSON.stringify(site)}</script></head>` : '</head>'));
          }
          const entries = paths.map(route => `  <url><loc>${origin}${route}</loc></url>`);
          fs.writeFileSync(path.join(out, 'sitemap.xml'), [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
            ...entries, '</urlset>', '',
          ].join('\n'));
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
