import { database, failure, json, readJson } from '../../../../lib/api';
import { authFailure, requireAdmin, sameOrigin } from '../../../../lib/admin-auth';
import { validateSettings } from '../../../../lib/catalog';
export const dynamic = 'force-dynamic';
export async function PUT(request: Request) { try { sameOrigin(request); await requireAdmin(request); const settings = validateSettings(await readJson(request, 500000)); await database().prepare("UPDATE site_settings SET value = ?, updated_at = ? WHERE key = 'site'").bind(JSON.stringify(settings), Date.now()).run(); return json({ settings }); } catch (e) { return authFailure(e) ?? failure(e); } }
