// Latin → Arabic transliteration, deterministic and live (no dictionary yet).
// The scheme is documented in keymap() below and shown on screen.

const FATHA = 'َ';
const DAMMA = 'ُ';
const KASRA = 'ِ';
const FATHATAN = 'ً';
const DAMMATAN = 'ٌ';
const KASRATAN = 'ٍ';
const SHADDA = 'ّ';
const SUKUN = 'ْ';
const MADDA = 'ٓ';
const KHADA_ZABAR = 'ٰ'; // dagger / superscript alif
const KHADI_ZER = 'ٖ'; // subscript alif
const ULTA_PESH = 'ٗ'; // inverted damma

type V = 'a' | 'i' | 'u';
type Tok =
  | { k: 'c'; key: string; ar: string } // consonant
  | { k: 'hz' } // hamza, seat chosen automatically
  | { k: 'v'; v: V } // short vowel
  | { k: 'L'; v: V } // long vowel
  | { k: 'N'; v: V } // tanwin
  | { k: 'm'; ar: string } // explicit mark
  | { k: 'x'; ar: string } // plain letter, no vowel logic (ى)
  | { k: 'sep' } // "-" breaks digraphs and doubling, emits nothing
  | { k: 'raw'; s: string } // spaces, punctuation, anything else
  | { k: 'w'; ar: string; attach: boolean }; // waqf sign (attaches to previous word) or ayah end

// Waqf signs, typed as # + code. Longest codes first.
// Unicode has no single character for وقفه, so it is written out as a word.
export const WAQF: [string, string, string][] = [
  ['waqfa', ' وقفه', 'waqfah'],
  ['la', 'ۙ', 'laa (do not stop)'],
  ['sl', 'ۖ', 'sali (better to continue)'],
  ['ql', 'ۗ', 'qali (better to stop)'],
  ['sk', 'ۜ', 'saktah (pause, no breath)'],
  ['ma', 'ۛ', "mu'anaqah (three dots)"],
  ['sj', '۩', 'sajdah'],
  ['t', 'ؕ', 'taw (waqf mutlaq)'],
  ['j', 'ۚ', 'jeem (waqf jaiz)'],
  ['z', 'ؗ', 'zay (waqf mujawwaz)'],
  ['m', 'ۘ', 'meem (waqf lazim)'],
];
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const END_OF_AYAH = '۝';

const DIGRAPHS: Record<string, string> = { sh: 'ش', th: 'ث', kh: 'خ', dh: 'ذ', gh: 'غ' };
const SINGLE: Record<string, string> = {
  b: 'ب', t: 'ت', j: 'ج', H: 'ح', d: 'د', r: 'ر', z: 'ز', s: 'س', S: 'ص', D: 'ض',
  T: 'ط', Z: 'ظ', '`': 'ع', f: 'ف', q: 'ق', k: 'ك', l: 'ل', m: 'م', n: 'ن', h: 'ه',
  w: 'و', y: 'ي', '@': 'ة',
};
const MARKS: Record<string, string> = {
  A: KHADA_ZABAR, I: KHADI_ZER, U: ULTA_PESH, '~': MADDA, '0': SUKUN,
};
const VOWEL: Record<string, V> = { a: 'a', i: 'i', e: 'i', u: 'u', o: 'u' };
const LONG: Record<string, V> = { aa: 'a', ii: 'i', ee: 'i', uu: 'u', oo: 'u' };
const PUNCT: Record<string, string> = { ',': '،', ';': '؛', '?': '؟' };
const SUN = new Set(['ت', 'ث', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ل', 'ن']);

export function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  const atWordStart = () => out.length === 0 || out[out.length - 1].k === 'raw' || out[out.length - 1].k === 'w';
  let i = 0;
  while (i < src.length) {
    let c = src[i];

    // # codes: waqf signs (#j, #la, …) and end of ayah with its number (#255).
    if (c === '#') {
      const digits = /^\d+/.exec(src.slice(i + 1))?.[0];
      if (digits) {
        const num = [...digits].map((d) => ARABIC_DIGITS[+d]).join('');
        out.push({ k: 'w', ar: END_OF_AYAH + num, attach: false });
        i += 1 + digits.length;
        continue;
      }
      const hit = WAQF.find(([code]) => src.startsWith(code, i + 1));
      if (hit) {
        out.push({ k: 'w', ar: hit[1], attach: true });
        i += 1 + hit[0].length;
        continue;
      }
    }
    // Capital vowel at the start of a word ("Inna", "Allah") is just a vowel.
    if (atWordStart() && 'AIUEO'.includes(c)) c = c.toLowerCase();
    const two = c + (src[i + 1] ?? '');

    if (LONG[two]) { out.push({ k: 'L', v: LONG[two] }); i += 2; continue; }
    if (VOWEL[c] && src[i + 1] === 'N') { out.push({ k: 'N', v: VOWEL[c] }); i += 2; continue; }
    if (VOWEL[c]) { out.push({ k: 'v', v: VOWEL[c] }); i++; continue; }
    if (DIGRAPHS[two]) { out.push({ k: 'c', key: two, ar: DIGRAPHS[two] }); i += 2; continue; }
    if (SINGLE[c]) { out.push({ k: 'c', key: c, ar: SINGLE[c] }); i++; continue; }
    if (c === "'") { out.push({ k: 'hz' }); i++; continue; }
    if (MARKS[c]) { out.push({ k: 'm', ar: MARKS[c] }); i++; continue; }
    if (c === 'Y') { out.push({ k: 'x', ar: 'ى' }); i++; continue; }
    if (c === '-') { out.push({ k: 'sep' }); i++; continue; }

    // Capitals with no special meaning fall back to lowercase (N → n, L → l, ...).
    const lower = c.toLowerCase();
    if (lower !== c && VOWEL[lower]) { out.push({ k: 'v', v: VOWEL[lower] }); i++; continue; }
    if (lower !== c && SINGLE[lower]) { out.push({ k: 'c', key: lower, ar: SINGLE[lower] }); i++; continue; }

    out.push({ k: 'raw', s: PUNCT[c] ?? c });
    i++;
  }
  return out;
}

const isCons = (t?: Tok) => !!t && (t.k === 'c' || t.k === 'hz');
const vowelOf = (t?: Tok): V | null =>
  t && (t.k === 'v' || t.k === 'L' || t.k === 'N') ? t.v : null;
const short = (v: V) => (v === 'a' ? FATHA : v === 'i' ? KASRA : DAMMA);

function renderWord(w: Tok[], autoSukun: boolean): string {
  let s = '';
  let i = 0;

  // Leading ' forces a hamza seat (e.g. "'anna"), skipping the al- rules.
  let forceHamza = false;
  if (w[0]?.k === 'hz') { forceHamza = true; i = 1; }

  const first = w[i];
  if (first && (first.k === 'v' || first.k === 'L' || first.k === 'N')) {
    if (!forceHamza && first.k === 'v' && first.v === 'a') {
      const t1 = w[i + 1], t2 = w[i + 2], t3 = w[i + 3];
      if (t1?.k === 'c' && t1.key === 'l') {
        if (t2?.k === 'c' && t2.key === 'l') {
          s = 'ال' + 'ل' + SHADDA; i += 3; // allAh → اللّٰه
        } else if (t2?.k === 'c') {
          if (SUN.has(t2.ar)) {
            s = 'ال' + t2.ar + SHADDA; i += 3; // alraHmaan → الرَّحمان
            if (t3?.k === 'c' && t3.key === t2.key) i++;
          } else {
            s = 'ال' + (autoSukun ? SUKUN : ''); i += 2; // alHamdu → الْحَمْدُ
          }
        } else if (!t2) {
          s = 'ال'; i += 2;
        }
      } else if (
        t1?.k === 'c' && t1.key !== 'n' && SUN.has(t1.ar) &&
        t2?.k === 'c' && t2.key === t1.key && w.length > i + 3
      ) {
        s = 'ال' + t1.ar + SHADDA; i += 3; // arraHmaan → الرَّحمان
      }
    }
    if (s === '') {
      const v = first.v;
      if (first.k === 'L') s = v === 'a' ? 'آ' : v === 'i' ? 'إ' + KASRA + 'ي' : 'أ' + DAMMA + 'و';
      else s = v === 'i' ? 'إ' + KASRA : 'أ' + short(v);
      i++;
    }
  }

  for (; i < w.length; i++) {
    const t = w[i];
    switch (t.k) {
      case 'c': {
        s += t.ar;
        const n = w[i + 1];
        if (n?.k === 'c' && n.key === t.key) { s += SHADDA; i++; break; }
        if (autoSukun && isCons(n)) s += SUKUN;
        break;
      }
      case 'hz': {
        // Look past explicit marks (shaa~'a: the madd sits between aa and ').
        let pi = i - 1;
        while (w[pi]?.k === 'm') pi--;
        const p = w[pi], n = w[i + 1];
        const pv = p && (p.k === 'v' || p.k === 'L') ? p.v : null;
        const nv = vowelOf(n);
        if (p?.k === 'L') s += 'ء';
        else if (pv === 'i' || nv === 'i') s += 'ئ';
        else if (pv === 'u' || nv === 'u') s += 'ؤ';
        else if (!pv && n?.k === 'L' && n.v === 'a') { s += 'آ'; i++; break; } // qur'aan
        else if (pv === 'a' || nv === 'a') s += 'أ';
        else s += 'ء';
        if (autoSukun && isCons(n)) s += SUKUN;
        break;
      }
      case 'v': s += short(t.v); break;
      case 'L': s += t.v === 'a' ? FATHA + 'ا' : t.v === 'i' ? KASRA + 'ي' : DAMMA + 'و'; break;
      case 'N': {
        if (t.v === 'a') {
          const base = s.replace(/[ً-ٰٟ]+$/u, '').slice(-1);
          s += 'ةءىأ'.includes(base) ? FATHATAN : FATHATAN + 'ا';
        } else s += t.v === 'i' ? KASRATAN : DAMMATAN;
        break;
      }
      case 'm': s += t.ar; break;
      case 'x': s += t.ar; break;
      case 'sep': break;
    }
  }
  return s;
}

export type Style = 'indopak' | 'arabic';
export interface Options { autoSukun?: boolean; style?: Style }

const URDU_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const JAZM = '\u06E1'; // Indo-Pak sukun, open like a "c"

// Indo-Pak marks: jazm instead of the round sukun, Urdu digits in ayah numbers.
function toIndoPak(s: string): string {
  return s
    .replaceAll(SUKUN, JAZM)
    .replace(/[٠-٩]/g, (d) => URDU_DIGITS[ARABIC_DIGITS.indexOf(d)]);
}

export function transliterate(src: string, opts: Options = {}): string {
  const autoSukun = opts.autoSukun ?? true;
  let out = '';
  let word: Tok[] = [];
  const flush = () => { out += renderWord(word, autoSukun); word = []; };
  for (const t of tokenize(src)) {
    if (t.k === 'raw') { flush(); out += t.s; }
    else if (t.k === 'w') {
      flush();
      // A waqf sign sits on the last letter of the word before it, so drop the
      // space the user typed between them ("qaala #j" → قَالَۚ).
      if (t.attach) out = out.replace(/[ \t]+$/, '');
      out += t.ar;
    } else word.push(t);
  }
  flush();
  return opts.style === 'indopak' ? toIndoPak(out) : out;
}

// Letter stretch: insert tatweel (ـ) between letters that join, so the word
// gets wider but stays connected. Never between lam and alef (keeps the ligature).
const DUAL = new Set([...'بتثجحخسشصضطظعغفقكلمنهيئىـ']);
const RIGHT = new Set([...'اأإآٱدذرزوؤة']);
const ALEFS = new Set([...'اأإآٱ']);

export function stretch(text: string, n: number): string {
  if (n <= 0) return text;
  const clusters = text.match(/\P{M}\p{M}*/gu) ?? [];
  const pad = '\u0640'.repeat(n);
  return clusters
    .map((c, i) => {
      const b = c[0], nb = clusters[i + 1]?.[0];
      const joins = DUAL.has(b) && !!nb && (DUAL.has(nb) || RIGHT.has(nb)) && nb !== '\u0640';
      return joins && !(b === 'ل' && ALEFS.has(nb!)) ? c + pad : c;
    })
    .join('');
}

// One key (or alternatives like i / e) and the Arabic it gives.
export type Pair = { keys: string[]; ar: string };
type Row = { pairs: Pair[]; note: string };
type Group = { group: string; rows: Row[] };

const P = (keys: string | string[], ar: string): Pair => ({ keys: [keys].flat(), ar });
const letters = (spec: string): Pair[] =>
  spec.split(' ').map((kv) => { const [k, ar] = kv.split(':'); return P(k, ar); });

export function keymap(style: Style): Group[] {
  const ip = style === 'indopak';
  const name = (indo: string, arab: string) => (ip ? indo : arab);
  const digits = ip ? '۲۵۵' : '٢٥٥';
  return [
    { group: 'Harakat', rows: [
      { pairs: [P('a', FATHA)], note: name('zabar', 'fatha') },
      { pairs: [P(['i', 'e'], KASRA)], note: name('zer', 'kasra') },
      { pairs: [P(['u', 'o'], DAMMA)], note: name('pesh', 'damma') },
      { pairs: [P('A', KHADA_ZABAR)], note: name('khada zabar', 'dagger alif') },
      { pairs: [P('I', KHADI_ZER)], note: name('khadi zer', 'subscript alif') },
      { pairs: [P('U', ULTA_PESH)], note: name('ulta pesh', 'inverted damma') },
      { pairs: [P('aN', FATHATAN), P('iN', KASRATAN), P('uN', DAMMATAN)], note: name('do zabar, do zer, do pesh', 'tanwin') },
      { pairs: [P('nn', 'نّ'), P('bb', 'بّ')], note: name('tashdeed: type the letter twice', 'shadda: type the letter twice') },
      { pairs: [P('~', MADDA)], note: name('madd', 'maddah') },
      { pairs: [P('0', ip ? JAZM : SUKUN)], note: name('jazm (added between consonants)', 'sukun (added between consonants)') },
    ]},
    { group: 'Long vowels', rows: [
      { pairs: [P('aa', 'ـَا')], note: 'long a' },
      { pairs: [P(['ii', 'ee'], 'ـِي')], note: 'long i' },
      { pairs: [P(['uu', 'oo'], 'ـُو')], note: 'long u' },
      { pairs: [P('Y', 'ى')], note: 'alif maqsura' },
    ]},
    { group: 'Letters', rows: [
      { pairs: letters('b:ب t:ت th:ث j:ج'), note: '' },
      { pairs: letters('H:ح kh:خ d:د dh:ذ'), note: 'capital H = ح' },
      { pairs: letters('r:ر z:ز s:س sh:ش'), note: '' },
      { pairs: letters('S:ص D:ض T:ط Z:ظ'), note: 'capitals = heavy letters' },
      { pairs: letters('`:ع gh:غ f:ف q:ق'), note: 'backtick = ع' },
      { pairs: letters('k:ك l:ل m:م n:ن'), note: '' },
      { pairs: letters('h:ه w:و y:ي @:ة'), note: '@ = ta marbuta' },
      { pairs: [P("'", 'ء أ إ ؤ ئ')], note: 'hamza, seat chosen for you' },
      { pairs: [P('-', '')], note: 'separator: s-h = سه, not ش' },
    ]},
    { group: 'Waqf and ayah end', rows: [
      { pairs: [P('#255', END_OF_AYAH + digits)], note: 'end of ayah with its number' },
      ...WAQF.map(([code, ar, note]) => ({ pairs: [P('#' + code, ar.trim())], note })),
    ]},
  ];
}
