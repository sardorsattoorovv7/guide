import { database, failure, json, readJson } from '../../../../lib/api';
import { adminCookie, authFailure, requireAdmin, sameOrigin, sha256, verifyPassword } from '../../../../lib/admin-auth';
import { initializeCatalog } from '../../../../lib/catalog-server';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) { try { await requireAdmin(request); return json({ authenticated: true }); } catch (e) { return authFailure(e) ?? failure(e); } }
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const data = await readJson(request) as Record<string, unknown>, db = database(), now = Date.now();
    const source = await sha256(`admin-login:${request.headers.get('cf-connecting-ip') ?? 'local-preview'}`);
    const recent = await db.prepare('SELECT COUNT(*) AS count FROM admin_attempts WHERE source_hash = ? AND created_at > ?').bind(source, now - 900000).first<{count: number}>();
    if ((recent?.count ?? 0) >= 8) return json({ error: 'rate' }, 429);
    await db.prepare('INSERT INTO admin_attempts (id, source_hash, created_at) VALUES (?, ?, ?)').bind(crypto.randomUUID(), source, now).run();
    if (!await verifyPassword(data.email, data.password)) return json({ error: 'credentials' }, 401);
    await initializeCatalog();
    const bytes = crypto.getRandomValues(new Uint8Array(32)), token = [...bytes].map(v => v.toString(16).padStart(2, '0')).join('');
    const previous = request.headers.get('cookie')?.match(/(?:^|;\s*)gosilk_admin=([a-f0-9]{64})(?:;|$)/)?.[1];
    await db.batch([
      db.prepare('INSERT INTO admin_sessions (token_hash, expires_at) VALUES (?, ?)').bind(await sha256(token), now + 43200000),
      db.prepare('DELETE FROM admin_sessions WHERE expires_at < ? OR token_hash = ?').bind(now, previous ? await sha256(previous) : ''),
      db.prepare('DELETE FROM admin_attempts WHERE created_at < ?').bind(now - 86400000),
    ]);
    return json({ authenticated: true }, 200, adminCookie(request, token));
  } catch (e) { return authFailure(e) ?? failure(e); }
}
export async function DELETE(request: Request) { try { sameOrigin(request); const hash = await requireAdmin(request); await database().prepare('DELETE FROM admin_sessions WHERE token_hash = ?').bind(hash).run(); return json({ ok: true }, 200, adminCookie(request, '', 0)); } catch (e) { return authFailure(e) ?? failure(e); } }
