import { describe, expect, it } from 'vitest';
import { stretch, transliterate as t } from './translit';

describe('transliterate', () => {
  it.each([
    ['inna', 'إِنَّ'],
    ['Inna', 'إِنَّ'],
    ['anna', 'أَنَّ'],
    ['allAh', 'اللّٰه'],
    ['inna allAha', 'إِنَّ اللّٰهَ'],
    ['lillAhi', 'لِلّٰهِ'],
    ['bismi', 'بِسْمِ'],
    ['alHamdu', 'الْحَمْدُ'],
    ['arraHmaan', 'الرَّحْمَان'],
    ['alraHmaan', 'الرَّحْمَان'],
    ['kitaabuN', 'كِتَابٌ'],
    ['kitaabaN', 'كِتَابًا'],
    ['raHma@uN', 'رَحْمَةٌ'],
    ['su\'aal', 'سُؤَال'],
    ['qur\'aan', 'قُرْآن'],
    ['shay\'', 'شَيْء'],
    ['bi\'r', 'بِئْر'],
    ['hudaY', 'هُدَى'],
    ["shaa~'a", 'شَا\u0653ءَ'],
    ['in0 shaa~\'a allAhu', 'إِنْ شَا\u0653ءَ اللّٰهُ'],
    ['mUsaa', 'مٗسَا'],
    ['maa?', 'مَا؟'],
  ])('%s → %s', (input, expected) => {
    expect(t(input)).toBe(expected);
  });

  it('attaches a waqf sign to the word before it', () => {
    expect(t('laa #j laa')).toBe('لَاۚ لَا');
    expect(t('laa #la')).toBe('لَاۙ');
    expect(t('laa #t')).toBe('لَاؕ');
    expect(t('laa #m')).toBe('لَاۘ');
    expect(t('laa #sl #ql')).toBe('لَاۖۗ');
  });

  it('writes waqfah as a word and the ayah end with Arabic digits', () => {
    expect(t('laa #waqfa laa')).toBe('لَا وقفه لَا');
    expect(t('laa #255')).toBe('لَا ۝٢٥٥');
    expect(t('#7')).toBe('۝٧');
  });

  it('leaves a stray # alone', () => {
    expect(t('#x')).toBe('#x');
  });

  it('can turn off auto sukun', () => {
    expect(t('bismi', { autoSukun: false })).toBe('بِسمِ');
  });

  it('uses jazm and Urdu digits in Indo-Pak style', () => {
    expect(t('bismi #12', { style: 'indopak' })).toBe('بِس\u06E1مِ \u06DD۱۲');
    expect(t('bismi #12', { style: 'arabic' })).toBe('بِس\u0652مِ \u06DD١٢');
  });
});

describe('stretch', () => {
  it('adds tatweel only between joined letters', () => {
    expect(stretch('بِسْمِ', 1)).toBe('بِـسْـمِ');
    expect(stretch('دار', 2)).toBe('دار'); // د and ا never join forward
    expect(stretch('لا', 1)).toBe('لا'); // keeps the lam-alef ligature
    expect(stretch('بِسْمِ', 0)).toBe('بِسْمِ');
  });
});
