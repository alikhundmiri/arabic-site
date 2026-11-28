// arabic-site Worker: serves the static site and a small public API.
// GET /api/convert?t=<typed text>&style=arabic|indopak&sukun=0&format=text
import { transliterate, type Style } from '../src/lib/translit';

interface Env { ASSETS: { fetch(req: Request): Promise<Response> } }

const MAX = 5000;
const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
};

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

  if (params.get('format') === 'text') {
    return new Response(arabic, { headers: { ...CORS, 'content-type': 'text/plain; charset=utf-8' } });
  }
  return json({ input, arabic, style, autoSukun });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(req.url);
    if (pathname === '/api/convert') return convert(req);
    if (pathname.startsWith('/api/')) return json({ error: 'Not found. See /llms.txt' }, 404);
    return env.ASSETS.fetch(req);
  },
};
