import { env } from 'cloudflare:workers';
import { database } from './api';
export class AuthError extends Error { status: number; constructor(status = 401) { super('auth'); this.status = status; } }
export async function sha256(value: string) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)); return [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join(''); }
export function sameOrigin(request: Request) { const origin = request.headers.get('origin'); if (!origin || new URL(origin).origin !== new URL(request.url).origin) throw new AuthError(403); }
export async function requireAdmin(request: Request) {
  const raw = request.headers.get('cookie')?.match(/(?:^|;\s*)gosilk_admin=([a-f0-9]{64})(?:;|$)/)?.[1];
  if (!raw) throw new AuthError();
  const hash = await sha256(raw);
  const found = await database().prepare('SELECT expires_at FROM admin_sessions WHERE token_hash = ? AND expires_at > ?').bind(hash, Date.now()).first();
  if (!found) throw new AuthError();
  return hash;
}
export function authFailure(e: unknown) { if (e instanceof AuthError) return Response.json({ error: 'auth' }, { status: e.status, headers: { 'Cache-Control': 'no-store' } }); return null; }
function decode64(s: string) { return Uint8Array.from(atob(s), c => c.charCodeAt(0)); }
export async function verifyPassword(email: unknown, password: unknown) {
  if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD_HASH) throw new Error('Admin environment is not configured');
  if (typeof email !== 'string' || typeof password !== 'string' || password.length > 200 || email.length > 150) return false;
  const [format, iterations, salt, expected] = env.ADMIN_PASSWORD_HASH.split('$');
  if (format !== 'pbkdf2_sha256' || Number(iterations) !== 100000 || !salt || !expected) throw new Error('Invalid admin hash configuration');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const derived = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: decode64(salt), iterations: Number(iterations) }, key, 256));
  const target = decode64(expected); let mismatch = derived.length ^ target.length;
  for (let i = 0; i < derived.length; i++) mismatch |= derived[i] ^ (target[i] ?? 0);
  return mismatch === 0 && email.trim().toLowerCase() === env.ADMIN_EMAIL.toLowerCase();
}
export function adminCookie(request: Request, token = '', maxAge = 43200) { return `gosilk_admin=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`; }
