import { database, failure, json, readJson } from '../../../../lib/api';
import { authFailure, requireAdmin, sameOrigin } from '../../../../lib/admin-auth';
import { readCatalog } from '../../../../lib/catalog-server';
import { validateTour } from '../../../../lib/catalog';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) { try { await requireAdmin(request); return json(await readCatalog(true)); } catch (e) { return authFailure(e) ?? failure(e); } }
export async function PUT(request: Request) { try { sameOrigin(request); await requireAdmin(request); const tour = validateTour(await readJson(request, 250000)); const db = database(); const conflict = await db.prepare('SELECT id FROM tours WHERE slug = ? AND id != ?').bind(tour.slug, tour.id).first(); if (conflict) return json({ error: 'slug' }, 409); await db.prepare('INSERT INTO tours (id, slug, status, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET slug = excluded.slug, status = excluded.status, data = excluded.data, updated_at = excluded.updated_at').bind(tour.id, tour.slug, tour.status, JSON.stringify(tour), Date.now(), tour.updatedAt).run(); return json({ tour }); } catch (e) { return authFailure(e) ?? failure(e); } }
