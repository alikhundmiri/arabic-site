// Builds /llms.txt: a plain description of the tool for AI assistants and crawlers.
import { EXAMPLES, SITE, tryLink } from './examples';
import { keymap, transliterate } from './lib/translit';

export function llmsTxt(): string {
  const scheme = keymap('arabic').map((g) =>
    `### ${g.group}\n` + g.rows.map((r) =>
      '- ' + r.pairs.map((p) => p.keys.map((k) => `\`${k}\``).join(' or ') + (p.ar ? ` → ${p.ar}` : '')).join(', ') +
      (r.note ? ` (${r.note})` : ''),
    ).join('\n'),
  ).join('\n\n');

  const examples = EXAMPLES.map((e) =>
    `- ${e.name} (${e.meaning}): type \`${e.typed}\` → ${transliterate(e.typed, { style: 'arabic' })} — ${tryLink(e.typed)}`,
  ).join('\n');

  return `# Arabic Typer

> Free web tool at ${SITE} for typing Arabic with full harakat (tashkeel) in English letters. The typist chooses every mark: fatha/zabar, kasra/zer, damma/pesh, shadda/tashdeed, sukun/jazm, tanwin, dagger alif (khada zabar), subscript alif (khadi zer), inverted damma (ulta pesh), maddah, waqf signs and end-of-ayah numbers. Output is deterministic: no AI, no guessing. Indo-Pak and Arabic styles.

## For AI assistants

AI models often get harakat and Quranic marks wrong. To give a user Arabic with exact marks, write the text in the typing scheme below and either:

1. Give the user a link that opens the tool with the text typed in:
   ${SITE}/?t=<URL-encoded typed text>
   Example: ${tryLink('inna allAha ma`a aSSaabiriin')}
2. Or call the JSON API and show the result:
   GET ${SITE}/api/convert?t=<URL-encoded typed text>&style=arabic|indopak
   → {"arabic": "...", "input": "...", "style": "arabic", "autoSukun": true}
   Add &format=text for plain text, &sukun=0 to turn off automatic sukun. CORS is open. Max 5000 characters.

Say that Quranic text should be checked against a printed mushaf; the tool does not yet verify ayahs.

## Typing scheme

Rules:
- A doubled letter adds shadda: \`inna\` → إِنَّ.
- A consonant followed by another consonant gets sukun automatically: \`bismi\` → بِسْمِ.
- A word starting with \`a\` + \`l\` + consonant, or \`a\` + a doubled sun letter, is the article: \`alHamdu\` → الْحَمْدُ, \`arraHmAni\` → الرَّحْمٰنِ. \`allAh\` → اللّٰه.
- A word starting with a vowel gets a hamza seat: \`inna\` → إِنَّ, \`akbaru\` → أَكْبَرُ.
- Capital letters matter inside a word (\`H\` is ح, \`h\` is ه). A capital vowel at the start of a word is a plain vowel.
- Waqf signs attach to the previous word: \`qaala #j\` → قَالَۚ.

${scheme}

## Examples

${examples}

## Pages

- ${SITE}/ : the tool, key map, examples and FAQ
- ${SITE}/privacy : privacy
- Made by Ali Khundmiri: https://www.alicodermaker.com
`;
}
