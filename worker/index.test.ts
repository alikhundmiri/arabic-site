import { describe, expect, it } from 'vitest';
import worker, { agentOf } from './index';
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

describe('tracking', () => {
  it('names AI agents from the user agent', () => {
    expect(agentOf('Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ChatGPT-User/1.0; +https://openai.com/bot)')).toBe('ChatGPT-User');
    expect(agentOf('Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)')).toBe('ClaudeBot');
    expect(agentOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131 Safari/537.36')).toBe('browser');
    expect(agentOf('curl/8.7.1')).toBe('other');
    expect(agentOf(null)).toBe('none');
  });

  it('counts llms.txt reads and API calls by agent and day', async () => {
    const rows: unknown[][] = [];
    const STATS = { prepare: () => ({ bind: (...v: unknown[]) => ({ run: async () => { rows.push(v); } }) }) };
    const waits: Promise<unknown>[] = [];
    const ctx = { waitUntil: (p: Promise<unknown>) => { waits.push(p); } };
    const ua = { headers: { 'user-agent': 'Claude-User/1.0' } };
    await worker.fetch(new Request('https://arabic.alicodermaker.com/llms.txt', ua), { ...env, STATS }, ctx);
    await worker.fetch(new Request('https://arabic.alicodermaker.com/api/convert?t=inna', ua), { ...env, STATS }, ctx);
    await worker.fetch(new Request('https://arabic.alicodermaker.com/privacy', ua), { ...env, STATS }, ctx);
    await Promise.all(waits);
    expect(rows.map((r) => [r[1], r[2]])).toEqual([['/llms.txt', 'Claude-User'], ['/api/convert', 'Claude-User']]);
  });
});
