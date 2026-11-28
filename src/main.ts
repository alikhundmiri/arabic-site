import '@fontsource/amiri-quran';
import { KEYMAP, WAQF, transliterate } from './lib/translit';
import { track } from './analytics';

const input = document.querySelector<HTMLTextAreaElement>('#input')!;
const output = document.querySelector<HTMLDivElement>('#output')!;
const copyBtn = document.querySelector<HTMLButtonElement>('#copy')!;
const autoSukun = document.querySelector<HTMLInputElement>('#autosukun')!;
const keymap = document.querySelector<HTMLDivElement>('#keymap')!;

const STORE = 'arabic-typer:text';

function render() {
  output.textContent = transliterate(input.value, { autoSukun: autoSukun.checked });
  try { localStorage.setItem(STORE, input.value); } catch { /* storage unavailable */ }
}

try { input.value = localStorage.getItem(STORE) ?? ''; } catch { /* storage unavailable */ }
// A link like /?t=inna%20allAha opens with that text typed in.
const shared = new URLSearchParams(location.search).get('t');
if (shared) input.value = shared;
// First visit: show it working straight away.
if (!input.value) input.value = 'bismi allAhi arraHmaani arraHiim #1';

input.addEventListener('input', render);
autoSukun.addEventListener('change', render);

copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(output.textContent ?? '');
    copyBtn.textContent = 'Copied';
    track('copy_text'); // the event only, never the text
  } catch {
    copyBtn.textContent = 'Copy failed';
  }
  setTimeout(() => (copyBtn.textContent = 'Copy'), 1200);
});

// Marks need a carrier to be visible on their own: put a tatweel (ـ) under them.
function showMarks(ar: string) {
  return ar.split(' ').map((p) => (/^\p{M}/u.test(p) ? 'ـ' + p : p)).join(' ');
}

// Toolbar: click a waqf sign to insert its code at the caret.
const toolbar = document.querySelector<HTMLDivElement>('#toolbar')!;
const TOOLS: [string, string, string][] = [
  ...WAQF.map(([code, ar, note]): [string, string, string] => ['#' + code, ar.trim(), note]),
  ['#', '۝', 'end of ayah: then type the number, e.g. #255'],
];
toolbar.innerHTML = TOOLS.map(([code, ar, note]) =>
  `<button type="button" class="tool" data-code="${code}" title="${note} (${code})"><span dir="rtl" lang="ar">${showMarks(ar)}</span><small>${code}</small></button>`,
).join('');
toolbar.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button.tool');
  if (!btn) return;
  const code = btn.dataset.code!;
  const { selectionStart: a, selectionEnd: b, value } = input;
  const before = value.slice(0, a);
  const insert = (before && !/\s$/.test(before) ? ' ' : '') + code + (code === '#' ? '' : ' ');
  input.value = before + insert + value.slice(b);
  input.selectionStart = input.selectionEnd = a + insert.length;
  input.focus();
  render();
});

keymap.innerHTML = KEYMAP.map(
  (g) => `<div class="group"><h3>${g.group}</h3><table>${g.rows
    .map(([k, ar, note]) =>
      `<tr><td class="k"><code>${k}</code></td><td class="ar" dir="rtl" lang="ar">${showMarks(ar)}</td><td class="note">${note}</td></tr>`)
    .join('')}</table></div>`,
).join('');

render();
input.focus();
