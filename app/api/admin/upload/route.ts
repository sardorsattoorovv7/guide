import { env } from 'cloudflare:workers';
import { failure, json } from '../../../../lib/api';
import { authFailure, requireAdmin, sameOrigin } from '../../../../lib/admin-auth';
import { InputError } from '../../../../lib/validation';
export const dynamic = 'force-dynamic';
export async function POST(request: Request) { try {
  sameOrigin(request); await requireAdmin(request);
  if (!env.BUCKET) throw new Error('Media storage unavailable');
  if (Number(request.headers.get('content-length')) > 33000000) return json({ error: 'size' }, 413);
  const data = await request.formData(), file = data.get('file');
  if (!(file instanceof File) || file.size === 0 || file.size > (file.type.startsWith('video/') ? 30000000 : 8000000)) return json({ error: 'size' }, 413);
  const formats: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif', 'video/mp4': 'mp4', 'video/webm': 'webm' };
  const ext = formats[file.type]; if (!ext) throw new InputError('format');
  const head = new Uint8Array(await file.slice(0, 32).arrayBuffer()), ascii = new TextDecoder().decode(head);
  const valid = ext === 'jpg' ? head[0] === 255 && head[1] === 216 && head[2] === 255 : ext === 'png' ? head[0] === 137 && ascii.slice(1, 4) === 'PNG' : ext === 'webp' ? ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP' : ext === 'avif' ? ascii.slice(4, 8) === 'ftyp' && /avif|avis/.test(ascii) : ext === 'mp4' ? ascii.slice(4, 8) === 'ftyp' : head[0] === 26 && head[1] === 69 && head[2] === 223 && head[3] === 163;
  if (!valid) throw new InputError('format');
  const key = `${crypto.randomUUID()}.${ext}`;
  await env.BUCKET.put(key, file.stream(), { httpMetadata: { contentType: file.type, cacheControl: 'public, max-age=31536000, immutable' } });
  return json({ url: `/media/${key}` }, 201);
} catch (e) { return authFailure(e) ?? failure(e); } }
