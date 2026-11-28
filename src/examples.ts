// Common phrases shown on the page and in llms.txt. The Arabic is generated
// from `typed` by the transliterator at build time, never typed by hand.
export interface Example { name: string; meaning: string; typed: string }

export const EXAMPLES: Example[] = [
  { name: 'Bismillah', meaning: 'In the name of Allah, the Most Gracious, the Most Merciful', typed: 'bismi allAhi arraHmAni arraHiimi' },
  { name: 'Alhamdulillah', meaning: 'All praise is for Allah', typed: 'alHamdu lillAhi' },
  { name: 'SubhanAllah', meaning: 'Glory be to Allah', typed: 'subHaana allAhi' },
  { name: 'Allahu Akbar', meaning: 'Allah is the Greatest', typed: 'allAhu akbaru' },
  { name: 'La ilaha illallah', meaning: 'There is no god but Allah', typed: 'laa ilAha illaa allAhu' },
  { name: 'InshaAllah', meaning: 'If Allah wills', typed: 'in0 shaa~\'a allAhu' },
  { name: 'MashaAllah', meaning: 'What Allah has willed', typed: 'maa shaa~\'a allAhu' },
  { name: 'Assalamu alaikum', meaning: 'Peace be upon you', typed: 'assalaamu `alaykum0' },
  { name: 'JazakAllahu khairan', meaning: 'May Allah reward you with good', typed: 'jazaaka allAhu khayraN' },
  { name: 'Astaghfirullah', meaning: 'I seek forgiveness from Allah', typed: 'astaghfiru allAha' },
];

export const SITE = 'https://arabic.alicodermaker.com';
export const tryLink = (typed: string) => `${SITE}/?t=${encodeURIComponent(typed)}`;
