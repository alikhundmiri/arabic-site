<p align="center">
  <img src="public/favicon.svg" width="88" alt="Arabic Typer logo" />
</p>

<h1 align="center">Arabic Typer</h1>

<p align="center">
  Type Arabic with full harakat, in English letters.<br />
  <a href="https://arabic.alicodermaker.com"><strong>arabic.alicodermaker.com</strong></a>
  ·
  <a href="https://arabic.alicodermaker.com/llms.txt">llms.txt</a>
  ·
  <a href="#api">API</a>
</p>

<p align="center">
  <a href="https://github.com/alikhundmiri/arabic-site/actions/workflows/ci.yml"><img src="https://github.com/alikhundmiri/arabic-site/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://arabic.alicodermaker.com"><img src="https://img.shields.io/website?url=https%3A%2F%2Farabic.alicodermaker.com&label=site" alt="Site status" /></a>
</p>

![Arabic Typer: English letters typed below, Arabic with harakat above](docs/screenshot.png)

Type ``inna allAha ma`a aSSaabiriin`` and get **إِنَّ اللّٰهَ مَعَ الصَّابِرِين**, with exactly the marks you typed. Nothing is guessed and nothing is AI, so the same input always gives the same Arabic.

## Features

- **Every mark is yours:** zabar, zer, pesh, tashdeed, jazm/sukun, tanwin, khada zabar, khadi zer, ulta pesh, madd.
- **Waqf signs and ayah numbers:** `#t` ؕ, `#j` ۚ, `#m` ۘ, `#la` ۙ, `#255` ۝٢٥٥ and more.
- **Indo-Pak or Arabic style:** jazm and Urdu digits with Indo-Pak mark names, or round sukun and Arabic digits with Arabic names. Switch at any time.
- **Settings:** font (Amiri Quran, Scheherazade New, Noto Naskh Arabic), size, line spacing, letter spacing that keeps letters joined, word spacing. Saved in the browser.
- **Private:** the page converts in your browser and never sends your text anywhere.
- **Share links:** `/?t=inna%20allAha` opens with that text typed in.

## Typing scheme

| Type | Get | | Type | Get |
|---|---|---|---|---|
| `a` `i` `u` | َ ِ ُ zabar, zer, pesh | | `nn` (any letter twice) | ّ tashdeed |
| `A` `I` `U` | ٰ ٖ ٗ khada zabar, khadi zer, ulta pesh | | `aN` `iN` `uN` | ً ٍ ٌ tanwin |
| `aa` `ii` `uu` | long vowels | | `~` / `0` | madd / sukun |
| `S D T Z H` | ص ض ط ظ ح | | `` ` `` / `'` | ع / hamza (seat chosen for you) |
| `sh th kh dh gh` | ش ث خ ذ غ | | `@` / `Y` | ة / ى |

Sukun is added automatically between two consonants. `al` + consonant and `a` + a doubled sun letter become the article: `alHamdu` → الْحَمْدُ, `arraHmAni` → الرَّحْمٰنِ. The full key map is on the site and in [llms.txt](https://arabic.alicodermaker.com/llms.txt).

## API

Free, no key, open CORS. Built for AI assistants and small tools.

```
GET https://arabic.alicodermaker.com/api/convert?t=inna%20allAha&style=arabic
```

```json
{ "input": "inna allAha", "arabic": "إِنَّ اللّٰهَ", "style": "arabic", "autoSukun": true,
  "link": "https://arabic.alicodermaker.com/?t=inna%20allAha&ref=ai" }
```

Options: `style=indopak`, `sukun=0` (no automatic sukun), `format=text` (plain text). `POST` with a JSON body `{"t": "..."}` also works. Up to 5,000 characters.

AI assistants: see [llms.txt](https://arabic.alicodermaker.com/llms.txt) for how to use the scheme and when to link users to the site.

## Development

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # Vitest: transliteration, stretch, API, tracking
npm run build    # type-check + static build into dist/
```

Requires Node 22 (see `.node-version`).

| Path | What it is |
|---|---|
| `src/lib/translit.ts` | The transliterator, Indo-Pak style, letter stretch and key map. Pure functions, no DOM. |
| `src/main.ts` | The page: live rendering, style switch, settings drawer. |
| `src/examples.ts`, `src/faq.ts` | Content pre-rendered into the page at build time for search engines. |
| `src/llms.ts` | Generates `/llms.txt` from the key map and examples. |
| `worker/index.ts` | Cloudflare Worker: serves the site, `/api/convert`, and counts AI agent use. |
| `migrations/` | D1 schema for the usage counts. |

## Deploy

Hosted as the Cloudflare Worker `arabic-site` on `arabic.alicodermaker.com` (personal Cloudflare account).

```bash
npm run deploy   # build + wrangler deploy with the personal account config
npm run stats    # daily llms.txt reads and API calls, per AI agent
```

Analytics: Google Analytics 4 (`G-FKH5N88Q8M`) for page views and Copy clicks, with any text in the URL stripped before sending. The Worker counts `/llms.txt` and `/api/convert` use per agent per day in D1 (`arabic-typer-stats`), with no text or IPs.

## Credits

Fonts: [Amiri Quran](https://github.com/aliftype/amiri), [Scheherazade New](https://software.sil.org/scheherazade/) and [Noto Naskh Arabic](https://fonts.google.com/noto/specimen/Noto+Naskh+Arabic), all under the SIL Open Font License, bundled via [Fontsource](https://fontsource.org).

Made by [Ali Khundmiri](https://www.alicodermaker.com).
