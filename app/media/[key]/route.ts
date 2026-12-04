import { env } from 'cloudflare:workers';
export const dynamic = 'force-dynamic';
export async function GET(request: Request, context: { params: Promise<{ key: string }> }) {
  const { key } = await context.params;
  if (!/^[a-f0-9-]{36}\.(jpg|png|webp|avif|mp4|webm)$/.test(key) || !env.BUCKET) return new Response('Not found', { status: 404 });
  const info = await env.BUCKET.head(key); if (!info) return new Response('Not found', { status: 404 });
  const headers = new Headers({ 'X-Content-Type-Options': 'nosniff', 'Accept-Ranges': 'bytes' }); info.writeHttpMetadata(headers); headers.set('ETag', info.httpEtag);
  if (request.headers.get('if-none-match') === info.httpEtag && !request.headers.get('range')) return new Response(null, { status: 304, headers });
  const range = request.headers.get('range'); let offset = 0, length = info.size;
  if (range) { const m = range.match(/^bytes=(\d*)-(\d*)$/); if (!m || (!m[1] && !m[2])) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${info.size}` } }); if (!m[1]) { length = Math.min(Number(m[2]), info.size); offset = info.size - length; } else { offset = Number(m[1]); length = Math.min(m[2] ? Number(m[2]) : info.size - 1, info.size - 1) - offset + 1; } if (offset >= info.size || length <= 0) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${info.size}` } }); }
  const object = await env.BUCKET.get(key, range ? { range: { offset, length } } : undefined); if (!object) return new Response('Not found', { status: 404 });
  headers.set('Content-Length', String(length)); if (range) headers.set('Content-Range', `bytes ${offset}-${offset + length - 1}/${info.size}`);
  return new Response(object.body, { status: range ? 206 : 200, headers });
}
