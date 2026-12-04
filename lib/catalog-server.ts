import { database } from './api';
import { defaultCatalog, defaultSettings, defaultTours, type Catalog, type Tour, type SiteSettings } from './catalog';
export async function readCatalog(all = false): Promise<Catalog> {
  const db = database();
  const setting = await db.prepare("SELECT value FROM site_settings WHERE key = 'site'").first<{value: string}>();
  if (!setting) return structuredClone(defaultCatalog);
  const rows = await db.prepare(`SELECT data FROM tours ${all ? '' : "WHERE status = 'published'"} ORDER BY created_at ASC, id ASC`).all<{data: string}>();
  const saved = JSON.parse(setting.value) as SiteSettings;
  const branding = { ...defaultSettings.branding, ...saved.branding };
  // Replace the original built-in white-backed PNG; preserve custom admin logos.
  if (saved.branding.logo === '/images/gosilk-logo.png') branding.logo = defaultSettings.branding.logo;
  // Replace earlier video/3D defaults with the requested Registan photograph.
  if (!saved.branding.heroRevision || saved.branding.heroRevision < 4 || !saved.branding.heroMode) {
    branding.heroMode = 'image';
    branding.heroPoster = defaultSettings.branding.heroPoster;
  }
  branding.heroRevision = 4;
  return { tours: rows.results.map(r => JSON.parse(r.data) as Tour), settings: { ...defaultSettings, ...saved, branding } };
}
export async function initializeCatalog() {
  const db = database(), now = Date.now();
  await db.batch([
    ...defaultTours.map((t, i) => db.prepare('INSERT OR IGNORE INTO tours (id, slug, status, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)').bind(t.id, t.slug, t.status, JSON.stringify(t), now + i, now)),
    db.prepare("INSERT OR IGNORE INTO site_settings (key, value, updated_at) VALUES ('site', ?, ?)").bind(JSON.stringify(defaultSettings), now),
  ]);
}
