import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { EXAMPLES, SITE } from './src/examples';
import { FAQ } from './src/faq';
import { transliterate } from './src/lib/translit';
import { llmsTxt } from './src/llms';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const strip = (html: string) => html.replace(/<[^>]+>/g, '');

// Pre-renders the examples, FAQ and structured data into index.html so search
// engines and AI crawlers see real content without running JavaScript.
function seo(): Plugin {
  return {
    name: 'arabic-typer-seo',
    transformIndexHtml(html, ctx) {
      if (!ctx.filename.endsWith('index.html')) return html;

      const examples = EXAMPLES.map((e) => `
          <div class="ex">
            <div class="ex-head"><strong>${esc(e.name)}</strong><small>${esc(e.meaning)}</small></div>
            <div class="ex-ar" dir="rtl" lang="ar" data-typed="${esc(e.typed)}">${transliterate(e.typed, { style: 'indopak' })}</div>
            <div class="ex-typed"><code>${esc(e.typed)}</code> <a href="/?t=${encodeURIComponent(e.typed)}">Try it</a></div>
          </div>`).join('');

      const faq = FAQ.map((f) => `
          <details><summary>${esc(f.q)}</summary><p>${f.a}</p></details>`).join('');

      const jsonld = JSON.stringify([
        {
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: 'Arabic Typer',
          url: `${SITE}/`,
          description: 'Type Arabic with full harakat (tashkeel) in English letters: zabar, zer, pesh, tashdeed, khada zabar, tanwin, waqf signs and ayah numbers, in Indo-Pak or Arabic style.',
          applicationCategory: 'UtilitiesApplication',
          operatingSystem: 'Any (web browser)',
          inLanguage: ['en', 'ar'],
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          creator: { '@type': 'Person', name: 'Ali Khundmiri', url: 'https://www.alicodermaker.com' },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: FAQ.map((f) => ({
            '@type': 'Question', name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: strip(f.a) },
          })),
        },
      ]).replace(/</g, '\\u003c');

      return html
        .replace('<!--EXAMPLES-->', examples)
        .replace('<!--FAQ-->', faq)
        .replace('<!--JSONLD-->', `<script type="application/ld+json">${jsonld}</script>`);
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'llms.txt', source: llmsTxt() });
    },
    configureServer(server) {
      server.middlewares.use('/llms.txt', (_req, res) => {
        res.setHeader('content-type', 'text/plain; charset=utf-8');
        res.end(llmsTxt());
      });
    },
  };
}

export default defineConfig({
  plugins: [seo()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        privacy: resolve(__dirname, 'privacy.html'),
        notFound: resolve(__dirname, '404.html'),
      },
    },
  },
});
