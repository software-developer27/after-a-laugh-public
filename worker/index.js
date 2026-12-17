// Cloudflare Worker for the app: serves the built files (ASSETS) and saves anonymous step words (COUNTS).
// No IP address, no browser details, no cookie, no body: only the word and the time.
import { isWord } from './words.js';

const TTL = 400 * 24 * 60 * 60; // 400 days, then Cloudflare deletes the entry

function rand4() {
  const b = crypto.getRandomValues(new Uint8Array(4));
  return Array.from(b, (x) => (x % 36).toString(36)).join('');
}

export async function count(request, env) {
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { Allow: 'POST' } });
  const e = new URL(request.url).searchParams.get('e');
  if (!isWord(e)) return new Response(null, { status: 400 });
  if (!env.COUNTS) return new Response('COUNTS is not bound', { status: 503 });
  await env.COUNTS.put(`app:${e}:${new Date().toISOString()}:${rand4()}`, '', { expirationTtl: TTL });
  return new Response(null, { status: 204 });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/count') return count(request, env);
    if (pathname.startsWith('/api/')) return new Response('Not found', { status: 404 });
    return env.ASSETS.fetch(request);
  },
};
