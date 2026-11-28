import '@fontsource/amiri-quran';
import '@fontsource/scheherazade-new/400.css';
import '@fontsource/noto-naskh-arabic/400.css';
import { keymap, stretch, transliterate, type Style } from './lib/translit';
import { track } from './analytics';

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const input = $<HTMLTextAreaElement>('#input');
const output = $<HTMLDivElement>('#output');
const copyBtn = $<HTMLButtonElement>('#copy');
const keymapEl = $<HTMLDivElement>('#keymap');

// ---- Settings, saved in this browser ----
interface Settings {
  style: Style;
  font: string;
  size: number; // px
  line: number; // line-height
  stretch: number; // tatweels between joined letters
  word: number; // extra word spacing, em
  autoSukun: boolean;
}
const DEFAULTS: Settings = {
  style: 'indopak', font: 'Amiri Quran', size: 40, line: 2.1, stretch: 0, word: 0, autoSukun: true,
};
const SETTINGS_KEY = 'arabic-typer:settings';
const TEXT_KEY = 'arabic-typer:text';

function load(): Settings {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') }; }
  catch { return { ...DEFAULTS }; }
}
let settings = load();
function save() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* storage unavailable */ }
}

// ---- Rendering ----
function arabicText() {
  const plain = transliterate(input.value, { autoSukun: settings.autoSukun, style: settings.style });
  return stretch(plain, settings.stretch);
}

function render() {
  output.textContent = arabicText();
  try { localStorage.setItem(TEXT_KEY, input.value); } catch { /* storage unavailable */ }
}

function applyLook() {
  const s = output.style;
  s.fontFamily = `'${settings.font}', 'Amiri Quran', serif`;
  s.fontSize = settings.size + 'px';
  s.lineHeight = String(settings.line);
  s.wordSpacing = settings.word + 'em';
  document.documentElement.style.setProperty('--ar-font', `'${settings.font}', 'Amiri Quran', serif`);
  document.querySelectorAll<HTMLButtonElement>('.seg button').forEach((b) =>
    b.setAttribute('aria-checked', String(b.dataset.style === settings.style)));
}

// Marks need a carrier to be visible on their own: put a tatweel (ـ) under them.
function showMarks(ar: string) {
  return ar.split(' ').map((p) => (/^\p{M}/u.test(p) ? 'ـ' + p : p)).join(' ');
}
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

// Each key sits next to the Arabic it gives: [b] ب  [t] ت  …  read left to right.
function renderKeymap() {
  keymapEl.innerHTML = keymap(settings.style).map((g) =>
    `<div class="group"><h3>${g.group}</h3>${g.rows.map((r) =>
      `<div class="krow"><div class="pairs">${r.pairs.map((p) =>
        `<span class="pair">${p.keys.map((k) => `<kbd>${esc(k)}</kbd>`).join('<span class="or">/</span>')}` +
        (p.ar ? `<span class="ar" dir="rtl" lang="ar">${showMarks(p.ar)}</span>` : '') + '</span>',
      ).join('')}</div>${r.note ? `<div class="note">${esc(r.note)}</div>` : ''}</div>`,
    ).join('')}</div>`,
  ).join('');
}

// Examples section: the page ships the Arabic pre-rendered for search engines;
// re-render it here so it follows the Indo-Pak / Arabic switch.
function renderExamples() {
  document.querySelectorAll<HTMLElement>('[data-typed]').forEach((el) => {
    el.textContent = transliterate(el.dataset.typed!, { style: settings.style });
  });
}

function refresh() {
  applyLook();
  renderKeymap();
  renderExamples();
  render();
  save();
}

// ---- Script style switch (top right) ----
document.querySelectorAll<HTMLButtonElement>('.seg button').forEach((b) =>
  b.addEventListener('click', () => { settings.style = b.dataset.style as Style; refresh(); }));

// ---- Settings drawer ----
const drawer = $<HTMLElement>('#settings');
const scrim = $<HTMLDivElement>('#scrim');
function openDrawer(open: boolean) {
  drawer.classList.toggle('open', open);
  drawer.setAttribute('aria-hidden', String(!open));
  drawer.inert = !open;
  scrim.hidden = !open;
  if (open) $<HTMLSelectElement>('#s-font').focus();
}
$('#open-settings').addEventListener('click', () => openDrawer(true));
$('#close-settings').addEventListener('click', () => openDrawer(false));
scrim.addEventListener('click', () => openDrawer(false));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') openDrawer(false); });

const font = $<HTMLSelectElement>('#s-font');
const ranges: [keyof Settings, string, (v: number) => string][] = [
  ['size', 'size', (v) => `${v}px`],
  ['line', 'line', (v) => v.toFixed(1)],
  ['stretch', 'stretch', (v) => (v ? `+${v}` : 'normal')],
  ['word', 'word', (v) => (v ? `+${v.toFixed(2)}em` : 'normal')],
];
const autoSukun = $<HTMLInputElement>('#s-autosukun');

function syncControls() {
  font.value = settings.font;
  autoSukun.checked = settings.autoSukun;
  for (const [key, id, fmt] of ranges) {
    const v = settings[key] as number;
    $<HTMLInputElement>(`#s-${id}`).value = String(v);
    $<HTMLOutputElement>(`#o-${id}`).textContent = fmt(v);
  }
}
font.addEventListener('change', () => { settings.font = font.value; refresh(); });
autoSukun.addEventListener('change', () => { settings.autoSukun = autoSukun.checked; refresh(); });
for (const [key, id, fmt] of ranges) {
  const el = $<HTMLInputElement>(`#s-${id}`);
  el.addEventListener('input', () => {
    (settings[key] as number) = Number(el.value);
    $<HTMLOutputElement>(`#o-${id}`).textContent = fmt(Number(el.value));
    refresh();
  });
}
$('#s-reset').addEventListener('click', () => { settings = { ...DEFAULTS, style: settings.style }; syncControls(); refresh(); });

// ---- Text input ----
try { input.value = localStorage.getItem(TEXT_KEY) ?? ''; } catch { /* storage unavailable */ }
// A link like /?t=inna%20allAha opens with that text typed in.
const shared = new URLSearchParams(location.search).get('t');
if (shared) input.value = shared;
// First visit: show it working straight away.
if (!input.value) input.value = 'bismi allAhi arraHmaani arraHiim #1';
input.addEventListener('input', render);

copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(arabicText());
    copyBtn.textContent = 'Copied';
    track('copy_text'); // the event only, never the text
  } catch {
    copyBtn.textContent = 'Copy failed';
  }
  setTimeout(() => (copyBtn.textContent = 'Copy'), 1200);
});

syncControls();
refresh();
if (location.hash === '#settings') openDrawer(true);
else input.focus();
