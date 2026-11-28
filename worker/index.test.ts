import { describe, expect, it } from 'vitest';
import worker from './index';
import { transliterate } from '../src/lib/translit';

const env = { ASSETS: { fetch: async () => new Response('asset') } };
const call = (path: string, init?: RequestInit) =>
  worker.fetch(new Request('https://arabic.alicodermaker.com' + path, init), env);

describe('api', () => {
  it('converts typed text to Arabic JSON', async () => {
    const res = await call('/api/convert?t=inna%20allAha');
    expect(res.status).toBe(200);
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    expect(await res.json()).toMatchObject({ arabic: transliterate('inna allAha'), style: 'arabic' });
  });

  it('supports Indo-Pak style and plain text', async () => {
    const res = await call('/api/convert?t=bismi&style=indopak&format=text');
    expect(await res.text()).toBe('بِسۡمِ');
  });

  it('accepts POST JSON', async () => {
    const res = await call('/api/convert', { method: 'POST', body: JSON.stringify({ t: 'inna' }) });
    expect((await res.json()).arabic).toBe(transliterate('inna'));
  });

  it('rejects missing and oversized text', async () => {
    expect((await call('/api/convert')).status).toBe(400);
    expect((await call('/api/convert?t=' + 'a'.repeat(5001))).status).toBe(413);
  });

  it('serves the site for everything else', async () => {
    expect(await (await call('/privacy')).text()).toBe('asset');
  });
});
