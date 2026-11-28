// arabic-site Worker: serves the static site, a small public API, and counts
// how often AI tools read /llms.txt or call the API (agent name and day only).
// GET /api/convert?t=<typed text>&style=arabic|indopak&sukun=0&format=text
import { transliterate, type Style } from '../src/lib/translit';

interface D1 { prepare(q: string): { bind(...v: unknown[]): { run(): Promise<unknown> } } }
interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
  STATS?: D1;
}
interface Ctx { waitUntil(p: Promise<unknown>): void }

const MAX = 5000;
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
};

// Known AI and search agents, matched against the User-Agent. First match wins,
// so the more specific names come first.
const AGENTS = [
  'ChatGPT-User', 'OAI-SearchBot', 'GPTBot',
  'Claude-User', 'Claude-SearchBot', 'ClaudeBot', 'anthropic-ai',
  'Perplexity-User', 'PerplexityBot',
  'Google-CloudVertexBot', 'Googlebot', 'bingbot', 'DuckAssistBot', 'Applebot',
  'meta-externalagent', 'meta-externalfetcher', 'Amazonbot', 'Bytespider', 'CCBot',
  'MistralAI-User', 'cohere-ai', 'YouBot', 'Timpibot',
];

export function agentOf(ua: string | null): string {
  if (!ua) return 'none';
  const low = ua.toLowerCase();
  const hit = AGENTS.find((a) => low.includes(a.toLowerCase()));
  if (hit) return hit;
  if (/bot|crawl|spider|fetch/i.test(ua)) return 'other-bot';
  if (/^mozilla\//i.test(ua)) return 'browser';
  return 'other'; // curl, python-requests, custom tools
}

function count(env: Env, path: string, req: Request): Promise<unknown> {
  if (!env.STATS) return Promise.resolve();
  const day = new Date().toISOString().slice(0, 10);
  return env.STATS
    .prepare('INSERT INTO hits (day, path, agent, n) VALUES (?1, ?2, ?3, 1) ON CONFLICT(day, path, agent) DO UPDATE SET n = n + 1')
    .bind(day, path, agentOf(req.headers.get('user-agent')))
    .run()
    .catch(() => undefined); // counting must never break a request
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'content-type': 'application/json; charset=utf-8' },
  });
}

export async function convert(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method !== 'GET' && req.method !== 'POST') return json({ error: 'Use GET or POST.' }, 405);

  const url = new URL(req.url);
  let params = url.searchParams;
  if (req.method === 'POST') {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    params = new URLSearchParams(Object.entries(body).map(([k, v]) => [k, String(v)]));
  }

  const input = params.get('t') ?? params.get('text');
  if (!input) return json({ error: 'Pass the typed text as t, e.g. /api/convert?t=inna%20allAha', docs: '/llms.txt' }, 400);
  if (input.length > MAX) return json({ error: `Text is longer than ${MAX} characters.` }, 413);

  const style: Style = params.get('style') === 'indopak' ? 'indopak' : 'arabic';
  const autoSukun = params.get('sukun') !== '0';
  const arabic = transliterate(input, { style, autoSukun });
  const link = `${url.origin}/?t=${encodeURIComponent(input)}&ref=ai`;

  if (params.get('format') === 'text') {
    return new Response(arabic, { headers: { ...CORS, 'content-type': 'text/plain; charset=utf-8' } });
  }
  return json({ input, arabic, style, autoSukun, link });
}

export default {
  async fetch(req: Request, env: Env, ctx?: Ctx): Promise<Response> {
    const { pathname } = new URL(req.url);
    const track = (path: string) => {
      const p = count(env, path, req);
      if (ctx) ctx.waitUntil(p);
    };

    if (pathname === '/llms.txt') {
      track('/llms.txt');
      return env.ASSETS.fetch(req);
    }
    if (pathname === '/api/convert') {
      if (req.method !== 'OPTIONS') track('/api/convert');
      return convert(req);
    }
    if (pathname.startsWith('/api/')) return json({ error: 'Not found. See /llms.txt' }, 404);
    return env.ASSETS.fetch(req);
  },
};
